import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircleQuestion, PhoneCall } from "lucide-react";

import { PageHero } from "@/components/page-hero";

export const metadata: Metadata = {
  title: "سؤالات متداول",
  description:
    "پاسخ پرسش‌های رایج درباره ثبت آگهی ملک، تأیید آگهی‌ها، تأیید پروانه آژانس‌ها، حریم خصوصی شماره تماس و مدیریت درخواست‌های بازدید در ایران ملک.",
};

const FAQ_SECTIONS: {
  title: string;
  items: { question: string; answer: string }[];
}[] = [
  {
    title: "ثبت و مدیریت آگهی",
    items: [
      {
        question: "ثبت آگهی در ایران ملک رایگان است؟",
        answer:
          "بله. ثبت آگهی برای مالکان مستقیم و آژانس‌های املاک رایگان است. پس از ثبت، آگهی برای بررسی ارسال می‌شود و در صورت تأیید، به مدت ۴۵ روز در سایت فعال می‌ماند.",
      },
      {
        question: "چرا آگهی من پس از ارسال منتشر نمی‌شود؟",
        answer:
          "هر آگهی پیش از انتشار توسط تیم بررسی محتوا بازبینی می‌شود. اگر آگهی کامل باشد (توضیحات کافی، متراژ، منطقه، مختصات تقریبی روی نقشه، قیمت مناسب و حداقل یک تصویر) پس از بررسی منتشر می‌شود. در صورت رد شدن، دلیل آن در پنل کاربری نمایش داده می‌شود و می‌توانید پس از اصلاح، دوباره ارسال کنید.",
      },
      {
        question: "آگهی‌ام را چطور ویرایش کنم؟",
        answer:
          "از بخش «آگهی‌های من» در پنل کاربری وارد صفحه ویرایش شوید. توجه داشته باشید آگهی‌ای که در صف بررسی است قابل ویرایش نیست. ویرایش آگهی فعال، آن را به حالت پیش‌نویس برمی‌گرداند و پس از ذخیره باید دوباره برای بررسی ارسال شود.",
      },
      {
        question: "آگهی من چقدر فعال می‌ماند؟",
        answer:
          "آگهی‌های تأییدشده ۴۵ روز فعال هستند. پس از انقضا، آگهی به‌صورت خودکار از دید عموم پنهان می‌شود و می‌توانید از پنل کاربری آن را تمدید کنید. اگر ملک فروش رفت یا اجاره داده شد، بهتر است آگهی را با ثبت نتیجه («فروش رفت» یا «اجاره رفت») ببندید.",
      },
      {
        question: "حداکثر چند تصویر می‌توانم بارگذاری کنم؟",
        answer:
          "برای هر آگهی حداکثر ۱۵ تصویر مجاز است. تصویر اول به‌صورت خودکار به‌عنوان کاور انتخاب می‌شود و می‌توانید از بخش مدیریت تصاویر، تصویر کاور را تغییر دهید یا تصاویر را حذف کنید. تصاویر هنگام بارگذاری بهینه‌سازی می‌شوند.",
      },
    ],
  },
  {
    title: "شعب حضوری و آژانس‌ها",
    items: [
      {
        question: "شعب حضوری ایران ملک چه خدماتی ارائه می‌دهند؟",
        answer:
          "ایران ملک دارای دفتر مرکزی در تهران و شعبه‌های رسمی در شهرهای مختلف ایران است که به‌صورت مستقیم خرید، فروش، رهن کامل و اجاره خانه، زمین، آپارتمان و ملک تجاری انجام می‌دهند. نشانی، تلفن، ساعات کاری، خدمات و آگهی‌های مستقیم هر شعبه در صفحه «شعب حضوری» قابل مشاهده است.",
      },
      {
        question: "آیا ایران ملک خودش هم ملک می‌فروشد یا اجاره می‌دهد؟",
        answer:
          "بله. برخلاف آگهی‌های مالکان و آژانس‌های همکار که ایران ملک در آن‌ها واسطه معامله نیست، آگهی‌های منتشرشده از سوی شعب رسمی ایران ملک متعلق به خود مجموعه است و معامله آن‌ها مستقیماً از طریق دفتر مرکزی و شعب حضوری انجام می‌شود.",
      },
      {
        question: "چطور به‌عنوان آژانس املاک ثبت‌نام کنم؟",
        answer:
          "پس از ورود با شماره موبایل، از پنل کاربری به بخش «آژانس من» بروید و اطلاعات آژانس، شماره پروانه کسب و تصویر پروانه را ثبت کنید. پس از تأیید تیم بررسی، پروفایل آژانس شما به‌صورت عمومی نمایش داده می‌شود و می‌توانید آگهی‌ها را به نام آژانس منتشر کنید.",
      },
      {
        question: "تغییر شماره پروانه کسب چه تأثیری دارد؟",
        answer:
          "اگر شماره پروانه یا تصویر آن را تغییر دهید، وضعیت آژانس دوباره به «در انتظار تأیید» برمی‌گردد و تا زمان بررسی مجدد، امکان انتشار آگهی جدید به نام آژانس وجود ندارد.",
      },
      {
        question: "آگهی‌های آژانس چه تفاوتی دارند؟",
        answer:
          "آگهی‌های آژانس‌های دارای پروانه تأییدشده با نشان «پروانه آژانس تأییدشده» نمایش داده می‌شوند و در صفحه پروفایل آژانس قابل مشاهده‌اند.",
      },
    ],
  },
  {
    title: "حریم خصوصی و تماس",
    items: [
      {
        question: "شماره تماس من به‌صورت عمومی نمایش داده می‌شود؟",
        answer:
          "خیر. شماره تماس مالکان و نشانی دقیق ملک هرگز به‌صورت عمومی نمایش داده نمی‌شود. متقاضیان از طریق فرم «درخواست تماس یا بازدید» پیام می‌فرستند و شما درخواست‌ها را در پنل کاربری می‌بینید.",
      },
      {
        question: "موقعیت ملک روی نقشه دقیق است؟",
        answer:
          "خیر. موقعیت نمایش‌داده‌شده روی نقشه تقریبی است (حدود ۲۵۰ متر شعاع) تا آدرس دقیق ملک عمومی نشود.",
      },
      {
        question: "چطور آگهی مشکوک را گزارش دهم؟",
        answer:
          "در صفحه هر آگهی، گزینه «گزارش این آگهی» را انتخاب کنید. برای ثبت گزارش باید وارد حساب کاربری شوید. گزارش شما محرمانه است و تیم بررسی در اسرع وقت آن را بررسی می‌کند.",
      },
    ],
  },
  {
    title: "درخواست‌های بازدید و علاقه‌مندی‌ها",
    items: [
      {
        question: "چطور درخواست بازدید ثبت کنم؟",
        answer:
          "در صفحه آگهی، فرم «درخواست تماس یا بازدید» را پر کنید. برای درخواست بازدید، تاریخ و بازه زمانی پیشنهادی را انتخاب کنید. درخواست شما بلافاصله برای آگهی‌دهنده ثبت می‌شود و می‌توانید وضعیت آن را از بخش «درخواست‌های ارسالی» پیگیری کنید.",
      },
      {
        question: "آگهی‌های مورد علاقه را کجا ببینم؟",
        answer:
          "با زدن آیکون قلب روی هر آگهی، آن آگهی در بخش «علاقه‌مندی‌ها» در پنل کاربری ذخیره می‌شود. اگر آگهی حذف یا بایگانی شود، از این فهرست هم حذف خواهد شد.",
      },
      {
        question: "می‌توانم جستجوهایم را ذخیره کنم؟",
        answer:
          "بله. در صفحه جستجو، پس از تنظیم فیلترها، دکمه «ذخیره جستجو» را بزنید. جستجوهای ذخیره‌شده در پنل کاربری قابل مشاهده و مدیریت هستند.",
      },
    ],
  },
];

