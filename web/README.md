# ایران ملک — وب (Next.js)

رابط کاربری فارسی/RTL پلتفرم «ایران ملک» با Next.js 16 (App Router)، React 19 و Tailwind CSS 4.

## اجرا

```powershell
npm install
npm run dev
```

فرانت‌اند روی <http://localhost:3000> اجرا می‌شود و مسیرهای `/api/*` و `/media/*` را از طریق Route Handlerهای داخل `src/app/api/[...path]` و `src/app/media/[...path]` به Django (`API_ORIGIN`، پیش‌فرض `http://127.0.0.1:8000`) پروکسی می‌کند. Server Components از `API_INTERNAL_URL` استفاده می‌کنند.

## دستورها

```powershell
npm run dev      # سرور توسعه
npm run build    # بیلد تولید (همراه با TypeScript)
npm run start    # اجرای بیلد تولید (پیش‌فرض پورت 3000)
npm run lint     # ESLint
npx tsc --noEmit # بررسی تایپ‌ها
```

راهنمای کامل راه‌اندازی، متغیرهای محیطی، حساب‌های دمو و معماری در [README اصلی](../README.md) قرار دارد. نمونه متغیرهای محیطی نیز در [`.env.example`](../.env.example) است؛ مقادیر فرانت‌اند را در `web/.env.local` قرار دهید.

## ساختار مهم

- `src/app/` — صفحات عمومی، `/dashboard`، `/admin`، Route Handlerهای پروکسی، `manifest.ts`، `robots.ts`، `sitemap.ts`، صفحه `/offline`
- `src/components/` — اجزای UI، نقشه Leaflet، فرم‌ها، داشبورد و پنل ادمین
- `src/lib/` — تایپ‌ها، `api.ts`، `proxy.ts`، ثابت‌ها، فرمترها و کمکی‌ها
- `public/sw.js` و `public/icons/` — سرویس‌ورکر و آیکون‌های PWA

> سرویس‌ورکر PWA فقط در بیلد تولیدی (`NODE_ENV=production`) ثبت می‌شود.
