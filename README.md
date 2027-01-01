# ایران ملک (Iran Malek)

پلتفرم خرید، فروش، رهن و اجاره مسکن در سراسر ایران با رابط فارسی و راست‌به‌چپ؛ شامل جستجوی پیشرفته روی نقشه، آگهی‌های تأییدشده، شعب حضوری رسمی ایران ملک، پروفایل آژانس‌های دارای پروانه کسب، پنل کاربری و پنل مدیریت بررسی محتوا.

> این مخزن نسخه MVP است. پرداخت آنلاین/قرارداد، چت لحظه‌ای، CRM کامل، اپلیکیشن نیتیو، وام/بیمه و آگهی ویژه پولی خارج از محدوده MVP هستند.

---

## قابلیت‌های MVP

- **شعب حضوری ایران ملک:** صفحه `/branches` فهرست دفتر مرکزی و شعبه‌های رسمی ایران ملک را با نشانی، تلفن، ساعات کاری، خدمات و شمار آگهی‌های مستقیم نشان می‌دهد. ایران ملک از طریق این شعب خودش نیز خانه، زمین، آپارتمان و ملک تجاری می‌فروشد، رهن کامل می‌دهد و اجاره می‌دهد؛ صفحه جزئیات هر شعبه (`/branches/<slug>`) آگهی‌های مستقیم همان شعبه را با فیلتر `agency` نمایش می‌دهد. آژانس‌های همکار تأییدشده همچنان در `/agencies` و جدا از شعب رسمی معرفی می‌شوند.
- **دستیار هوش مصنوعی:** تب و صفحه جداگانه `/assistant` برای پرسش‌های زبانی که با فیلترهای ساده ممکن نیست؛ مثلاً «یک خانه می‌خواهم که در نزدیکی یک مدرسه باشد». موتور تحلیل فارسی درخواست، نوع معامله و ملک، شهر/منطقه/محله، تعداد خواب، متراژ، بودجه (میلیون/میلیارد/همت)، امکانات، نوساز/بازسازی، تأییدشده، سرمایه‌گذاری و نزدیکی به مدرسه، دانشگاه، بیمارستان، مترو، پارک، سوپرمارکت، داروخانه، مسجد، باشگاه، بانک و مرکز خرید را استخراج می‌کند؛ سپس فاصله واقعی هر آگهی تا نزدیک‌ترین نقطه شاخص همان محله را با فرمول Haversine محاسبه می‌کند، نتایج را بر اساس امتیاز تطابق و نزدیکی مرتب می‌کند و دلیل تطابق هر آگهی را نشان می‌دهد. اگر با فیلترهای دقیق نتیجه‌ای نباشد، دستیار به‌صورت مرحله‌ای شرایط را بازتر می‌کند و با هشدار شفاف پیشنهادهای نزدیک‌تر را نمایش می‌دهد. پاسخ‌ها از `POST /api/v1/assistant/` و اطلاعات نمونه‌ها/امکانات از `GET /api/v1/assistant/` دریافت می‌شود.
- **مشاوره تخصصی:** صفحه `/consultation` برای ثبت درخواست مشاوره حضوری، تلفنی یا آنلاین در موضوع‌های خرید، فروش، رهن و اجاره، سرمایه‌گذاری، حقوقی و اسناد و ارزیابی قیمت ملک؛ فرم هوشمند با انتخاب موضوع، شهر، روش مشاوره، بازه زمانی، تاریخ پیشنهادی، بودجه و توضیحات، کد پیگیری یکتا صادر می‌کند و درخواست‌ها در پنل مدیریت (`/admin/consultations`) با تب‌های وضعیت و امکان ثبت یادداشت کارشناس پیگیری می‌شوند. اطلاعات فرم و گزینه‌ها از `GET /api/v1/consultations/meta/` و ثبت درخواست از `POST /api/v1/consultations/` انجام می‌شود.
- **پشتیبانی و تیکت:** صفحه `/support` مرکز پشتیبانی ایران ملک است؛ با دسته‌بندی موضوعی (حساب کاربری، آگهی، آژانس، مشاوره، گزارش تخلف، مشکل فنی، پیشنهاد و سایر)، فرم ثبت تیکت با کد پیگیری یکتا (`SUP-XXXXXX`)، جستجوی آنلاین وضعیت تیکت با کد پیگیری و شماره موبایل، ساعات پاسخ‌گویی، راه‌های تماس و پرسش‌های متداول. دکمه شناور پایین سمت راست سایت به `/support` لینک است و تب «مشاوره» در نوار بالا قرار دارد. تیکت‌ها در پنل مدیریت (`/admin/support`) با تب‌های وضعیت، متن پیام، پاسخ/یادداشت کارشناس و امکان تغییر وضعیت پیگیری می‌شوند. APIهای عمومی: `GET /api/v1/support/meta/`، `POST /api/v1/support/` و `GET /api/v1/support/track/?code=SUP-XXXXXX&phone=09...`؛ APIهای ادمین: `GET /api/v1/support/` و `PATCH /api/v1/support/<id>/`.
- **تب سرمایه‌گذاری:** صفحه `/investment` فرصت‌های منتخب سرمایه‌گذاری را در سراسر ایران نمایش می‌دهد؛ آگهی‌هایی که کارشناسان ایران ملک به دلیل «قیمت مناسب» نسبت به میانگین منطقه (`investment_price_good`) یا «پتانسیل رشد قیمت در آینده» (`investment_growth_potential`) انتخاب کرده‌اند. هر آگهی سرمایه‌گذاری می‌تواند تحلیل کارشناسی کوتاه (`investment_note`) داشته باشد که در کارت آگهی و صفحه جزئیات نمایش داده می‌شود. این برچسب‌ها فقط توسط ادمین (هنگام تأیید آگهی یا از پنل مدیریت `/admin/listings`) قابل تنظیم‌اند و آگهی‌دهنده عادی نمی‌تواند آن‌ها را تعیین کند. فهرست با فیلترهای دسته (همه / قیمت مناسب / پتانسیل رشد)، شهر، نوع معامله و مرتب‌سازی و با صفحه‌بندی قابل مرور است و خلاصه آمار آن از `GET /api/v1/investment/` دریافت می‌شود.
- **آمار بازار مسکن:** صفحه `/statistics` («آمار بازار») نبض بازار مسکن ایران را به‌صورت زنده و شفاف از آگهی‌های فعال و تأییدشده ایران ملک نمایش می‌دهد. شاخص‌های کلیدی (تعداد آگهی فعال، میانگین قیمت فروش و قیمت هر متر، میانگین ودیعه و اجاره ماهانه، آژانس‌ها و شعب، پوشش جغرافیایی)، ترکیب نوع معامله و نوع ملک، رتبه‌بندی استان‌ها و شهرها و مناطق، بازه‌های قیمت فروش و ودیعه، روند انتشار ۱۲ ماه گذشته و بخش روش‌شناسی محاسبه ارائه می‌شود. آمار همه بخش‌ها با فیلترهای نوع معامله (`deal_type`)، نوع ملک (`property_type`)، استان (`province`) و شهر (`city` با اسلاگ شهر) به‌روز می‌شوند و از `GET /api/v1/statistics/` دریافت می‌گردند؛ آگهی‌های پیش‌نویس، در انتظار تأیید، ردشده و منقضی‌شده در شاخص‌های بازار لحاظ نمی‌شوند.
- **جستجو و مرور آگهی‌ها:** فیلتر شهر و استان، نوع معامله (`خرید و فروش`، `رهن و اجاره`، `رهن کامل`)، نوع ملک، منطقه/محله، بازه قیمت، متراژ، تعداد خواب، امکانات؛ مرتب‌سازی، نقشه Leaflet با نشانگر قیمت، ذخیره جستجو و اطلاع‌رسانی (مدیریت در داشبورد).
- **صفحه جزئیات آگهی:** گالری تصاویر، مشخصات کامل، قیمت‌ها به تومان، تاریخ شمسی، موقعیت تقریبی روی نقشه (بدون آدرس دقیق عمومی)، لینک‌های مرتبط و دکمه علاقه‌مندی.
- **اعتماد و شفافیت:** ورود با OTP موبایل، نشان تأیید آگهی (`شماره تأییدشده`، `پروانه آژانس`، `مدرک مالکیت`)، تأیید پروانه کسب آژانس توسط ادمین، عدم نمایش شماره تماس/آدرس دقیق به‌صورت عمومی، ثبت درخواست تماس/بازدید، گزارش تخلف و انقضای خودکار آگهی‌ها (پیش‌فرض ۴۵ روز).
- **پنل کاربری:** خلاصه فعالیت، مدیریت آگهی‌ها (پیش‌نویس/ارسال برای بررسی/بستن/تمدید/بایگانی)، فرم ثبت و ویرایش آگهی با انتخاب موقعیت روی نقشه و مدیریت تصاویر، درخواست‌های دریافتی/ارسالی، علاقه‌مندی‌ها، جستجوهای ذخیره‌شده، اطلاعات حساب و ثبت/ویرایش آژانس.
- **پنل مدیریت:** خلاصه وضعیت صف‌ها و لاگ‌های اخیر، بررسی آگهی‌ها (تأیید/رد با دلیل)، تأیید/رد پروانه آژانس‌ها با مشاهده تصویر پروانه، بررسی گزارش‌های تخلف (بستن، رد یا بایگانی آگهی)، پیگیری درخواست‌های مشاوره تخصصی و مدیریت تیکت‌های پشتیبانی.
- **PWA و SEO:** `manifest.webmanifest`، سرویس‌ورکر با صفحه آفلاین، `robots.txt`، `sitemap.xml`، متادیتای Open Graph/Twitter، فونت وزیرمتن محلی.

