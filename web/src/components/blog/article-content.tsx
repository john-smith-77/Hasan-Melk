import type { ReactNode } from "react";
import Link from "next/link";

/**
 * A tiny, safe markup renderer for blog posts.
 * Supported syntax (plain text only, no raw HTML):
 *   ## Heading 2
 *   ### Heading 3
 *   > Blockquote
 *   - List item
 *   **bold** and [label](/internal-path) or [label](https://example.com)
 */

export type ArticleBlock =
  | { type: "heading"; level: 2 | 3; text: string }
  | { type: "quote"; text: string }
  | { type: "list"; items: string[] }
  | { type: "paragraph"; text: string };

const SPECIAL_LINE = /^(#{2,3}\s+|>\s?|[-*]\s+)/;

function isSpecialLine(line: string): boolean {
  return SPECIAL_LINE.test(line);
}

export function parseArticle(content: string): ArticleBlock[] {
  const lines = (content || "").replace(/\r\n?/g, "\n").split("\n");
  const blocks: ArticleBlock[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index].trim();
    if (!line) {
      index += 1;
      continue;
    }

    if (line.startsWith("### ")) {
      blocks.push({ type: "heading", level: 3, text: line.slice(4).trim() });
      index += 1;
      continue;
    }
    if (line.startsWith("## ")) {
      blocks.push({ type: "heading", level: 2, text: line.slice(3).trim() });
      index += 1;
      continue;
    }
    if (line.startsWith(">")) {
      const quoteLines: string[] = [];
      while (index < lines.length && lines[index].trim().startsWith(">")) {
        quoteLines.push(lines[index].trim().replace(/^>\s?/, "").trim());
        index += 1;
      }
      const text = quoteLines.filter(Boolean).join(" ");
      if (text) blocks.push({ type: "quote", text });
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (index < lines.length && /^[-*]\s+/.test(lines[index].trim())) {
        items.push(lines[index].trim().replace(/^[-*]\s+/, "").trim());
        index += 1;
      }
      if (items.length > 0) blocks.push({ type: "list", items });
      continue;
    }

    const paragraphLines: string[] = [];
    while (index < lines.length) {
      const current = lines[index].trim();
      if (!current || isSpecialLine(current)) break;
      paragraphLines.push(current);
      index += 1;
    }
    if (paragraphLines.length > 0) {
      blocks.push({ type: "paragraph", text: paragraphLines.join(" ") });
    }
  }

  return blocks;
}

const INLINE_PATTERN = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g;

export function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let key = 0;
  let match: RegExpExecArray | null;

  INLINE_PATTERN.lastIndex = 0;
  while ((match = INLINE_PATTERN.exec(text)) !== null) {
    if (match.index > lastIndex) nodes.push(text.slice(lastIndex, match.index));
    const token = match[0];

    if (token.startsWith("**")) {
      nodes.push(
        <strong key={`strong-${key++}`} className="font-extrabold text-ink">
          {token.slice(2, -2)}
        </strong>,
      );
    } else {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      const label = linkMatch?.[1] || token;
      const href = linkMatch?.[2] || "";
      if (href.startsWith("/") && !href.startsWith("//") && !href.includes("\\")) {
        nodes.push(
          <Link
            key={`link-${key++}`}
            href={href}
            className="font-bold text-brand underline decoration-brand/30 decoration-2 underline-offset-4 transition hover:decoration-brand"
          >
            {label}
          </Link>,
        );
      } else if (/^https?:\/\//.test(href)) {
        nodes.push(
          <a
            key={`link-${key++}`}
            href={href}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="font-bold text-brand underline decoration-brand/30 decoration-2 underline-offset-4 transition hover:decoration-brand"
          >
            {label}
          </a>,
        );
      } else {
        nodes.push(label);
      }
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return nodes;
}

export function ArticleContent({ content, className }: { content: string; className?: string }) {
  const blocks = parseArticle(content);

  return (
    <div className={className}>
      {blocks.map((block, index) => {
        if (block.type === "heading") {
          if (block.level === 2) {
            return (
              <h2
                key={index}
                className="mt-9 text-xl font-black leading-[1.7] tracking-tight text-ink first:mt-0 sm:text-2xl"
              >
                {renderInline(block.text)}
              </h2>
            );
          }
          return (
            <h3 key={index} className="mt-7 text-lg font-extrabold leading-[1.7] text-ink first:mt-0">
              {renderInline(block.text)}
            </h3>
          );
        }

        if (block.type === "quote") {
          return (
            <blockquote
              key={index}
              className="my-6 rounded-2xl border-r-4 border-brand bg-brand-soft/60 px-4 py-3.5 text-[15px] font-medium leading-[2.1] text-ink sm:px-5"
            >
              {renderInline(block.text)}
            </blockquote>
          );
        }

        if (block.type === "list") {
          return (
            <ul key={index} className="mt-4 space-y-2.5">
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex} className="flex items-start gap-2.5 text-[15px] leading-[2] text-slate-700">
                  <span className="mt-3 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden="true" />
                  <span>{renderInline(item)}</span>
                </li>
              ))}
            </ul>
          );
        }

        return (
          <p key={index} className="mt-4 text-[15px] leading-[2.15] text-slate-700 first:mt-0">
            {renderInline(block.text)}
          </p>
        );
      })}
    </div>
  );
}
