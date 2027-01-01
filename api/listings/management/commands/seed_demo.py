"""Seed the local database with realistic Tehran demo data.

Usage:
    python manage.py seed_demo           # only if the database is empty
    python manage.py seed_demo --reset   # wipe data (flush) and recreate
"""

import random
from datetime import date, timedelta as td
from decimal import Decimal
from io import BytesIO
from pathlib import Path

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone
from PIL import Image

from accounts.models import OTPCode
from agencies.models import Agency, AgencyMember
from leads.models import Lead
from listings.images import optimize_listing_image
from listings.models import Favorite, Listing, ListingMedia, ModerationLog, Report, SavedSearch
from listings.services import listing_submission_errors
from locations.models import City, District, Neighborhood

User = get_user_model()
SEED_PHOTOS_DIR = settings.BASE_DIR / "seed_assets" / "photos"

DISTRICTS = [
    (1, "شمیران", 35.805, 51.455, [
        ("تجریش", 35.799, 51.434), ("نیاوران", 35.816, 51.471), ("فرمانیه", 35.803, 51.487),
        ("زعفرانیه", 35.805, 51.415), ("الهیه", 35.786, 51.427), ("قیطریه", 35.796, 51.447),
        ("دزاشیب", 35.804, 51.451),
    ]),
    (2, "سعادت‌آباد", 35.765, 51.365, [
        ("سعادت‌آباد", 35.771, 51.373), ("شهرک غرب", 35.762, 51.357), ("گیشا", 35.738, 51.363),
        ("مرزداران", 35.752, 51.343), ("شهرآرا", 35.743, 51.335), ("پونک", 35.762, 51.335),
    ]),
    (3, "ونک", 35.758, 51.425, [
        ("ونک", 35.757, 51.411), ("جردن", 35.767, 51.423), ("قلهک", 35.771, 51.441),
        ("میرداماد", 35.761, 51.435), ("دروس", 35.771, 51.453), ("زرگنده", 35.771, 51.431),
    ]),
    (4, "تهرانپارس", 35.735, 51.525, [
        ("تهرانپارس", 35.733, 51.535), ("حکیمیه", 35.744, 51.512), ("لویزان", 35.759, 51.495),
        ("شمیران‌نو", 35.747, 51.508),
    ]),
    (5, "جنت‌آباد", 35.755, 51.315, [
        ("جنت‌آباد", 35.761, 51.313), ("اکباتان", 35.708, 51.308), ("شهر زیبا", 35.752, 51.298),
        ("شهران", 35.771, 51.288), ("کوی فردوس", 35.753, 51.327),
    ]),
    (6, "یوسف‌آباد", 35.725, 51.385, [
        ("یوسف‌آباد", 35.731, 51.391), ("امیرآباد", 35.733, 51.373), ("کشاورز", 35.721, 51.397),
        ("فاطمی", 35.718, 51.405), ("بهجت‌آباد", 35.718, 51.377),
    ]),
    (7, "سهروردی", 35.725, 51.435, [
        ("سهروردی", 35.728, 51.439), ("حشمتیه", 35.731, 51.451), ("عباس‌آباد", 35.737, 51.427),
        ("باغ صبا", 35.731, 51.443), ("شهید مدرس", 35.737, 51.415),
    ]),
    (8, "نارمک", 35.735, 51.475, [
        ("نارمک", 35.731, 51.479), ("فدک", 35.733, 51.493), ("هفت حوض", 35.727, 51.469),
        ("سبلان", 35.715, 51.455), ("وحیدیه", 35.723, 51.463),
    ]),
    (9, "استاد معین", 35.705, 51.355, [
        ("استاد معین", 35.703, 51.357), ("دکتر هوشیار", 35.695, 51.343), ("دستغیب", 35.701, 51.371),
        ("مهرآباد جنوبی", 35.690, 51.327),
    ]),
    (10, "بریانک", 35.685, 51.365, [
        ("بریانک", 35.679, 51.355), ("هفت چنار", 35.689, 51.371), ("کمیل", 35.671, 51.361),
        ("سلسبیل", 35.691, 51.381),
    ]),
    (11, "منیریه", 35.675, 51.395, [
        ("منیریه", 35.677, 51.401), ("امیریه", 35.679, 51.387), ("وحدت اسلامی", 35.667, 51.393),
        ("راه‌آهن", 35.663, 51.403),
    ]),
    (12, "بهارستان", 35.685, 51.425, [
        ("بهارستان", 35.689, 51.431), ("فردوسی", 35.697, 51.423), ("ایران", 35.693, 51.417),
        ("دروازه شمیران", 35.695, 51.435),
    ]),
    (13, "نیروی هوایی", 35.715, 51.475, [
        ("نیروی هوایی", 35.707, 51.471), ("امامت", 35.713, 51.483), ("دوشان تپه", 35.723, 51.487),
        ("سرآسیاب مظفری", 35.701, 51.481),
    ]),
    (14, "چهارصد دستگاه", 35.675, 51.495, [
        ("چهارصد دستگاه", 35.679, 51.487), ("پرستار", 35.671, 51.499), ("نبرد", 35.683, 51.507),
        ("افسریه", 35.663, 51.511),
    ]),
    (15, "مشیریه", 35.655, 51.475, [
        ("مشیریه", 35.659, 51.467), ("کیانشهر", 35.667, 51.485), ("مسعودیه", 35.647, 51.479),
        ("رجایی", 35.651, 51.489),
    ]),
    (16, "نازی‌آباد", 35.665, 51.425, [
        ("نازی‌آباد", 35.667, 51.413), ("خانی‌آباد", 35.657, 51.423), ("جوادیه", 35.653, 51.411),
        ("یاخچی‌آباد", 35.671, 51.431),
    ]),
    (17, "فلاح", 35.655, 51.365, [
        ("فلاح", 35.659, 51.371), ("یافت‌آباد", 35.649, 51.351), ("زمزم", 35.661, 51.357),
        ("ویلاشهر", 35.651, 51.341),
    ]),
    (18, "شریعتی جنوبی", 35.645, 51.375, [
        ("شریعتی جنوبی", 35.647, 51.383), ("ولیعصر جنوبی", 35.649, 51.371), ("عبدل‌آباد", 35.637, 51.367),
        ("سعیدآباد", 35.641, 51.391),
    ]),
    (19, "خانی‌آباد نو", 35.645, 51.415, [
        ("خانی‌آباد نو", 35.647, 51.421), ("نعمت‌آباد", 35.641, 51.409), ("دولتخواه", 35.651, 51.415),
        ("اسماعیل‌آباد", 35.639, 51.431),
    ]),
    (20, "دولتخواه", 35.635, 51.435, [
        ("شهید رجایی", 35.629, 51.431), ("منصوریه", 35.637, 51.443), ("ابن‌بابویه", 35.639, 51.449),
        ("شهرک والفجر", 35.633, 51.457),
    ]),
    (21, "تهرانسر", 35.715, 51.285, [
        ("تهرانسر", 35.709, 51.271), ("وردآورد", 35.731, 51.247), ("شهرک استقلال", 35.717, 51.301),
        ("غزالی", 35.723, 51.309),
    ]),
    (22, "چیتگر", 35.745, 51.285, [
        ("دریاچه چیتگر", 35.741, 51.271), ("دهکده المپیک", 35.733, 51.291),
        ("شهرک شهید باقری", 35.755, 51.291), ("شهرک گلستان", 35.751, 51.303),
    ]),
]