---

## معماری

```text
H:\Work\TorobHome\
├─ api/                     Django 6.1 + DRF (+ drf-spectacular)
│  ├─ accounts/             کاربر با موبایل، OTP، پروفایل
│  ├─ locations/            شهر، منطقه، محله (سراسر ایران؛ تهران ۲۲ منطقه و مراکز استان‌ها/شهرهای بزرگ) و نقاط شاخص محله (مدرسه، مترو، بیمارستان، ...)
│  ├─ agencies/             آژانس، اعضا، پروانه کسب، شعب حضوری رسمی
│  ├─ listings/             آگهی، تصاویر، علاقه‌مندی، جستجوی ذخیره‌شده، گزارش‌ها، moderation، دستیار هوش مصنوعی (`assistant*.py`) و آمار بازار (`statistics.py`)
│  ├─ leads/                درخواست تماس/بازدید، مشاوره تخصصی و تیکت‌های پشتیبانی
│  └─ config/               settings, urls, pagination, exceptions
├─ web/                     Next.js 16 (App Router) + React 19 + Tailwind CSS 4
│  └─ src/
│     ├─ app/               صفحات عمومی، داشبورد، پنل ادمین، Route Handlerهای پروکسی، PWA/SEO
│     ├─ components/        اجزای UI، نقشه، فرم‌ها، اجزای داشبورد و ادمین
│     └─ lib/               types، api، proxy، constants، formatters
├─ infra/docker-compose.yml PostgreSQL/PostGIS اختیاری
├─ .env.example             نمونه متغیرهای محیطی API و Web
└─ README.md
```

