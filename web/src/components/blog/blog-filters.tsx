"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";

import { buildQuery } from "@/lib/utils";

export function BlogSearchBar({
  initialQuery,
  category,
  tag,
}: {
  initialQuery: string;
  category?: string;
  tag?: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  const navigate = (nextQuery: string) => {
    const qs = buildQuery({
      category: category || null,
      q: nextQuery.trim() || null,
      tag: tag || null,
    });
    router.push(qs ? `/blog?${qs}` : "/blog");
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    navigate(query);
  };

  const clear = () => {
    setQuery("");
    const qs = buildQuery({ category: category || null, tag: tag || null });
    router.push(qs ? `/blog?${qs}` : "/blog");
  };

  return (
    <form onSubmit={onSubmit} role="search" className="relative flex-1">
      <label htmlFor="blog-search" className="sr-only">
        جستجو در مقالات بلاگ
      </label>
      <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input
        id="blog-search"
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        maxLength={80}
        placeholder="جستجو در عنوان، متن یا برچسب مقالات… مثلاً رهن کامل"
        className="input-field h-11 !py-2.5 pr-10 pl-24 text-sm"
      />
      {query && (
        <button
          type="button"
          onClick={clear}
          aria-label="پاک کردن جستجو"
          className="absolute left-[4.75rem] top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
        >
          <X className="h-4 w-4" />
        </button>
      )}
      <button
        type="submit"
        className="absolute left-1.5 top-1/2 h-8 -translate-y-1/2 rounded-lg bg-brand px-3.5 text-xs font-bold text-white transition hover:bg-brand-dark"
      >
        جستجو
      </button>
    </form>
  );
}