class Command(BaseCommand):
    help = "Create demo users, Tehran locations, agencies, listings, leads and reports."

    def add_arguments(self, parser):
        parser.add_argument("--reset", action="store_true", help="Flush the database and media first.")
        parser.add_argument(
            "--branches",
            action="store_true",
            help="Add official Hasan Malek branches and their listings to an existing database without resetting it.",
        )

    def handle(self, *args, **options):
        if Listing.objects.exists() or User.objects.exists():
            if options["branches"]:
                with transaction.atomic():
                    self._seed_branches_incremental()
                self.stdout.write(self.style.SUCCESS("Official branches seeded successfully."))
                self.stdout.write("Branch manager login (OTP): 09120001111")
                return
            if not options["reset"]:
                self.stdout.write(
                    self.style.WARNING(
                        "Database already has data. Use --reset to reseed, or --branches to add official branches."
                    )
                )
                return
            call_command("flush", interactive=False, verbosity=0)
            self._clean_media()
        with transaction.atomic():
            self._seed()
        self.stdout.write(self.style.SUCCESS("Demo data seeded successfully."))
        self.stdout.write("Admin login (OTP): 09120000000 | Django admin password: admin12345")
        self.stdout.write("Owner demo: 09121111111 | Agency demo: 09121234567 | Buyer demo: 09122222222")
        self.stdout.write("Branch manager: 09120001111")

    def _clean_media(self):
        import shutil

        for folder in ("listings", "agencies"):
            target = Path(settings.MEDIA_ROOT) / folder
            if target.exists():
                shutil.rmtree(target, ignore_errors=True)

    # ------------------------------------------------------------------ data
    def _seed(self):
        self.photo_cache: dict[int, bytes] = {}
        self.rng = random.Random(1404)
        now = timezone.now()
        today = timezone.localdate()

        city = City.objects.create(
            name="تهران", slug="tehran", province="تهران", latitude=35.7219, longitude=51.3347
        )
        self.districts: dict[int, District] = {}
        self.neighborhoods: dict[tuple[int, str], Neighborhood] = {}
        for number, name, lat, lng, hoods in DISTRICTS:
            district = District.objects.create(
                city=city, number=number, name=name, slug=f"district-{number}",
                latitude=Decimal(str(lat)), longitude=Decimal(str(lng)),
            )
            self.districts[number] = district
            for hood_name, h_lat, h_lng in hoods:
                slug = f"d{number}-{self._slugify(hood_name)}"
                hood = Neighborhood.objects.create(
                    district=district, name=hood_name, slug=slug,
                    latitude=Decimal(str(h_lat)), longitude=Decimal(str(h_lng)),
                )
                self.neighborhoods[(number, hood_name)] = hood

        # Users
        admin = User.objects.create_superuser(
            phone="09120000000", password="admin12345", full_name="مدیر حسن ملک"
        )
        owner = User.objects.create_user(phone="09121111111", full_name="علی رضایی", national_id="0012345678")
        buyer = User.objects.create_user(phone="09122222222", full_name="مریم احمدی", national_id="0087654321")
        buyer2 = User.objects.create_user(phone="09123330000", full_name="حسین مرادی")
        buyer3 = User.objects.create_user(phone="09124440000", full_name="فاطمه نوری")

        # Agencies (owner users + membership)
        agency_specs = [
            ("املاک آرین", "09121234567", "آرین محمدی", "TH-88412", "02188776655",
             "سعادت‌آباد، بلوار دریا، پلاک ۱۲", Agency.Status.VERIFIED,
             "مشاور املاک تخصصی در غرب تهران با بیش از ۱۲ سال تجربه در خرید، فروش و اجاره املاک مسکونی و تجاری."),
            ("مشاور املاک کاخ", "09127654321", "سارا کاظمی", "TH-77120", "02122778899",
             "تجریش، خیابان ولیعصر، نبش کوچه شهیدی", Agency.Status.VERIFIED,
             "تمرکز بر املاک لوکس شمال تهران؛ از آپارتمان‌های نوساز تا ویلاهای خاص با بازدید کارشناسی."),
            ("املاک شهر آفتاب", "09123334455", "رضا افشار", "TH-65231", "02177889900",
             "نارمک، میدان هفت حوض، پلاک ۳", Agency.Status.VERIFIED,
             "کنار شما در شرق و مرکز تهران؛ ثبت سریع آگهی، مشاوره صادقانه و همراهی تا تحویل کلید."),
            ("املاک پایتخت", "09125556677", "نگار رستمی", "TH-90345", "02166554433",
             "ونک، خیابان ملاصدرا، پلاک ۲۱", Agency.Status.PENDING,
             "مشاور املاک در محدوده ونک و جردن؛ در حال تکمیل مدارک پروانه کسب برای تأیید در حسن ملک."),
        ]
        self.agencies: dict[int, Agency] = {}
        self.agency_users: dict[int, User] = {}
        for idx, (name, phone, full_name, license_no, tel, address, status, bio) in enumerate(agency_specs, start=1):
            user = User.objects.create_user(phone=phone, full_name=full_name)
            agency = Agency.objects.create(
                owner=user, name=name, license_number=license_no, city=city, phone=tel,
                address=address, bio=bio, status=status,
                verified_at=now - td(days=40 - idx * 5) if status == Agency.Status.VERIFIED else None,
            )
            AgencyMember.objects.create(agency=agency, user=user, role=AgencyMember.Role.OWNER)
            self.agencies[idx] = agency
            self.agency_users[idx] = user

        self.branches = self._create_branches(city, now)

        for idx, raw in enumerate([*self._listing_specs(), *self._branch_listing_specs()], start=1):
            self._create_listing(idx, raw, today, now)

        self._create_interactions(admin, owner, buyer, buyer2, buyer3, today)

        # Keep IDs referenced for debugging / shell convenience.
        self.admin_user = admin

    @staticmethod
    def _slugify(value: str) -> str:
        from django.utils.text import slugify

        return slugify(value, allow_unicode=True)

    # ------------------------------------------------------- official branches
    def _branch_specs(self):
        return [
            dict(
                slug="central-office",
                name="دفتر مرکزی حسن ملک",
                license_number="HM-HQ-001",
                phone="02191000000",
                address="تهران، خیابان ولیعصر، بالاتر از پارک ساعی، برج نگین، طبقه ۲",
                bio=(
                    "دفتر مرکزی حسن ملک؛ مرجع مستقیم خرید، فروش، رهن و اجاره خانه، زمین و ملک تجاری در تهران. "
                    "تیم کارشناسی ما از بازدید و ارزیابی ملک تا تنظیم قرارداد و انتقال سند همراه شماست."
                ),
                working_hours="شنبه تا پنجشنبه ۹ تا ۲۰، جمعه ۱۰ تا ۱۴",
                services=[
                    "خرید و فروش خانه و زمین",
                    "رهن و اجاره",
                    "رهن کامل",
                    "کارشناسی و ارزیابی ملک",
                    "مشاوره حقوقی و سند",
                ],
                latitude=35.7423,
                longitude=51.4106,
            ),
            dict(
                slug="saadat-abad",
                name="شعبه سعادت‌آباد حسن ملک",
                license_number="HM-BR-002",
                phone="02191000001",
                address="تهران، سعادت‌آباد، بلوار دریا، نبش کوچه مطهری، پلاک ۴۸",
                bio=(
                    "شعبه تخصصی غرب تهران در سعادت‌آباد؛ با تمرکز بر آپارتمان‌های مسکونی، ویلا و زمین‌های محدوده "
                    "منطقه ۲ و ۲۲. بازدید کارشناسی و قیمت‌گذاری ملک شما در این شعبه انجام می‌شود."
                ),
                working_hours="شنبه تا پنجشنبه ۹ تا ۱۹، جمعه ۱۰ تا ۱۴",
                services=[
                    "خرید و فروش آپارتمان و ویلا",
                    "رهن و اجاره",
                    "رهن کامل",
                    "خرید و فروش زمین",
                    "ارزیابی رایگان ملک",
                ],
                latitude=35.7710,
                longitude=51.3720,
            ),
            dict(
                slug="tehranpars",
                name="شعبه تهرانپارس حسن ملک",
                license_number="HM-BR-003",
                phone="02191000002",
                address="تهران، فلکه دوم تهرانپارس، خیابان جشنواره، پلاک ۱۲",
                bio=(
                    "شعبه شرق تهران در قلب تهرانپارس؛ همراه مطمئن برای خرید و فروش خانه، زمین و واحدهای تجاری در "
                    "مناطق ۴، ۸ و ۱۳. ثبت حضوری آگهی و هماهنگی بازدید در همان روز."
                ),
                working_hours="شنبه تا پنجشنبه ۹ تا ۱۹",
                services=[
                    "خرید و فروش خانه و زمین",
                    "رهن و اجاره",
                    "رهن کامل",
                    "سرمایه‌گذاری در زمین",
                    "ثبت حضوری آگهی",
                ],
                latitude=35.7335,
                longitude=51.5362,
            ),
            dict(
                slug="yousef-abad",
                name="شعبه یوسف‌آباد حسن ملک",
                license_number="HM-BR-004",
                phone="02191000003",
                address="تهران، یوسف‌آباد، خیابان فاطمی، نبش خیابان جویبار، پلاک ۲۲",
                bio=(
                    "شعبه مرکز تهران در یوسف‌آباد؛ متخصص آپارتمان‌های مسکونی، دفاتر اداری و مغازه‌های محدوده فاطمی، "
                    "کشاورز و ولیعصر. مشاوره مستقیم و شفاف برای خرید، رهن و اجاره."
                ),
                working_hours="شنبه تا پنجشنبه ۹ تا ۲۰",
                services=[
                    "خرید و فروش آپارتمان و اداری",
                    "رهن و اجاره",
                    "رهن کامل",
                    "اجاره مغازه و دفتر کار",
                    "مشاوره سرمایه‌گذاری",
                ],
                latitude=35.7178,
                longitude=51.4055,
            ),
        ]

    def _branch_owner(self):
        user, created = User.objects.get_or_create(
            phone="09120001111", defaults={"full_name": "حسن ملک"}
        )
        if not created and not user.full_name:
            user.full_name = "حسن ملک"
            user.save(update_fields=["full_name"])
        return user

    def _create_branches(self, city, now):
        owner = self._branch_owner()
        branches: dict[str, Agency] = {}
        for position, spec in enumerate(self._branch_specs(), start=1):
            defaults = {
                "owner": owner,
                "name": spec["name"],
                "license_number": spec["license_number"],
                "city": city,
                "phone": spec["phone"],
                "address": spec["address"],
                "bio": spec["bio"],
                "status": Agency.Status.VERIFIED,
                "verified_at": now - td(days=60 - position * 7),
                "is_own_branch": True,
                "working_hours": spec["working_hours"],
                "services": spec["services"],
                "latitude": Decimal(str(spec["latitude"])),
                "longitude": Decimal(str(spec["longitude"])),
            }
            agency, _ = Agency.objects.update_or_create(slug=spec["slug"], defaults=defaults)
            AgencyMember.objects.get_or_create(
                agency=agency, user=owner, defaults={"role": AgencyMember.Role.OWNER}
            )
            branches[spec["slug"]] = agency
        return branches

    def _seed_branches_incremental(self):
        self.photo_cache = {}
        self.rng = random.Random(1404)
        now = timezone.now()
        today = timezone.localdate()
        city = City.objects.filter(slug="tehran").first()
        if city is None:
            raise RuntimeError("شهر تهران در دیتابیس پیدا نشد. ابتدا seed_demo --reset را اجرا کنید.")
        self.districts = {item.number: item for item in District.objects.filter(city=city)}
        self.neighborhoods = {
            (hood.district.number, hood.name): hood
            for hood in Neighborhood.objects.filter(district__city=city).select_related("district")
        }
        self.branches = self._create_branches(city, now)
        for idx, spec in enumerate(self._branch_listing_specs(), start=1):
            if Listing.objects.filter(title=spec["title"]).exists():
                continue
            self._create_listing(idx, spec, today, now)

    def _branch_listing_specs(self):
        A = Listing.Status.ACTIVE
        SALE = Listing.DealType.SALE
        RENT = Listing.DealType.RENT
        FULL = Listing.DealType.FULL_MORTGAGE
        return [
            # --- دفتر مرکزی: خانه، آپارتمان و اجاره
            dict(
                title="خانه دوبلکس ۲۸۰ متری با حیاط در الهیه",
                deal=SALE,
                ptype="house",
                district=1,
                hood="الهیه",
                area=280,
                land_area=420,
                bedrooms=4,
                year=1401,
                sale=82_000_000_000,
                branch="central-office",
                photos=[2, 18, 10],
                flags=(True, True, True, True),
                verify="document",
                featured=True,
                status=A,
                views=648,
                days_ago=1,
                document="single_page",
                amenities=["حیاط اختصاصی", "استخر", "پارکینگ", "آلاچیق", "تأسیسات مستقل"],
                extra="معامله مستقیم با حسن ملک؛ بازدید حضوری و کارشناسی سند در دفتر مرکزی انجام می‌شود.",
            ),
            dict(
                title="آپارتمان ۱۷۵ متری نوساز در جردن",
                deal=SALE,
                ptype="apartment",
                district=3,
                hood="جردن",
                area=175,
                bedrooms=3,
                floor=6,
                total=10,
                year=1403,
                sale=31_500_000_000,
                branch="central-office",
                photos=[5, 20, 17],
                flags=(True, True, True, True),
                verify="document",
                status=A,
                views=512,
                days_ago=2,
                amenities=["لابی", "استخر", "سالن ورزش", "پارکینگ", "تأسیسات مستقل"],
                extra="کلید نخورده و آماده تحویل؛ دفتر مرکزی حسن ملک مسئول هماهنگی بازدید و قرارداد است.",
            ),
            dict(
                title="اجاره آپارتمان ۱۴۰ متری سه‌خوابه در جردن",
                deal=RENT,
                ptype="apartment",
                district=3,
                hood="جردن",
                area=140,
                bedrooms=3,
                floor=4,
                total=8,
                year=1399,
                deposit=2_500_000_000,
                monthly=70_000_000,
                branch="central-office",
                photos=[5, 19, 17],
                flags=(True, True, True, True),
                verify="license",
                status=A,
                views=436,
                days_ago=2,
                amenities=["لابی", "دوربین مداربسته", "کمد دیواری", "پکیج"],
                extra="بازسازی‌شده و آماده سکونت؛ قرارداد مستقیم با دفتر مرکزی حسن ملک منعقد می‌شود.",
            ),
            # --- شعبه سعادت‌آباد: زمین، آپارتمان و اجاره ویلا
            dict(
                title="زمین ۱۲۰۰ متری با کاربری ویلایی در شهرک گلستان",
                deal=SALE,
                ptype="land",
                district=22,
                hood="شهرک گلستان",
                area=1200,
                land_area=1200,
                sale=36_000_000_000,
                branch="saadat-abad",
                photos=[15],
                flags=(False, False, False, False),
                verify="document",
                status=A,
                views=389,
                days_ago=3,
                document="single_page",
                amenities=["سند تک‌برگ", "کاربری ویلایی", "دسترسی از دو خیابان", "مجوز ساخت"],
                extra="موقعیت عالی برای ساخت ویلای شخصی؛ پرونده و سند در شعبه سعادت‌آباد قابل بررسی است.",
            ),
            dict(
                title="آپارتمان ۱۶۰ متری نوساز در سعادت‌آباد",
                deal=SALE,
                ptype="apartment",
                district=2,
                hood="سعادت‌آباد",
                area=160,
                bedrooms=3,
                floor=5,
                total=8,
                year=1403,
                sale=26_500_000_000,
                branch="saadat-abad",
                photos=[3, 19, 4],
                flags=(True, True, True, True),
                verify="document",
                featured=True,
                status=A,
                views=577,
                days_ago=1,
                amenities=["لابی", "روفت گاردن", "درب ضد سرقت", "کمد دیواری", "پارکینگ"],
                extra="تحویل فوری با سند تک‌برگ؛ بازدید و مذاکره مستقیم در شعبه سعادت‌آباد حسن ملک.",
            ),
            dict(
                title="اجاره خانه ۲۲۰ متری با حیاط در شهرک غرب",
                deal=RENT,
                ptype="house",
                district=2,
                hood="شهرک غرب",
                area=220,
                land_area=300,
                bedrooms=4,
                year=1398,
                deposit=3_000_000_000,
                monthly=95_000_000,
                branch="saadat-abad",
                photos=[12, 5],
                flags=(True, False, True, True),
                verify="license",
                status=A,
                views=341,
                days_ago=3,
                amenities=["حیاط اختصاصی", "پارکینگ", "انباری", "آلاچیق"],
                extra="حیاط سبز و پارکینگ دو خودرو؛ مناسب خانواده‌های ساکن غرب تهران.",
            ),
            # --- شعبه تهرانپارس: زمین و رهن کامل
            dict(
                title="زمین ۵۰۰ متری با مجوز ساخت در حکیمیه",
                deal=SALE,
                ptype="land",
                district=4,
                hood="حکیمیه",
                area=500,
                land_area=500,
                sale=18_000_000_000,
                branch="tehranpars",
                photos=[15],
                flags=(False, False, False, False),
                verify="document",
                featured=True,
                status=A,
                views=452,
                days_ago=4,
                document="single_page",
                amenities=["سند تک‌برگ", "مجوز ساخت ویلایی", "بر اصلی", "آب و برق"],
                extra="فرصت مناسب برای ساخت یا سرمایه‌گذاری در شرق تهران؛ مدارک در شعبه تهرانپارس حسن ملک.",
            ),
            dict(
                title="رهن کامل آپارتمان ۹۰ متری در تهرانپارس",
                deal=FULL,
                ptype="apartment",
                district=4,
                hood="تهرانپارس",
                area=90,
                bedrooms=2,
                floor=3,
                total=5,
                year=1397,
                deposit=1_800_000_000,
                branch="tehranpars",
                photos=[9, 3],
                flags=(True, False, True, False),
                verify="license",
                status=A,
                views=287,
                days_ago=4,
                amenities=["کمد دیواری", "پکیج", "پارکینگ", "انباری"],
                extra="رهن کامل بدون اجاره ماهانه؛ بازدید حضوری با هماهنگی شعبه تهرانپارس.",
            ),
            # --- شعبه یوسف‌آباد: رهن کامل، مغازه و آپارتمان
            dict(
                title="رهن کامل آپارتمان ۱۱۰ متری در فاطمی",
                deal=FULL,
                ptype="apartment",
                district=6,
                hood="فاطمی",
                area=110,
                bedrooms=3,
                floor=2,
                total=6,
                year=1396,
                deposit=4_200_000_000,
                branch="yousef-abad",
                photos=[4, 19],
                flags=(True, True, True, False),
                verify="document",
                status=A,
                views=365,
                days_ago=2,
                amenities=["لابی", "آسانسور", "انباری", "پکیج"],
                extra="واحد سه‌خوابه با نقشه مناسب و دسترسی عالی به مترو؛ قرارداد مستقیم با شعبه یوسف‌آباد.",
            ),
            dict(
                title="اجاره مغازه ۵۵ متری بر اصلی در کشاورز",
                deal=RENT,
                ptype="commercial",
                district=6,
                hood="کشاورز",
                area=55,
                deposit=1_200_000_000,
                monthly=60_000_000,
                branch="yousef-abad",
                photos=[13, 14],
                flags=(False, False, True, False),
                verify="license",
                status=A,
                views=298,
                days_ago=5,
                document="single_page",
                amenities=["بر اصلی", "ویترین شیشه‌ای", "سرویس بهداشتی"],
                extra="موقعیت تجاری مناسب برای کافه، دفتر خدمات یا فروشگاه؛ بازدید از طریق شعبه یوسف‌آباد.",
            ),
            dict(
                title="آپارتمان ۹۸ متری بازسازی‌شده در یوسف‌آباد",
                deal=SALE,
                ptype="apartment",
                district=6,
                hood="یوسف‌آباد",
                area=98,
                bedrooms=2,
                floor=2,
                total=5,
                year=1390,
                sale=11_900_000_000,
                branch="yousef-abad",
                photos=[9, 19],
                flags=(True, True, True, False),
                verify="document",
                status=A,
                views=322,
                days_ago=3,
                renovation="renovated",
                amenities=["درب ضد سرقت", "کمد دیواری", "پکیج", "پارکینگ"],
                extra="بازسازی کامل در سال گذشته؛ فروش مستقیم توسط شعبه یوسف‌آباد حسن ملک.",
            ),
        ]

    # -------------------------------------------------------------- listings
    def _listing_specs(self):
        A = Listing.Status.ACTIVE
        P = Listing.Status.PENDING
        R = Listing.Status.REJECTED
        D = Listing.Status.DRAFT
        C = Listing.Status.CLOSED
        SALE = Listing.DealType.SALE
        RENT = Listing.DealType.RENT
        FULL = Listing.DealType.FULL_MORTGAGE

        specs = [
            # --- Sale apartments (active)
            dict(title="آپارتمان ۱۴۵ متری نوساز در سعادت‌آباد", deal=SALE, ptype="apartment", district=2, hood="سعادت‌آباد",
                 area=145, bedrooms=3, floor=4, total=7, year=1402, sale=22_400_000_000, agency=1, photos=[3, 19, 4],
                 flags=(True, True, True, True), verify="document", featured=True, views=842, days_ago=2,
                 amenities=["لابی", "روفت گاردن", "درب ضد سرقت", "کمد دیواری"],
                 extra="نور عالی، ویو باز و دسترسی پنج دقیقه‌ای به میدان سعادت‌آباد از مزایای این واحد است."),
            dict(title="آپارتمان ۲۱۰ متری کلید نخورده با ویو در زعفرانیه", deal=SALE, ptype="apartment", district=1, hood="زعفرانیه",
                 area=210, bedrooms=4, floor=5, total=8, year=1403, sale=54_000_000_000, agency=2, photos=[5, 20, 17],
                 flags=(True, True, True, True), verify="document", featured=True, views=965, days_ago=3,
                 amenities=["استخر", "سونا", "جکوزی", "لابی", "چیلر", "تأسیسات مستقل"],
                 extra="این واحد در طبقه پنجم یک برج سه واحدی قرار دارد و از تراس آن نمای کامل شمال تهران دیده می‌شود."),
            dict(title="آپارتمان ۹۵ متری بازسازی‌شده نزدیک مترو یوسف‌آباد", deal=SALE, ptype="apartment", district=6, hood="یوسف‌آباد",
                 area=95, bedrooms=2, floor=2, total=5, year=1390, sale=12_800_000_000, owner=True, photos=[9, 19],
                 flags=(True, True, True, False), verify="phone", views=487, days_ago=5, renovation="renovated",
                 amenities=["درب ضد سرقت", "کمد دیواری", "پکیج"],
                 extra="بازسازی کامل در سال ۱۴۰۲ شامل کابینت، سرویس بهداشتی و کفپوش انجام شده است."),
            dict(title="آپارتمان ۱۲۰ متری با پارکینگ و انباری در جنت‌آباد", deal=SALE, ptype="apartment", district=5, hood="جنت‌آباد",
                 area=120, bedrooms=3, floor=3, total=6, year=1398, sale=12_300_000_000, agency=1, photos=[4, 3, 19],
                 flags=(True, True, True, True), verify="license", views=392, days_ago=7,
                 amenities=["درب ضد سرقت", "کمد دیواری", "دوربین مداربسته"],
                 extra="واحد در بلوک جنوبی مجتمع قرار دارد و از ترافیک خیابان اصلی کاملاً دور است."),
            dict(title="آپارتمان ۸۰ متری دوخوابه در ونک", deal=SALE, ptype="apartment", district=3, hood="ونک",
                 area=80, bedrooms=2, floor=6, total=10, year=1395, sale=15_200_000_000, agency=2, photos=[3, 17],
                 flags=(True, True, True, False), verify="license", views=531, days_ago=4,
                 amenities=["لابی", "دوربین مداربسته", "کمد دیواری"],
                 extra="دسترسی بسیار خوب به مترو ونک و مراکز خرید؛ مناسب زوج‌های جوان یا سرمایه‌گذاری."),
            dict(title="آپارتمان ۸۸ متری سه‌خوابه در نارمک", deal=SALE, ptype="apartment", district=8, hood="نارمک",
                 area=88, bedrooms=3, floor=1, total=4, year=1388, sale=7_200_000_000, agency=3, photos=[9, 4],
                 flags=(True, False, True, True), verify="license", views=264, days_ago=9, renovation="normal",
                 amenities=["کمد دیواری", "پکیج"],
                 extra="طبقه اول با حیاط مشترک و نور مناسب؛ نزدیک به میدان نارمک و بازار روز."),
            dict(title="آپارتمان ۱۰۵ متری نوساز در تهرانپارس", deal=SALE, ptype="apartment", district=4, hood="تهرانپارس",
                 area=105, bedrooms=3, floor=2, total=5, year=1403, sale=9_450_000_000, agency=3, photos=[3, 5, 19],
                 flags=(True, True, True, True), verify="license", views=318, days_ago=6, renovation="new",
                 amenities=["لابی", "درب ضد سرقت", "کمد دیواری", "پکیج"],
                 extra="ساخت ۱۴۰۳ با مصالح روز؛ امکان بازدید هماهنگ در روزهای کاری و تعطیل."),
            dict(title="آپارتمان ۱۳۰ متری فول‌امکانات با ویو دریاچه در چیتگر", deal=SALE, ptype="apartment", district=22, hood="دریاچه چیتگر",
                 area=130, bedrooms=3, floor=8, total=15, year=1400, sale=12_350_000_000, agency=1, photos=[20, 3, 17],
                 flags=(True, True, True, True), verify="license", featured=True, views=724, days_ago=1,
                 amenities=["لابی", "استخر", "سالن ورزش", "روفت گاردن", "تأسیسات مستقل"],
                 extra="ویو مستقیم به دریاچه و پارک جنگلی؛ مجتمع دارای نگهبانی ۲۴ ساعته و فضای سبز اختصاصی."),
            dict(title="آپارتمان ۷۰ متری مناسب اولین خانه در نازی‌آباد", deal=SALE, ptype="apartment", district=16, hood="نازی‌آباد",
                 area=70, bedrooms=2, floor=3, total=5, year=1385, sale=3_850_000_000, owner=True, photos=[4, 19],
                 flags=(True, False, False, True), verify="phone", views=198, days_ago=11, renovation="normal",
                 amenities=["کمد دیواری", "پکیج"],
                 extra="قیمت مناسب برای شروع زندگی؛ نزدیک به مترو و مدارس منطقه."),
            dict(title="آپارتمان ۹۰ متری بازسازی‌شده در چهارصد دستگاه", deal=SALE, ptype="apartment", district=14, hood="چهارصد دستگاه",
                 area=90, bedrooms=2, floor=2, total=4, year=1380, sale=5_220_000_000, agency=3, photos=[9, 17],
                 flags=(True, False, True, False), verify="license", views=212, days_ago=13, renovation="renovated",
                 amenities=["درب ضد سرقت", "کمد دیواری"],
                 extra="بازسازی جزئی و نقاشی کامل؛ سند تک‌برگ آماده انتقال."),
            # --- Sale houses / villas
            dict(title="ویلای دوبلکس ۴۵۰ متری با استخر در نیاوران", deal=SALE, ptype="house", district=1, hood="نیاوران",
                 area=450, land_area=600, bedrooms=5, year=1399, sale=135_000_000_000, agency=2, photos=[2, 18, 10],
                 flags=(True, True, True, True), verify="document", featured=True, views=1120, days_ago=4,
                 amenities=["استخر", "حیاط اختصاصی", "آلاچیق", "تأسیسات مستقل", "دوربین مداربسته"],
                 extra="ویلا با معماری مدرن، استخر چهارفصل و حیاط سنگفرش‌شده؛ مناسب سکونت یا دفتر نمایندگی."),
            dict(title="خانه کلاسیک ۲۴۰ متری با حیاط در قلهک", deal=SALE, ptype="house", district=3, hood="قلهک",
                 area=240, land_area=320, bedrooms=4, year=1372, sale=50_400_000_000, agency=2, photos=[12, 5],
                 flags=(True, False, True, True), verify="license", views=455, days_ago=8, renovation="normal",
                 amenities=["حیاط اختصاصی", "پارکینگ", "انباری"],
                 extra="ساختمان دو طبقه با حیاط شمالی و درختان mature؛ امکان اخذ جواز بازسازی وجود دارد."),
            dict(title="ویلایی ۳۲۰ متری با روف‌گاردن در شهرک شهید باقری", deal=SALE, ptype="house", district=22, hood="شهرک شهید باقری",
                 area=320, land_area=400, bedrooms=4, year=1400, sale=27_200_000_000, agency=1, photos=[6, 3],
                 flags=(True, True, True, True), verify="license", views=367, days_ago=10,
                 amenities=["روف‌گاردن", "حیاط اختصاصی", "آلاچیق"],
                 extra="روف‌گاردن زیبا با آلاچیق و فضای باربیکیو؛ دسترسی سریع به بزرگراه همت."),
            # --- Land / commercial / office for sale
            dict(title="زمین ۶۰۰ متری با مجوز ساخت در دهکده المپیک", deal=SALE, ptype="land", district=22, hood="دهکده المپیک",
                 area=600, land_area=600, sale=27_000_000_000, agency=1, photos=[15],
                 flags=(False, False, False, False), verify="license", views=276, days_ago=12, document="single_page",
                 amenities=["سند تک‌برگ", "مجوز ساخت", "بر اصلی"],
                 extra="کاربری مسکونی با پروانه ساخت ویلایی؛ موقعیت مناسب برای ساخت ویلای شخصی."),
            dict(title="مغازه ۴۵ متری بر اصلی در فاطمی", deal=SALE, ptype="commercial", district=6, hood="فاطمی",
                 area=45, sale=18_000_000_000, owner=True, photos=[13, 14],
                 flags=(False, False, True, False), verify="phone", views=309, days_ago=14, document="single_page",
                 amenities=["بر اصلی", "ویترین شیشه‌ای", "سرویس بهداشتی"],
                 extra="مناسب کافه، دفتر خدمات یا فروشگاه تخصصی؛ سرقفلی و ملک با سند تک‌برگ."),
            dict(title="دفتر کار ۱۱۰ متری اداری در جردن", deal=SALE, ptype="office", district=3, hood="جردن",
                 area=110, floor=4, total=9, year=1397, sale=17_600_000_000, agency=2, photos=[14, 13],
                 flags=(True, True, False, False), verify="license", views=341, days_ago=8, document="single_page",
                 amenities=["لابی اداری", "دوربین مداربسته", "تأسیسات مستقل"],
                 extra="کاربری اداری با دو اتاق مجزا و فضای اپن؛ مناسب شرکت‌های کوچک و استارتاپ‌ها."),
            # --- Rent (رهن و اجاره)
            dict(title="اجاره آپارتمان ۱۳۵ متری سه‌خوابه در شهرک غرب", deal=RENT, ptype="apartment", district=2, hood="شهرک غرب",
                 area=135, bedrooms=3, floor=3, total=8, year=1397, deposit=2_000_000_000, monthly=55_000_000, agency=1,
                 photos=[5, 19, 17], flags=(True, True, True, True), verify="document", featured=True, views=691, days_ago=1,
                 amenities=["لابی", "دوربین مداربسته", "کمد دیواری", "پکیج"],
                 extra="خانه کاملاً بازسازی‌شده و آماده سکونت؛ تخلیه و تحویل فوری."),
            dict(title="اجاره آپارتمان ۸۵ متری دوخوابه در یوسف‌آباد", deal=RENT, ptype="apartment", district=6, hood="یوسف‌آباد",
                 area=85, bedrooms=2, floor=1, total=4, year=1392, deposit=700_000_000, monthly=28_000_000, owner=True,
                 photos=[4, 3], flags=(True, False, True, False), verify="phone", views=354, days_ago=4,
                 amenities=["کمد دیواری", "پکیج"],
                 extra="طبقه اول با دسترسی مستقل؛ مناسب خانواده‌های کوچک، نزدیک به مترو."),
            dict(title="اجاره آپارتمان ۷۵ متری دوخوابه در هفت‌حوض", deal=RENT, ptype="apartment", district=8, hood="هفت حوض",
                 area=75, bedrooms=2, floor=2, total=3, year=1389, deposit=400_000_000, monthly=18_000_000, agency=3,
                 photos=[9, 19], flags=(False, False, True, False), verify="license", views=207, days_ago=6,
                 amenities=["کمد دیواری", "پکیج"],
                 extra="دسترسی آسان به میدان هفت حوض و خط مترو؛ شارژ ساختمان ماهانه مبلغ کمی است."),
            dict(title="اجاره آپارتمان ۹۶ متری در فاز دو اکباتان", deal=RENT, ptype="apartment", district=5, hood="اکباتان",
                 area=96, bedrooms=2, floor=5, total=12, year=1377, deposit=800_000_000, monthly=25_000_000, agency=1,
                 photos=[3, 20], flags=(True, True, True, True), verify="license", views=298, days_ago=7,
                 amenities=["لابی", "دوربین مداربسته", "فضای سبز"],
                 extra="واحد فاز دو با پارکینگ سندی؛ دسترسی عالی به مترو اکباتان و بزرگراه."),
            dict(title="اجاره مغازه ۶۰ متری مناسب کافه در میرداماد", deal=RENT, ptype="commercial", district=3, hood="میرداماد",
                 area=60, deposit=1_500_000_000, monthly=80_000_000, owner=True, photos=[13, 14],
                 flags=(False, False, True, True), verify="phone", views=332, days_ago=3,
                 amenities=["بر اصلی", "ویترین شیشه‌ای", "سرویس بهداشتی"],
                 extra="موقعیت مکانی عالی با عبور و مرور بالا؛ مناسب کافه، رستوران یا فروشگاه برند."),
            dict(title="اجاره دفتر کار ۱۲۰ متری در خیابان کشاورز", deal=RENT, ptype="office", district=6, hood="کشاورز",
                 area=120, floor=3, total=6, year=1394, deposit=1_000_000_000, monthly=65_000_000, agency=2,
                 photos=[14, 13], flags=(True, True, False, False), verify="license", views=244, days_ago=5,
                 amenities=["لابی اداری", "تأسیسات مستقل", "دوربین مداربسته"],
                 extra="فضای اداری بازسازی‌شده با موقعیت مرکزی و دسترسی سریع به مترو."),
            # --- Full mortgage (رهن کامل)
            dict(title="رهن کامل آپارتمان ۱۲۵ متری در سعادت‌آباد", deal=FULL, ptype="apartment", district=2, hood="سعادت‌آباد",
                 area=125, bedrooms=3, floor=4, total=7, year=1399, deposit=4_500_000_000, agency=1,
                 photos=[20, 3, 19], flags=(True, True, True, False), verify="document", featured=True, views=733, days_ago=1,
                 amenities=["لابی", "درب ضد سرقت", "کمد دیواری", "پکیج"],
                 extra="رهن کامل بدون اجاره ماهانه؛ واحد تمیز و آماده تحویل با پارکینگ و انباری."),
            dict(title="رهن کامل آپارتمان ۱۸۰ متری در فرمانیه", deal=FULL, ptype="apartment", district=1, hood="فرمانیه",
                 area=180, bedrooms=3, floor=3, total=6, year=1396, deposit=9_000_000_000, agency=2,
                 photos=[5, 17, 9], flags=(True, True, True, True), verify="license", views=512, days_ago=4,
                 amenities=["لابی", "دوربین مداربسته", "تأسیسات مستقل"],
                 extra="واحد سه‌خوابه با نقشه بسیار مناسب و نورگیری عالی در یکی از بهترین خیابان‌های فرمانیه."),
            dict(title="رهن کامل آپارتمان ۹۰ متری در سهروردی", deal=FULL, ptype="apartment", district=7, hood="سهروردی",
                 area=90, bedrooms=2, floor=2, total=5, year=1390, deposit=2_400_000_000, owner=True,
                 photos=[4, 19], flags=(True, False, True, True), verify="phone", views=289, days_ago=8,
                 amenities=["کمد دیواری", "پکیج"],
                 extra="دسترسی سریع به مترو سهروردی و خیابان پاسداران؛ مناسب زوج‌های جوان."),
            dict(title="رهن کامل آپارتمان ۱۰۰ متری در شهرک گلستان", deal=FULL, ptype="apartment", district=22, hood="شهرک گلستان",
                 area=100, bedrooms=2, floor=3, total=8, year=1398, deposit=2_200_000_000, agency=1,
                 photos=[3, 9], flags=(True, True, True, False), verify="license", views=263, days_ago=9,
                 amenities=["لابی", "دوربین مداربسته", "پکیج"],
                 extra="واحد دوخوابه در مجتمع آرام با دسترسی مناسب به بزرگراه و مراکز خرید."),
            dict(title="رهن کامل ویلای ۳۰۰ متری در نیاوران", deal=FULL, ptype="house", district=1, hood="نیاوران",
                 area=300, land_area=400, bedrooms=4, year=1394, deposit=15_000_000_000, agency=2,
                 photos=[1, 4], flags=(True, True, True, True), verify="license", views=401, days_ago=6,
                 amenities=["حیاط اختصاصی", "آلاچیق", "تأسیسات مستقل"],
                 extra="ویلای دوبلکس با حیاط سبز و پارکینگ دو خودرو؛ مناسب سکونت دائم یا موقت."),
            dict(title="رهن کامل آپارتمان ۱۱۰ متری در حکیمیه", deal=FULL, ptype="apartment", district=4, hood="حکیمیه",
                 area=110, bedrooms=3, floor=1, total=4, year=1395, deposit=2_000_000_000, agency=3,
                 photos=[9, 3], flags=(True, False, True, True), verify="license", views=221, days_ago=10,
                 amenities=["کمد دیواری", "پکیج"],
                 extra="طبقه اول با حیاط اختصاصی کوچک؛ محیط آرام و مناسب خانواده."),
            # --- Pending review
            dict(title="آپارتمان ۱۰۰ متری دوخوابه در پونک", deal=SALE, ptype="apartment", district=2, hood="پونک",
                 area=100, bedrooms=2, floor=3, total=5, year=1399, sale=13_500_000_000, owner=True, photos=[4, 5],
                 flags=(True, True, True, False), verify="none", status=P,
                 amenities=["کمد دیواری", "پکیج"], extra="نزدیک به میدان پونک و دسترسی سریع به بزرگراه اشرفی اصفهانی."),
            dict(title="آپارتمان ۱۶۰ متری لوکس در عباس‌آباد", deal=SALE, ptype="apartment", district=7, hood="عباس‌آباد",
                 area=160, bedrooms=3, floor=5, total=9, year=1401, sale=29_000_000_000, agency=1, photos=[3, 20, 17],
                 flags=(True, True, True, True), verify="none", status=P,
                 amenities=["لابی", "استخر", "سالن ورزش", "تأسیسات مستقل"],
                 extra="برج لوکس با لابی‌من و امکانات رفاهی کامل؛ ویو دائمی به بوستان."),
            # --- Rejected (owner demo)
            dict(title="آپارتمان ۶۰ متری در جنت‌آباد", deal=SALE, ptype="apartment", district=5, hood="جنت‌آباد",
                 area=60, bedrooms=1, floor=1, total=3, year=1388, sale=6_500_000_000, owner=True, photos=[4],
                 flags=(True, False, False, False), verify="none", status=R, days_ago=2,
                 rejection_reason="تصاویر بارگذاری‌شده با ملک معرفی‌شده تطابق ندارد. لطفاً تصاویر واقعی ملک را بارگذاری کنید.",
                 amenities=["پکیج"], extra="واحد یک‌خوابه در طبقه اول؛ مناسب سرمایه‌گذاری."),
            # --- Draft (owner demo) - intentionally incomplete
            dict(title="آپارتمان ۸۵ متری در شهران", deal=SALE, ptype="apartment", district=5, hood="شهران",
                 area=85, bedrooms=2, floor=2, total=5, year=1396, sale=9_800_000_000, owner=True, photos=[],
                 flags=(True, True, False, False), verify="none", status=D, has_coords=False,
                 amenities=[], extra=""),
            # --- Closed (owner demo)
            dict(title="آپارتمان ۱۱۰ متری در پونک", deal=SALE, ptype="apartment", district=2, hood="پونک",
                 area=110, bedrooms=2, floor=4, total=6, year=1394, sale=11_800_000_000, owner=True, photos=[9, 4],
                 flags=(True, True, True, False), verify="phone", status=C, closure="sold", days_ago=20, closed_days_ago=2,
                 amenities=["کمد دیواری", "پکیج"], extra="فروش با شرایط ویژه و تحویل فوری انجام شد."),
        ]
        return specs

    def _description_for(self, spec, neighborhood, district) -> str:
        if spec.get("status") == Listing.Status.DRAFT:
            return ""
        area = spec["area"]
        ptype = spec["ptype"]
        if ptype == "land":
            lead = f"زمین {area} متری در {neighborhood.name}، {district.name} با موقعیت دسترسی مناسب."
        elif ptype == "commercial":
            lead = f"ملک تجاری {area} متری در {neighborhood.name}، {district.name} با موقعیت تجاری مناسب."
        elif ptype == "office":
            lead = f"فضای اداری {area} متری در {neighborhood.name}، {district.name} مناسب کسب‌وکارهای کوچک و متوسط."
        elif ptype == "house":
            lead = f"خانه {area} متری در {neighborhood.name}، {district.name} با حیاط و فضای اختصاصی."
        else:
            lead = f"آپارتمان {area} متری در {neighborhood.name}، {district.name} با دسترسی مناسب به مترو، مراکز خرید و خدمات شهری."
        extra = spec.get("extra", "")
        tail = "برای هماهنگی بازدید یا دریافت اطلاعات بیشتر، درخواست خود را از طریق همین صفحه ثبت کنید."
        return f"{lead} {extra} {tail}".strip()

    def _create_listing(self, idx, spec, today, now):
        district = self.districts[spec["district"]]
        neighborhood = self.neighborhoods[(spec["district"], spec["hood"])]
        agency = None
        if spec.get("branch"):
            agency = self.branches[spec["branch"]]
        elif spec.get("agency"):
            agency = self.agencies.get(spec["agency"])
        owner = agency.owner if agency else User.objects.get(phone="09121111111")
        status = spec.get("status", Listing.Status.ACTIVE)
        flags = spec.get("flags", (False, False, False, False))
        days_ago = spec.get("days_ago", 5)
        jitter = Decimal(str(round(self.rng.uniform(-0.004, 0.004), 4)))
        jitter2 = Decimal(str(round(self.rng.uniform(-0.004, 0.004), 4)))
        has_coords = spec.get("has_coords", True)
        lat = (neighborhood.latitude + jitter).quantize(Decimal("0.001")) if has_coords else None
        lng = (neighborhood.longitude + jitter2).quantize(Decimal("0.001")) if has_coords else None

        published_at = None
        expires_at = None
        submitted_at = None
        closed_at = None
        if status == Listing.Status.ACTIVE:
            published_at = now - td(days=days_ago, hours=idx % 7)
            expires_at = published_at + td(days=45)
        elif status == Listing.Status.CLOSED:
            published_at = now - td(days=days_ago)
            expires_at = published_at + td(days=45)
            closed_at = now - td(days=spec.get("closed_days_ago", 2))
        elif status == Listing.Status.PENDING:
            submitted_at = now - td(hours=(idx % 5) * 3 + 1)
        elif status == Listing.Status.REJECTED:
            submitted_at = now - td(days=days_ago, hours=2)

        listing = Listing.objects.create(
            title=spec["title"],
            description=spec.get("description") or self._description_for(spec, neighborhood, district),
            deal_type=spec["deal"],
            property_type=spec["ptype"],
            owner=owner,
            agency=agency,
            city=district.city,
            district=district,
            neighborhood=neighborhood,
            address=f"{neighborhood.name}، نزدیک خیابان اصلی" if has_coords else "",
            latitude=lat,
            longitude=lng,
            area=spec["area"],
            land_area=spec.get("land_area"),
            bedrooms=spec.get("bedrooms"),
            bathrooms=1 if spec["ptype"] in {"apartment", "house"} and spec.get("bedrooms") else None,
            floor=spec.get("floor"),
            total_floors=spec.get("total"),
            units_per_floor=2 if spec["ptype"] == "apartment" else None,
            build_year=spec.get("year"),
            has_parking=flags[0],
            has_elevator=flags[1],
            has_storage=flags[2],
            has_balcony=flags[3],
            renovation=spec.get("renovation", "new" if spec.get("year", 0) >= 1402 else "normal" if spec.get("year") else ""),
            document_type=spec.get("document", "single_page"),
            amenities=spec.get("amenities", []),
            sale_price=spec.get("sale"),
            deposit=spec.get("deposit"),
            monthly_rent=spec.get("monthly"),
            negotiable=spec.get("negotiable", False),
            status=status,
            closure=spec.get("closure", ""),
            rejection_reason=spec.get("rejection_reason", ""),
            verification_level=spec.get("verify", "none") if status in {Listing.Status.ACTIVE, Listing.Status.CLOSED} else "none",
            is_featured=spec.get("featured", False) and status == Listing.Status.ACTIVE,
            submitted_at=submitted_at,
            published_at=published_at,
            expires_at=expires_at,
            closed_at=closed_at,
            views_count=spec.get("views", 0),
        )

        for order, photo_no in enumerate(spec.get("photos", [])):
            data = self._photo_bytes(photo_no)
            media = ListingMedia(listing=listing, is_cover=(order == 0), order=order)
            media.image.save(f"seed-{photo_no:02d}.jpg", ContentFile(data), save=True)

        if status == Listing.Status.ACTIVE and listing_submission_errors(listing):
            raise RuntimeError(
                f"Seed listing #{idx} ({listing.title}) is incomplete: {listing_submission_errors(listing)}"
            )

    def _photo_bytes(self, number: int) -> bytes:
        if number in self.photo_cache:
            return self.photo_cache[number]
        path = SEED_PHOTOS_DIR / f"{number:02d}.jpg"
        if path.exists():
            upload = SimpleUploadedFile(path.name, path.read_bytes(), content_type="image/jpeg")
            content = optimize_listing_image(upload)
            data = content.read()
        else:
            # Fallback gradient so seeding works even without the bundled photos.
            image = Image.new("RGB", (1200, 800), (215, 220, 226))
            for x in range(0, 1200, 8):
                for y in range(0, 800, 8):
                    shade = 195 + ((x + y + number * 17) % 45)
                    image.paste((shade, shade - 6, shade - 12), (x, y, x + 8, y + 8))
            buffer = BytesIO()
            image.save(buffer, format="JPEG", quality=80)
            data = buffer.getvalue()
        self.photo_cache[number] = data
        return data

    # ----------------------------------------------------------- interactions
    def _create_interactions(self, admin, owner, buyer, buyer2, buyer3, today):
        l = {item.title: item for item in Listing.objects.all()}

        def lead(listing_title, sender, lead_type, status, message, days_ago=0, pref_days=None, pref_time=""):
            listing = l[listing_title]
            lead = Lead.objects.create(
                listing=listing,
                sender=sender,
                type=lead_type,
                full_name=sender.full_name,
                phone=sender.phone,
                message=message,
                preferred_date=today + td(days=pref_days) if pref_days is not None else None,
                preferred_time=pref_time,
                status=status,
            )
            Lead.objects.filter(pk=lead.pk).update(created_at=timezone.now() - td(days=days_ago, hours=3))

        t1 = "آپارتمان ۱۴۵ متری نوساز در سعادت‌آباد"
        t2 = "آپارتمان ۲۱۰ متری کلید نخورده با ویو در زعفرانیه"
        t3 = "آپارتمان ۹۵ متری بازسازی‌شده نزدیک مترو یوسف‌آباد"
        t4 = "آپارتمان ۱۲۰ متری با پارکینگ و انباری در جنت‌آباد"
        t8 = "آپارتمان ۱۳۰ متری فول‌امکانات با ویو دریاچه در چیتگر"
        t11 = "ویلای دوبلکس ۴۵۰ متری با استخر در نیاوران"
        t17 = "اجاره آپارتمان ۱۳۵ متری سه‌خوابه در شهرک غرب"
        t19 = "اجاره آپارتمان ۷۵ متری دوخوابه در هفت‌حوض"
        t23 = "رهن کامل آپارتمان ۱۲۵ متری در سعادت‌آباد"

        lead(t1, buyer, Lead.Type.VIEWING, Lead.Status.NEW, "سلام، برای بازدید این واحد آخر هفته وقت دارید؟", 0, 2, "عصر (۱۶ تا ۱۹)")
        lead(t17, buyer, Lead.Type.CONTACT, Lead.Status.CONTACTED, "برای اجاره این واحد شرایط ودیعه قابل مذاکره است؟", 1)
        lead(t3, buyer, Lead.Type.VIEWING, Lead.Status.NEW, "لطفاً برای بازدید روز پنجشنبه هماهنگ کنید.", 0, 3, "صبح (۹ تا ۱۲)")
        lead(t23, buyer, Lead.Type.CONTACT, Lead.Status.CLOSED, "امکان بازدید فوری وجود دارد؟", 3)
        lead(t8, buyer2, Lead.Type.VIEWING, Lead.Status.NEW, "برای خرید نقدی، امکان بازدید امروز هست؟", 0, 1, "عصر")
        lead(t4, buyer2, Lead.Type.CONTACT, Lead.Status.CONTACTED, "قیمت اعلام‌شده قابل مذاکره است؟", 2)
        lead(t2, buyer3, Lead.Type.CONTACT, Lead.Status.NEW, "برای این واحد امکان معاوضه با آپارتمان در منطقه ۳ هست؟", 0)
        lead(t11, buyer3, Lead.Type.VIEWING, Lead.Status.NEW, "برای بازدید ویلا روز جمعه وقت دارید؟", 1, 4, "صبح")
        lead(t19, buyer3, Lead.Type.CONTACT, Lead.Status.NEW, "ودیعه قابل تبدیل به چک است؟", 0)

        for user, titles in (
            (buyer, [t1, t17, t23, t11]),
            (buyer2, [t2, t8]),
            (buyer3, [t19]),
            (owner, [t2]),
        ):
            for title in titles:
                Favorite.objects.get_or_create(user=user, listing=l[title])

        SavedSearch.objects.create(
            user=buyer, title="خرید آپارتمان در سعادت‌آباد",
            query="deal_type=sale&property_type=apartment&district=2&min_bedrooms=2&ordering=price_desc",
        )
        SavedSearch.objects.create(
            user=buyer, title="اجاره در منطقه ۶", query="deal_type=rent&district=6&ordering=newest"
        )
        SavedSearch.objects.create(
            user=owner, title="رهن کامل تهران", query="deal_type=full_mortgage&ordering=price_asc"
        )

        report1 = Report.objects.create(
            listing=l["آپارتمان ۹۰ متری بازسازی‌شده در چهارصد دستگاه"],
            reporter=buyer,
            reason=Report.Reason.WRONG_INFO,
            description="قیمت اعلام‌شده با قیمت روز منطقه همخوانی ندارد و تصاویر قدیمی به نظر می‌رسد.",
        )
        Report.objects.create(
            listing=l["آپارتمان ۲۱۰ متری کلید نخورده با ویو در زعفرانیه"],
            reporter=buyer3,
            reason=Report.Reason.FAKE,
            description="مشخصات ملک با آگهی مشابه در سایت‌های دیگر متفاوت است.",
        )
        report3 = Report.objects.create(
            listing=l["اجاره آپارتمان ۷۵ متری دوخوابه در هفت‌حوض"],
            reporter=buyer2,
            reason=Report.Reason.SOLD,
            description="این واحد قبلاً اجاره داده شده است.",
            status=Report.Status.DISMISSED,
            reviewed_by=admin,
            reviewed_at=timezone.now() - td(hours=8),
            admin_note="آگهی‌دهنده تأیید کرد ملک هنوز موجود است؛ گزارش رد شد.",
        )
        ModerationLog.objects.create(
            listing=report3.listing, report=report3, actor=admin, action="report_dismiss",
            note="آگهی هنوز موجود است.",
        )
        ModerationLog.objects.create(
            listing=l["آپارتمان ۶۰ متری در جنت‌آباد"], actor=admin, action="listing_rejected",
            note="تصاویر با ملک تطابق ندارد.",
        )
        ModerationLog.objects.create(
            agency=self.agencies[1], actor=admin, action="agency_approved", note="پروانه کسب بررسی و تأیید شد.",
        )
        # Silence unused warnings for intentional references in resets.
        _ = report1