- مرورگر تنها با **همین مبدأ (same-origin)** با Next.js کار می‌کند: مسیرهای `/api/v1/*` و `/media/*` توسط Route Handlerهای `web/src/app/api/[...path]/route.ts` و `web/src/app/media/[...path]/route.ts` به Django پروکسی می‌شوند. این کار کوکی‌های نشست و CSRF را first-party نگه می‌دارد و اسلش انتهایی مسیرهای Django را حفظ می‌کند (پروکسی‌های Route Handler به‌جای rewriteهای Next انتخاب شده‌اند تا از حلقه ریدایرکت ۳۰۱ جلوگیری شود).
- Server Components مستقیماً با `API_INTERNAL_URL` (پیش‌فرض `http://127.0.0.1:8000`) به Django درخواست می‌زنند؛ پروکسی مرورگر از `API_ORIGIN` استفاده می‌کند.
- احراز هویت API با SessionAuthentication + CSRF است؛ OTP شش‌رقمی با `make_password` ذخیره می‌شود، اعتبار ۱۲۰ ثانیه، فاصله ارسال مجدد ۶۰ ثانیه و حداکثر ۸ درخواست در ساعت برای هر شماره دارد.
- دیتابیس پیش‌فرض محلی SQLite است (`api/db.sqlite3`). تنظیمات PostgreSQL با `DATABASE_URL` آماده است؛ مختصات جغرافیایی به‌صورت اعشار (۳ رقم اعشار) ذخیره می‌شوند و به PostGIS وابستگی وجود ندارد.

---

## پیش‌نیازها

- Python 3.13 (سازگار با Django 6.1)
- Node.js 20.9 یا بالاتر و npm
- (اختیاری) Docker برای اجرای PostgreSQL/PostGIS
- دسترسی اینترنت برای کاشی‌های نقشه OpenStreetMap (یا کاشی داخلی از طریق `NEXT_PUBLIC_MAP_TILE_URL`)

---

## راه‌اندازی سریع (محیط توسعه)

### ۱) بک‌اند (Django API)

در PowerShell، از ریشه مخزن:

```powershell
cd api
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo
python manage.py runserver 127.0.0.1:8000 --noreload
```