export default function FaqPage() {
  return (
    <>
      <PageHero
        breadcrumb={[{ label: "سؤالات متداول" }]}
        eyebrow="راهنمای کاربران"
        title="سؤالات متداول"
        description="هر آنچه برای استفاده از ایران ملک لازم است بدانید؛ از ثبت و مدیریت آگهی و شعب حضوری تا تأیید آژانس، حریم خصوصی و پیگیری درخواست‌ها."
      />

      <div className="container-page py-10 lg:py-14">
        <div className="grid items-start gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
          <aside className="hidden lg:sticky lg:top-[96px] lg:block">
            <nav className="rounded-2xl border border-line bg-white p-3" aria-label="فهرست موضوع‌ها">
              <p className="px-3 py-2 text-xs font-bold text-slate-400">موضوع‌ها</p>
              <ul className="space-y-1">
                {FAQ_SECTIONS.map((section, index) => (
                  <li key={section.title}>
                    <a
                      href={`#faq-${index}`}
                      className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-brand-soft hover:text-brand"
                    >
                      <MessageCircleQuestion className="h-4 w-4 text-slate-400" />
                      {section.title}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="mt-4 rounded-2xl border border-amber-200/70 bg-amber-50 p-4 text-xs leading-7 text-amber-900">
              <p className="font-black">جواب سؤالتان را پیدا نکردید؟</p>
              <p className="mt-1 text-amber-900/75">
                برای راهنمایی بیشتر با پشتیبانی ایران ملک تماس بگیرید یا از صفحه تماس با ما پیام بفرستید.
              </p>
              <Link href="/contact" className="mt-2 inline-flex items-center gap-1.5 font-bold text-amber-900 underline">
                <PhoneCall className="h-3.5 w-3.5" />
                تماس با ما
              </Link>
            </div>
          </aside>

          <div className="space-y-10">
            {FAQ_SECTIONS.map((section, index) => (
              <section key={section.title} id={`faq-${index}`} className="scroll-mt-28">
                <h2 className="text-lg font-black text-ink sm:text-xl">{section.title}</h2>
                <div className="mt-4 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-line bg-white shadow-[0_14px_36px_-30px_rgba(16,28,44,0.4)]">
                  {section.items.map((item) => (
                    <details key={item.question} className="group">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-sm font-bold leading-7 text-ink transition hover:bg-slate-50 sm:text-[15px]">
                        <span className="flex items-start gap-2.5">
                          <MessageCircleQuestion className="mt-1 h-4 w-4 shrink-0 text-brand" />
                          {item.question}
                        </span>
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition group-open:rotate-45 group-open:bg-brand group-open:text-white">
                          +
                        </span>
                      </summary>
                      <div className="px-5 pb-5 pr-[3.1rem] text-sm leading-8 text-slate-600">{item.answer}</div>
                    </details>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