- API روی <http://127.0.0.1:8000/api/v1/> در دسترس است.
- مستندات تعاملی API: <http://127.0.0.1:8000/api/docs/> (اسکیمای OpenAPI: `/api/schema/`).
- Django Admin: <http://127.0.0.1:8000/admin/> (شماره موبایل `09120000000` / رمز `admin12345`).
- برای داده‌های دمو اجباری نیست، ولی برای تجربه کامل رابط توصیه می‌شود. `seed_demo` تهران (۲۲ منطقه و ۹۹ محله)، ۳۱ مرکز استان و شهرهای بزرگ ایران با مناطق و محله‌های نمونه، کاربران دمو، ۴ شعبه رسمی تهران و ۴ شعبه در مشهد، اصفهان، شیراز و تبریز، آژانس‌های همکار در چند شهر و آگهی‌های نمونه در شهرهای مختلف (شامل آگهی‌های مستقیم شعب در انواع خانه، آپارتمان، زمین، تجاری، فروش، رهن و اجاره و رهن کامل) می‌سازد. برای پاک‌سازی و ساخت مجدد: `python manage.py seed_demo --reset`.
- برای افزودن همه شهرها، شعب و آگهی‌های غیرتهران به دیتابیس موجود بدون پاک‌کردن داده‌ها: `python manage.py seed_demo --iran` (افزایشی و تکرارپذیر است). گزینه `--branches` نیز فقط شعب رسمی و آگهی‌های مستقیم آن‌ها را اضافه می‌کند و گزینه `--investments` روی دیتابیس موجود، آگهی‌های نمونه منتخب را برای تب سرمایه‌گذاری علامت‌گذاری می‌کند و گزینه `--amenities` نقاط شاخص محله (مدرسه، دانشگاه، بیمارستان، مترو، پارک، سوپرمارکت، داروخانه، مسجد، باشگاه، بانک و مرکز خرید) را با مختصات ثابت حول مرکز همه محله‌ها برای دستیار هوش مصنوعی می‌سازد (هر دو افزایشی و تکرارپذیرند؛ `seed_demo` معمولی و `--iran` نیز امکانات را خودکار می‌سازند).

### ۲) فرانت‌اند (Next.js)

در ترمینال دیگری از ریشه مخزن:

```powershell
cd web
npm install
npm run dev
```

سپس <http://localhost:3000> را باز کنید. در حالت توسعه، سرویس‌ورکر PWA ثبت نمی‌شود و برای تست PWA باید `npm run build` و سپس `npx next start -p 3000 -H 127.0.0.1` را اجرا کنید.

### اجرای حالت تولید به‌صورت محلی

```powershell
# ترمینال ۱ — API
cd api
$env:DJANGO_DEBUG = "false"
# فقط اگر production را روی HTTP محلی و بدون TLS اجرا می‌کنید:
$env:DJANGO_SECURE_COOKIES = "false"
.\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000 --noreload

# ترمینال ۲ — Web
cd web
npm run build
npx next start -p 3000 -H 127.0.0.1
```

> اگر `DJANGO_DEBUG=false` باشد، OTP در پاسخ API برگردانده نمی‌شود و باید `SMS_PROVIDER` را پیکربندی کنید. برای تست محلی بدون پیامک واقعی، `DJANGO_DEBUG=true` را نگه دارید.
>
> در `DJANGO_DEBUG=false` کوکی‌های Secure به‌صورت پیش‌فرض فعال‌اند؛ اگر production را روی HTTP محلی اجرا می‌کنید `DJANGO_SECURE_COOKIES=false` قرار دهید (در استقرار واقعی پشت HTTPS آن را `true` نگه دارید).

---

## حساب‌های دمو

در حالت `DJANGO_DEBUG=true` کد OTP در پاسخ `POST /api/v1/auth/otp/request/` با کلید `dev_code` برمی‌گردد و در فرم ورود نمایش داده می‌شود.

| نقش | شماره موبایل | توضیح |
|---|---|---|
| مدیر (ادمین) | `09120000000` | دسترسی به `/admin`؛ ورود Django Admin با رمز `admin12345` |
| مالک | `09121111111` | علی رضایی؛ مدیریت آگهی‌های شخصی |
| خریدار / مستأجر | `09122222222` | مریم احمدی؛ علاقه‌مندی، درخواست‌ها، جستجوهای ذخیره‌شده |
| آژانس تأییدشده | `09121234567` | مدیر «املاک آرین» |
| آژانس وارسی‌شده | `09127654321` | مدیر «مشاور املاک کاخ» |
| آژانس تأییدشده | `09123334455` | مدیر «املاک شهر آفتاب» |
| آژانس در انتظار تأیید | `09125556677` | مدیر «املاک پایتخت»؛ برای تست صف تأیید آژانس‌ها |
| مدیر شعب رسمی ایران ملک | `09120001111` | صاحب دفتر مرکزی و شعبه‌های رسمی؛ آگهی‌های مستقیم شعب |

همچنین خریداران دمو `09123330000` و `09124440000` در داده‌های seed وجود دارند.

---

## متغیرهای محیطی

نمونه کامل در [`.env.example`](./.env.example) قرار دارد. متغیرهای اصلی:

| متغیر | مصرف‌کننده | پیش‌فرض | توضیح |
|---|---|---|---|
| `DJANGO_SECRET_KEY` | API | مقدار ناامن توسعه | در تولید مقدار تصادفی طولانی قرار دهید |
| `DJANGO_DEBUG` | API | `true` | `false` در تولید؛ `dev_code` فقط در `true` |
| `DJANGO_ALLOWED_HOSTS` | API | `localhost,127.0.0.1,testserver` | فهرست جدا با کاما |
| `DATABASE_URL` | API | SQLite `api/db.sqlite3` | نمونه PostgreSQL: `postgres://iran:iran@127.0.0.1:5433/iran_malek` |
| `DJANGO_MEDIA_ROOT` | API | `api/media` | مسیر ذخیره تصاویر آپلودی |
| `DJANGO_SECURE_COOKIES` | API | `true` وقتی DEBUG=false | برای HTTP محلی `false` |
| `CORS_ALLOWED_ORIGINS` / `CSRF_TRUSTED_ORIGINS` | API | `http://localhost:3000,http://127.0.0.1:3000` | مبدأهای مجاز فرانت‌اند |
| `FRONTEND_URL` | API | `http://localhost:3000` | آدرس عمومی فرانت‌اند |
| `OTP_CODE_TTL_SECONDS` | API | `120` | اعتبار کد |
| `OTP_RESEND_COOLDOWN_SECONDS` | API | `60` | فاصله ارسال مجدد |
| `OTP_MAX_PER_HOUR` | API | `8` | سقف درخواست OTP برای هر شماره |
| `LISTING_EXPIRY_DAYS` | API | `45` | انقضای آگهی |
| `LISTING_MAX_IMAGES` | API | `15` | حداکثر تصاویر هر آگهی |
| `SMS_PROVIDER` | API | خالی | `kavenegar` یا `smsir` |
| `KAVENEGAR_API_KEY` / `KAVENEGAR_SENDER` | API | خالی | تنظیمات کاوه‌نگار |
| `SMS_IR_API_KEY` / `SMS_IR_LINE_NUMBER` | API | خالی | تنظیمات SMS.ir |
| `AI_ASSISTANT_API_KEY` | API | خالی | کلید اختیاری LLM برای تکمیل تحلیل دستیار؛ بدون آن موتور قواعد فارسی کار می‌کند (نام‌های جایگزین: `AI_API_KEY`، `OPENAI_API_KEY`) |
| `AI_ASSISTANT_BASE_URL` | API | `https://api.openai.com/v1` | آدرس سازگار با OpenAI (نام‌های جایگزین: `AI_BASE_URL`، `OPENAI_BASE_URL`) |
| `AI_ASSISTANT_MODEL` | API | `gpt-4o-mini` | مدل مورد استفاده در صورت فعال بودن کلید (نام جایگزین: `AI_MODEL`) |
| `AI_ASSISTANT_TIMEOUT` | API | `12` | مهلت (ثانیه) درخواست به LLM؛ در صورت خطا/تایم‌اوت، تحلیل قواعد محلی پاسخ می‌دهد |
| `API_ORIGIN` | Web (پروکسی) | `http://127.0.0.1:8000` | مقصد Route Handlerهای `/api/*` و `/media/*` |
| `API_INTERNAL_URL` | Web (SSR) | `http://127.0.0.1:8000` | مقصد فراخوانی Server Components |
| `NEXT_PUBLIC_SITE_URL` | Web | `http://localhost:3000` | آدرس عمومی در متادیتا، sitemap و robots |
| `NEXT_PUBLIC_MAP_TILE_URL` | Web | کاشی OpenStreetMap | منبع کاشی نقشه |
| `NEXT_PUBLIC_MAP_ATTRIBUTION` | Web | attribution پیش‌فرض | متن اعتبار کاشی |

متغیرهای فرانت‌اند را در `web/.env.local` قرار دهید (Next.js آن را خودکار می‌خواند). متغیرهای Django را در شل، IDE یا process manager تنظیم کنید؛ Django در این پروژه فایل `.env` را خودکار نمی‌خواند.

---

## دیتابیس PostgreSQL / PostGIS (اختیاری)

```powershell
docker compose -f infra/docker-compose.yml up -d
cd api
$env:DATABASE_URL = "postgres://iran:iran@127.0.0.1:5433/iran_malek"
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py seed_demo
```

- سرویس `db` از ایمیج `postgis/postgis:17-3.5` استفاده می‌کند و روی پورت `5433` میزبان منتشر می‌شود تا با PostgreSQL محلی روی `5432` تداخل نداشته باشد.
- نام دیتابیس/کاربر/رمز و پورت با `POSTGRES_DB`، `POSTGRES_USER`، `POSTGRES_PASSWORD` و `POSTGRES_PORT` قابل تغییرند.
- کد فعلی به PostGIS وابسته نیست و مختصات را در فیلدهای `Decimal` نگه می‌دارد.

---

## مرور API (نسخه `v1`)

همه مسیرها زیر `/api/v1/` هستند (برای فراخوانی از مرورگر: همان مبدأ فرانت‌اند، مثل `/api/v1/listings/`).

- **عمومی:** `GET /health/`، `GET /home/` (شامل `top_cities`، `top_districts` و آمار سراسری)، `GET /locations/` (پارامترهای اختیاری `city=<slug>` و `province=<نام استان>`)، `GET /listings/` (فیلترها، مرتب‌سازی، صفحه‌بندی؛ از جمله `city=<slug>`، `province=<نام استان>`، `district`، `neighborhood`، `agency=<slug>`، `investment=true` و `investment_tag=price|growth`)، `GET /investment/` (خلاصه تب سرمایه‌گذاری: مجموع، قیمت مناسب، پتانسیل رشد و تعداد شهرها)، `GET /statistics/` (آمار زنده بازار مسکن با پارامترهای اختیاری `deal_type`، `property_type`، `province` و `city=<slug>`؛ شامل خلاصه شاخص‌ها، ترکیب معامله و نوع ملک، رتبه‌بندی استان/شهر/منطقه، پراکندگی قیمت، روند ۱۲ ماه گذشته و گزینه‌های فیلتر)، `GET /assistant/` (نمونه درخواست‌ها، انواع امکانات، وضعیت LLM و محدودیت‌ها) و `POST /assistant/` (دستیار هوش مصنوعی؛ بدنه `{"query": "یک خانه می‌خواهم که در نزدیکی یک مدرسه باشد", "limit": 12}`؛ پاسخ شامل تفسیر، چیپ‌های فیلتر، نتایج با `match_score`/`match_reasons`/`nearest_amenity`، وضعیت `relaxed` و `search_query` برای ادامه در جستجوی پیشرفته است)، `GET /listings/<slug>/`، `GET /agencies/` (فقط آژانس‌های همکار تأییدشده)، `GET /agencies/<slug>/`، `GET /branches/` و `GET /branches/<slug>/` (فقط شعب رسمی تأییدشده ایران ملک)، `GET /consultations/meta/` (موضوع‌ها، روش‌ها، بازه‌های زمانی و اطلاعات پشتیبانی) و `POST /consultations/` (ثبت درخواست مشاوره با نام، موبایل، موضوع و اطلاعات اختیاری شهر/روش/زمان/بودجه/توضیحات؛ پاسخ شامل کد پیگیری `IRM-...` است)، `GET /support/meta/` (دسته‌بندی‌ها، وضعیت‌ها، ساعات پاسخ‌گویی و راه‌های تماس)، `POST /support/` (ثبت تیکت پشتیبانی با نام، موبایل، دسته، موضوع و پیام؛ پاسخ شامل کد پیگیری `SUP-...` است) و `GET /support/track/?code=SUP-XXXXXX&phone=09...` (پیگیری وضعیت تیکت با کد پیگیری و موبایل ثبت‌شده)
- **احراز هویت:** `GET /auth/csrf/`، `POST /auth/otp/request/`، `POST /auth/otp/verify/`، `POST /auth/logout/`، `GET|PATCH /auth/me/`
- **کاربر واردشده:** `GET /dashboard/summary/`، `GET /favorites/`، `POST /listings/<slug>/favorite/`، `GET|POST /saved-searches/`، `PATCH|DELETE /saved-searches/<id>/`، `GET|POST /leads/`، `PATCH /leads/<id>/`، `GET|POST|PATCH /my-agency/`
- **مدیریت آگهی:** `POST /listings/`، `GET|PATCH|DELETE /listings/<slug>/`، `POST /listings/<slug>/submit/`، `POST /listings/<slug>/close/`، `POST /listings/<slug>/renew/`، `POST /listings/<slug>/archive/`، `POST /listings/<slug>/images/` (آپلود multipart با فیلد `image`)، `PATCH|DELETE /listings/<slug>/images/<image_id>/` (کاور کردن با `{"is_cover": true}` یا حذف تصویر)
- **گزارش تخلف:** `POST /listings/<slug>/report/` (کاربر واردشده؛ `reason` و `description` اختیاری)
- **ادمین (`is_staff`):** `GET /moderation/summary/`، `GET /moderation/listings/`، `POST /moderation/listings/<id>/approve/` (همراه با امکان فعال‌سازی سرمایه‌گذاری در همان درخواست)، `POST /moderation/listings/<id>/investment/` (تنظیم/حذف آگهی از تب سرمایه‌گذاری)، `POST /moderation/listings/<id>/reject/`، `GET /moderation/agencies/`، `POST /moderation/agencies/<id>/approve/`، `POST /moderation/agencies/<id>/reject/`، `GET /moderation/reports/`، `POST /moderation/reports/<id>/resolve/`، `GET /consultations/` (فهرست صفحه‌بندی‌شده با فیلتر `status`، `topic` و جستجوی `q` و شمارش وضعیت‌ها) و `PATCH /consultations/<id>/` (تغییر وضعیت و یادداشت کارشناس)، `GET /support/` (فهرست صفحه‌بندی‌شده تیکت‌ها با فیلتر `status`، `category` و جستجوی `q` و شمارش وضعیت‌ها) و `PATCH /support/<id>/` (تغییر وضعیت و ثبت پاسخ/یادداشت کارشناس)

نمونه درخواست OTP در حالت توسعه:

```powershell
$body = @{ phone = "09121111111" } | ConvertTo-Json
$res = Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:3000/api/v1/auth/otp/request/" -ContentType "application/json" -Body $body
$res.dev_code
```

یا مستقیم از Django در `http://127.0.0.1:8000/api/v1/...` (مستندات Swagger در `/api/docs/`).

نمونه پرسش از دستیار هوش مصنوعی:

```powershell
$body = @{ query = "یک خانه می‌خواهم که در نزدیکی یک مدرسه باشد"; limit = 12 } | ConvertTo-Json
$res = Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:3000/api/v1/assistant/" -ContentType "application/json; charset=utf-8" -Body ([System.Text.Encoding]::UTF8.GetBytes($body))
$res.interpretation.summary
$res.results | Select-Object title, match_score, nearest_amenity, match_reasons
```

- `interpretation.chips` فیلترهای استخراج‌شده، `interpretation.nearby` امکانات درخواستی و `results[].match_reasons` دلایل تطابق هر آگهی را نشان می‌دهند.
- اگر فیلترهای دقیق نتیجه‌ای نداشته باشند، `relaxed=true` و `relaxed_labels` مراحل بازترشدن شرایط را توضیح می‌دهند.
- دستیار بدون هیچ سرویس خارجی کار می‌کند؛ در صورت تنظیم `AI_ASSISTANT_API_KEY` (یا `OPENAI_API_KEY`)، یک LLM سازگار با OpenAI فقط فیلترهای جاافتاده را تکمیل می‌کند و در صورت خطا یا نبود کلید، تحلیل قواعد محلی پاسخ می‌دهد. `search_query` نیز برای ادامه همان جستجو در `/search` قابل استفاده است.

---

## PWA، نقشه و SEO

- **PWA:** مانیفست در `web/src/app/manifest.ts` (`/manifest.webmanifest`) و سرویس‌ورکر در `web/public/sw.js`. سرویس‌ورکر فقط در build تولیدی ثبت می‌شود؛ پوسته، آیکون‌ها، فونت و صفحه `/offline` را پیش‌کش می‌کند، ناوبری‌ها را network-first با fallback آفلاین پاسخ می‌دهد و مسیرهای `/api/*` و `/media/*` را هرگز کش نمی‌کند.
- **نقشه:** Leaflet + react-leaflet با کاشی OpenStreetMap؛ در صورت نیاز به کاشی داخلی یا سرویس ایرانی، `NEXT_PUBLIC_MAP_TILE_URL` و `NEXT_PUBLIC_MAP_ATTRIBUTION` را تنظیم کنید. موقعیت دقیق آگهی در صفحه عمومی به‌صورت تقریبی (دایره) نمایش داده می‌شود.
- **SEO:** `robots.ts` مسیرهای `/admin`، `/dashboard`، `/login`، `/offline` و `/api/` را از خزش منع می‌کند؛ `sitemap.ts` صفحات ثابت (شامل `/assistant`، `/investment` و `/consultation`)، صفحات جستجوی شهرهای دارای آگهی فعال، شعب رسمی، آژانس‌های تأییدشده و آگهی‌های فعال را می‌سازد. `NEXT_PUBLIC_SITE_URL` را در تولید روی دامنه نهایی تنظیم کنید.

---

## بررسی کیفیت و تست

```powershell
# بک‌اند
cd api
.\.venv\Scripts\python.exe manage.py check
.\.venv\Scripts\python.exe manage.py test

# فرانت‌اند
cd web
npx tsc --noEmit
npm run lint
npm run build
```

- `npm run build` باید همه مسیرهای عمومی، داشبورد و ادمین را بدون خطا بسازد (شامل `/manifest.webmanifest`، `/robots.txt`، `/sitemap.xml`، `/offline`).
- مسیرهای پروکسی `/api/[...path]` و `/media/[...path]` با تست دود کامل (ورود OTP، CRUD آگهی، آپلود تصویر، علاقه‌مندی، درخواست تماس، جستجوی ذخیره‌شده، تأیید ادمین و دانلود تصویر از `/media/`) بررسی شده‌اند.
- ESLint ممکن است هشدارهای غیرمسدودکننده (مثل `watch()` در فرم آگهی و وابستگی‌های `useMemo`) گزارش کند؛ خطای Build یا TypeScript نباید وجود داشته باشد.

---

## نکات استقرار تولید

1. `DJANGO_DEBUG=false`، `DJANGO_SECRET_KEY` قوی و `DJANGO_ALLOWED_HOSTS` دامنه واقعی را تنظیم کنید.
2. پشت HTTPS اجرا کنید و `CORS_ALLOWED_ORIGINS`، `CSRF_TRUSTED_ORIGINS`، `FRONTEND_URL` و `NEXT_PUBLIC_SITE_URL` را با دامنه نهایی هماهنگ کنید.
3. سرویس پیامک (`SMS_PROVIDER`) را پیکربندی کنید؛ بدون آن در حالت غیر DEBUG، درخواست OTP با خطای ۵۰۳ مواجه می‌شود.
4. فایل‌های استاتیک Django را جمع‌آوری و فایل‌های `MEDIA_ROOT` را به‌صورت پایدار (دیسک/استوریج آبجکت) نگهداری کنید؛ در تولید معمولاً Nginx مسیر `/media/` را مستقیم سرو می‌کند.
5. Next.js را با `npm run build` و `next start` (یا پلتفرم مدیریت‌شده) اجرا کنید و `API_ORIGIN`/`API_INTERNAL_URL` را به سرویس Django اشاره دهید.
6. زمان‌بندی اجرای دوره‌ای برای انقضای آگهی‌ها (منطق انقضا در سرویس‌های `listings` پیاده‌سازی شده است) و پاک‌سازی OTPهای منقضی را در نظر بگیرید.

---

## عیب‌یابی سریع

- **ورود انجام نمی‌شود / خطای CSRF:** مطمئن شوید فرانت‌اند از همان مبدأ `/api/v1` صدا می‌زند و `CSRF_TRUSTED_ORIGINS` شامل آدرس فرانت‌اند است. بعد از ری‌استارت API، کوکی‌های قدیمی را پاک کنید.
- **حلقه ریدایرکت روی `/api/v1/.../`:** این پروژه از Route Handlerهای پروکسی استفاده می‌کند و `skipTrailingSlashRedirect` در `web/next.config.ts` فعال است؛ تنظیمات rewrite قدیمی را برنگردانید.
- **نقشه بارگذاری نمی‌شود:** دسترسی به کاشی‌ها را بررسی کنید یا `NEXT_PUBLIC_MAP_TILE_URL` را تغییر دهید. اگر `LocationPicker` در فرم آگهی دیده نمی‌شود، خطاهای کنسول مرورگر را بررسی کنید.
- **تغییرات کد در حالت production دیده نمی‌شود:** پس از تغییر کد باید `npm run build` را دوباره اجرا و سرور Next را ری‌استارت کنید. سرویس‌ورکر ممکن است نسخه قدیمی پوسته را کش کرده باشد؛ در DevTools → Application → Service Workers آن را Unregister یا `Caches` را پاک کنید.
- **بازنشانی داده‌های دمو:** `python manage.py seed_demo --reset` (دیتابیس را flush و مدیا را پاک می‌کند). برای افزودن شهرها و داده‌های سراسر ایران به داده‌های موجود، `python manage.py seed_demo --iran` و برای افزودن فقط شعب رسمی و آگهی‌هایشان، `python manage.py seed_demo --branches` و برای علامت‌گذاری آگهی‌های نمونه سرمایه‌گذاری روی دیتابیس موجود، `python manage.py seed_demo --investments` و برای افزودن نقاط شاخص محله (مدرسه، مترو، بیمارستان و ...) برای دستیار هوش مصنوعی، `python manage.py seed_demo --amenities` را اجرا کنید.
