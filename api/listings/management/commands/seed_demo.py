"""Seed the local database with realistic Iran-wide demo data.

Usage:
    python manage.py seed_demo           # only if the database is empty
    python manage.py seed_demo --reset   # wipe data (flush) and recreate
    python manage.py seed_demo --iran    # add all Iran cities and sample non-Tehran data incrementally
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
from locations.models import Amenity, City, District, Neighborhood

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


# Province capitals and major cities across Iran. Each entry is:
# (name, slug, province, latitude, longitude, [(district_name, [neighborhood_name, ...]), ...])
# Neighborhood coordinates are generated deterministically around the city center so demo
# data stays inside Iran without hand-maintaining hundreds of coordinate pairs.
IRAN_CITIES = [
    ("مشهد", "mashhad", "خراسان رضوی", 36.2605, 59.6168, [
        ("منطقه ثامن", ["حرم", "نواب صفوی", "پاستور"]),
        ("منطقه وکیل‌آباد", ["وکیل‌آباد", "ملک‌آباد", "احمدآباد"]),
    ]),
    ("اصفهان", "isfahan", "اصفهان", 32.6546, 51.6680, [
        ("منطقه مرکزی", ["چهارباغ", "سپاهان", "جلفا"]),
        ("منطقه شمال", ["مرداویج", "خانه اصفهان", "شهرک نور"]),
    ]),
    ("کرج", "karaj", "البرز", 35.8400, 50.9391, [
        ("منطقه مرکزی", ["عظیمیه", "گوهردشت", "جهانشهر"]),
        ("منطقه شرق", ["مهرشهر", "کیانمهر", "هفت تیر"]),
    ]),
    ("شیراز", "shiraz", "فارس", 29.5918, 52.5837, [
        ("منطقه مرکزی", ["قصردشت", "معالی‌آباد", "زند"]),
        ("منطقه غرب", ["فرهنگ‌شهر", "گلدشت", "صدرا"]),
    ]),
    ("تبریز", "tabriz", "آذربایجان شرقی", 38.0800, 46.2919, [
        ("منطقه باغمیشه", ["باغمیشه", "ولیعصر", "ابوریحان"]),
        ("منطقه مرکز", ["ائل‌گلی", "قره‌آغاج", "منظریه"]),
    ]),
    ("قم", "qom", "قم", 34.6401, 50.8764, [
        ("منطقه مرکزی", ["صبح", "پردیسان", "شیخ‌آباد"]),
        ("منطقه جنوب", ["جمکران", "شکوهیه", "قنوات"]),
    ]),
    ("اهواز", "ahvaz", "خوزستان", 31.3183, 48.6706, [
        ("منطقه مرکزی", ["کیانپارس", "امانیه", "زیتون کارمندی"]),
        ("منطقه شرق", ["کوروش", "پادادشهر", "گلستان"]),
    ]),
    ("کرمانشاه", "kermanshah", "کرمانشاه", 34.3142, 47.0650, [
        ("منطقه مرکزی", ["الهیه", "باغ نی", "طاق‌بستان"]),
        ("منطقه شرق", ["حافظیه", "شریعتی", "مظفری"]),
    ]),
    ("ارومیه", "urmia", "آذربایجان غربی", 37.5527, 45.0761, [
        ("منطقه مرکز", ["استادان", "جهانگیر", "کوی امیر"]),
        ("منطقه شمال", ["نازلو", "بند", "ارس"]),
    ]),
    ("رشت", "rasht", "گیلان", 37.2808, 49.5832, [
        ("منطقه مرکزی", ["گلسار", "سبزه میدان", "پیربازار"]),
        ("منطقه شرق", ["منظریه", "آپادانا", "سرخه‌حصاری"]),
    ]),
    ("زاهدان", "zahedan", "سیستان و بلوچستان", 29.4963, 60.8629, [
        ("منطقه مرکزی", ["خیابان شریعتی", "فلسطین", "پاسداران"]),
        ("منطقه شمال", ["دومک", "کوی امیرالمؤمنین", "باهنر"]),
    ]),
    ("همدان", "hamadan", "همدان", 34.7983, 48.5146, [
        ("منطقه مرکزی", ["مرکز شهر", "بلوار ارم", "بوعلی"]),
        ("منطقه شرق", ["پردیس", "مفتح", "شهرک مدنی"]),
    ]),
    ("کرمان", "kerman", "کرمان", 30.2839, 57.0834, [
        ("منطقه مرکزی", ["گلزار", "شهرک الغدیر", "سراسیاب"]),
        ("منطقه غرب", ["هفت‌باغ", "ماهان", "سراسر"]),
    ]),
    ("یزد", "yazd", "یزد", 31.8974, 54.3569, [
        ("منطقه مرکزی", ["صفائیه", "امیرچقماق", "میدان خان"]),
        ("منطقه شمال", ["آزادشهر", "کوی صنعتی", "شهرک فیروزآباد"]),
    ]),
    ("اردبیل", "ardabil", "اردبیل", 38.2498, 48.2933, [
        ("منطقه مرکزی", ["سرچشمه", "شهرک کارشناسان", "علی‌قاپو"]),
        ("منطقه غرب", ["میراش", "حسینیه", "ملاباشی"]),
    ]),
    ("بندرعباس", "bandar-abbas", "هرمزگان", 27.1832, 56.2666, [
        ("منطقه مرکزی", ["بلوار ساحلی", "گلشهر", "چهارراه دادگستری"]),
        ("منطقه شرق", ["نایبند", "شهرک پیامبر اعظم", "چاه‌ستون"]),
    ]),
    ("اراک", "arak", "مرکزی", 34.0917, 49.6892, [
        ("منطقه مرکزی", ["مصلی", "شریعتی", "امیرکبیر"]),
        ("منطقه جنوب", ["قائم‌مقام", "سنجان", "شهرک ولیعصر"]),
    ]),
    ("قزوین", "qazvin", "قزوین", 36.2688, 50.0041, [
        ("منطقه مرکزی", ["سبزپوشان", "مینودر", "خرم"]),
        ("منطقه شمال", ["مهرگان", "پردیس", "الوند"]),
    ]),
    ("زنجان", "zanjan", "زنجان", 36.6769, 48.4963, [
        ("منطقه مرکزی", ["سبزه‌میدان", "اعظمیه", "فلسطین"]),
        ("منطقه شرق", ["گاوازنگ", "شهرک بهمن", "نیما"]),
    ]),
    ("سنندج", "sanandaj", "کردستان", 35.3219, 46.9862, [
        ("منطقه مرکزی", ["آزادی", "شهرک نصر", "تپه حسن‌آباد"]),
        ("منطقه شرق", ["فرجه", "ملاوی", "بهاران"]),
    ]),
    ("خرم‌آباد", "khorramabad", "لرستان", 33.4878, 48.3558, [
        ("منطقه مرکزی", ["شهرک ارتش", "فلک‌الدین", "مهدیه"]),
        ("منطقه شرق", ["پلدختر", "کوی مؤحد", "گلستان"]),
    ]),
    ("گرگان", "gorgan", "گلستان", 36.8427, 54.4439, [
        ("منطقه مرکزی", ["میدان وحدت", "گلشهر", "سرو"]),
        ("منطقه جنوب", ["شهرک الغدیر", "وزینه", "عدالت"]),
    ]),
    ("ساری", "sari", "مازندران", 36.5633, 53.0601, [
        ("منطقه مرکزی", ["میدان ساعت", "خزر", "فرهنگ"]),
        ("منطقه شمال", ["شهرک پاسداران", "مهدی‌آباد", "تجن"]),
    ]),
    ("بجنورد", "bojnord", "خراسان شمالی", 37.4747, 57.3290, [
        ("منطقه مرکزی", ["فلکه دانشگاه", "اسلامی", "بش‌قارداش"]),
        ("منطقه شرق", ["شهرک گلستان", "پذیران", "ملک‌آباد"]),
    ]),
    ("بیرجند", "birjand", "خراسان جنوبی", 32.8663, 59.2211, [
        ("منطقه مرکزی", ["چهارراه شهدا", "ابوذر", "مهرشهر"]),
        ("منطقه شمال", ["باغ‌ستان", "امیرآباد", "معلم"]),
    ]),
    ("بوشهر", "bushehr", "بوشهر", 28.9234, 50.8382, [
        ("منطقه مرکزی", ["بافت قدیم", "ساحلی", "ریشهر"]),
        ("منطقه شمال", ["عالی‌شهر", "جم", "شیرینو"]),
    ]),
    ("ایلام", "ilam", "ایلام", 33.6374, 46.4227, [
        ("منطقه مرکزی", ["چهارراه رسالت", "سه‌راه مخابرات", "شاهد"]),
        ("منطقه غرب", ["کوی رزمندگان", "باغ فردوس", "مهدیه"]),
    ]),
    ("یاسوج", "yasuj", "کهگیلویه و بویراحمد", 30.6682, 51.5880, [
        ("منطقه مرکزی", ["بلوار جمهوری", "چهارراه وجل", "میدان جهاد"]),
        ("منطقه جنوب", ["اکبرآباد", "شهرک نصر", "مادوان"]),
    ]),
    ("سمنان", "semnan", "سمنان", 35.5769, 53.3920, [
        ("منطقه مرکزی", ["میدان امام", "باغشهر", "شهید بهشتی"]),
        ("منطقه شرق", ["قطب صنعتی", "مهدی‌شهر", "شهرک گلستان"]),
    ]),
    ("شهرکرد", "shahrekord", "چهارمحال و بختیاری", 32.3256, 50.8644, [
        ("منطقه مرکزی", ["میدان انقلاب", "رهک", "شهرک ولیعصر"]),
        ("منطقه جنوب", ["حافظیه", "چالشتر", "اشکفتک"]),
    ]),
    ("کیش", "kish", "هرمزگان", 26.5578, 53.9804, [
        ("جزیره کیش", ["میرمهنا", "صفین", "نخیل"]),
    ]),
    ("قشم", "qeshm", "هرمزگان", 26.9492, 55.9860, [
        ("جزیره قشم", ["درگهان", "قشم شهر", "رمچاه"]),
    ]),
    ("کاشان", "kashan", "اصفهان", 33.9831, 51.4364, [
        ("منطقه مرکزی", ["بازار", "فین", "طاهرآباد"]),
        ("منطقه شمال", ["راوه", "برزک", "شهرک امام"]),
    ]),
    ("نیشابور", "neyshabur", "خراسان رضوی", 36.2133, 58.7957, [
        ("منطقه مرکزی", ["مرکز شهر", "باغ ملی", "عطار"]),
        ("منطقه شرق", ["شهرک نور", "فیروزه", "چکنه"]),
    ]),
    ("چالوس", "chalus", "مازندران", 36.6544, 51.4215, [
        ("منطقه مرکزی", ["چالوس نو", "ساحل", "هچیرود"]),
        ("منطقه غرب", ["نمک‌آبرود", "مرزن‌آباد", "کلاردشت"]),
    ]),
    ("بابلسر", "babolsar", "مازندران", 36.7025, 52.6628, [
        ("منطقه مرکزی", ["بازار", "ساحل", "دانشگاه"]),
        ("منطقه شرق", ["بهنمیر", "کله‌بست", "دریاسر"]),
    ]),
    ("رامسر", "ramsar", "مازندران", 36.9036, 50.6584, [
        ("منطقه مرکزی", ["ساحل", "بازار", "کتی‌سر"]),
        ("منطقه کوهستان", ["جواهرده", "دالخانی", "سخت‌سر"]),
    ]),
    ("ورامین", "varamin", "تهران", 35.3241, 51.6458, [
        ("منطقه مرکزی", ["مرکز شهر", "شهرک شهید بهشتی", "یوسف‌رضا"]),
        ("منطقه جنوب", ["قرچک", "جوادآباد", "پیشوا"]),
    ]),
]

DISTRICT_OFFSETS = [(0.0, 0.0), (0.035, 0.035), (-0.032, -0.028), (0.03, -0.035)]
HOOD_OFFSETS = [(0.0, 0.0), (0.009, 0.009), (-0.009, 0.007), (0.007, -0.009)]


class Command(BaseCommand):
    help = "Create demo users, Iran-wide locations, agencies, listings, leads and reports."

    def add_arguments(self, parser):
        parser.add_argument("--reset", action="store_true", help="Flush the database and media first.")
        parser.add_argument(
            "--branches",
            action="store_true",
            help="Add official Iran Malek branches and their listings to an existing database without resetting it.",
        )
        parser.add_argument(
            "--iran",
            action="store_true",
            help="Add all Iran cities, sample non-Tehran agencies, branches and listings without resetting.",
        )
        parser.add_argument(
            "--investments",
            action="store_true",
            help="Flag curated investment listings on an existing database without resetting it.",
        )
        parser.add_argument(
            "--amenities",
            action="store_true",
            help="Add schools, metro stations, hospitals and other amenities around every neighborhood for the AI assistant.",
        )

    def handle(self, *args, **options):
        if Listing.objects.exists() or User.objects.exists():
            if options["iran"]:
                with transaction.atomic():
                    self._seed_iran_incremental()
                self.stdout.write(self.style.SUCCESS("Iran-wide locations and sample data seeded successfully."))
                return
            if options["branches"]:
                with transaction.atomic():
                    self._seed_branches_incremental()
                self.stdout.write(self.style.SUCCESS("Official branches seeded successfully."))
                self.stdout.write("Branch manager login (OTP): 09120001111")
                return
            if options["investments"]:
                with transaction.atomic():
                    self._seed_investments_incremental()
                self.stdout.write(self.style.SUCCESS("Investment listings flagged successfully."))
                return
            if options["amenities"]:
                with transaction.atomic():
                    created = self._seed_amenities()
                self.stdout.write(
                    self.style.SUCCESS(f"Neighborhood amenities seeded successfully ({created} new).")
                )
                return
            if not options["reset"]:
                self.stdout.write(
                    self.style.WARNING(
                        "Database already has data. Use --reset to reseed, --iran to add Iran-wide demo data, --branches to add official branches, --investments to flag investment listings, or --amenities to add neighborhood amenities for the AI assistant."
                    )
                )
                return
            call_command("flush", interactive=False, verbosity=0)
            self._clean_media()
        with transaction.atomic():
            self._seed()
        call_command("seed_blog")
        self.stdout.write(self.style.SUCCESS("Demo data seeded successfully."))
        self.stdout.write("Admin login (OTP): 09120000000 | Django admin password: admin12345")
        self.stdout.write("Owner demo: 09121111111 | Agency demo: 09121234567 | Buyer demo: 09122222222")
        self.stdout.write("Branch manager: 09120001111")

    def _clean_media(self):
        import shutil

        for folder in ("listings", "agencies", "blog"):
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

        # Other Iranian cities (all province capitals + major cities).
        self._ensure_iran_locations()
        self._load_location_maps()
        self._seed_amenities()

        # Users
        admin = User.objects.create_superuser(
            phone="09120000000", password="admin12345", full_name="مدیر ایران ملک"
        )
        owner = User.objects.create_user(phone="09121111111", full_name="علی رضایی", national_id="0012345678")
        buyer = User.objects.create_user(phone="09122222222", full_name="مریم احمدی", national_id="0087654321")
        buyer2 = User.objects.create_user(phone="09123330000", full_name="حسین مرادی")
        buyer3 = User.objects.create_user(phone="09124440000", full_name="فاطمه نوری")

        self.agencies, self.agency_users = self._create_agencies(now, create=True)
        self.branches = self._create_branches(now)

        specs = [
            *self._listing_specs(),
            *self._branch_listing_specs(),
            *self._iran_listing_specs(),
        ]
        for idx, raw in enumerate(specs, start=1):
            self._create_listing(idx, raw, today, now)

        self._create_interactions(admin, owner, buyer, buyer2, buyer3, today)

        # Keep IDs referenced for debugging / shell convenience.
        self.admin_user = admin

    @staticmethod
    def _slugify(value: str) -> str:
        from django.utils.text import slugify

        return slugify(value, allow_unicode=True)

    # --------------------------------------------------------------- locations
    def _ensure_iran_locations(self):
        """Create every non-Tehran Iranian city with districts and neighborhoods (idempotent)."""
        for name, slug, province, lat, lng, districts in IRAN_CITIES:
            city, _ = City.objects.get_or_create(
                slug=slug,
                defaults={
                    "name": name,
                    "province": province,
                    "latitude": Decimal(str(lat)),
                    "longitude": Decimal(str(lng)),
                },
            )
            for d_idx, (district_name, hoods) in enumerate(districts, start=1):
                d_off_lat, d_off_lng = DISTRICT_OFFSETS[(d_idx - 1) % len(DISTRICT_OFFSETS)]
                d_lat = round(lat + d_off_lat, 6)
                d_lng = round(lng + d_off_lng, 6)
                d_slug = f"{slug}-{d_idx}"
                district, _ = District.objects.get_or_create(
                    city=city,
                    number=d_idx,
                    defaults={
                        "name": district_name,
                        "slug": d_slug,
                        "latitude": Decimal(str(d_lat)),
                        "longitude": Decimal(str(d_lng)),
                    },
                )
                for h_idx, hood_name in enumerate(hoods):
                    h_off_lat, h_off_lng = HOOD_OFFSETS[h_idx % len(HOOD_OFFSETS)]
                    h_lat = round(d_lat + h_off_lat, 6)
                    h_lng = round(d_lng + h_off_lng, 6)
                    hood_slug = f"{slug}-{d_idx}-{self._slugify(hood_name)}"[:118].strip("-")
                    Neighborhood.objects.get_or_create(
                        district=district,
                        name=hood_name,
                        defaults={
                            "slug": hood_slug,
                            "latitude": Decimal(str(h_lat)),
                            "longitude": Decimal(str(h_lng)),
                        },
                    )

    def _load_location_maps(self):
        self.cities_by_slug = {city.slug: city for city in City.objects.all()}
        self.city_districts: dict[str, dict[int, District]] = {}
        self.city_neighborhoods: dict[tuple[str, int, str], Neighborhood] = {}
        for district in District.objects.select_related("city"):
            self.city_districts.setdefault(district.city.slug, {})[district.number] = district
        for hood in Neighborhood.objects.select_related("district", "district__city"):
            key = (hood.district.city.slug, hood.district.number, hood.name)
            self.city_neighborhoods[key] = hood

    def _resolve_location(self, spec):
        city_slug = spec.get("city", "tehran")
        number = spec["district"]
        city = self.cities_by_slug[city_slug]
        district = self.city_districts[city_slug][number]
        neighborhood = self.city_neighborhoods[(city_slug, number, spec["hood"])]
        return city, district, neighborhood

    def _create_agencies(self, now, *, create=False):
        agencies: dict[int, Agency] = {}
        users: dict[int, User] = {}
        for idx, spec in enumerate(self._agency_specs(), start=1):
            user, user_created = User.objects.get_or_create(
                phone=spec["phone"], defaults={"full_name": spec["owner"]}
            )
            if user_created and not create:
                # Existing DB may already have this phone for another purpose; still safe to reuse.
                pass
            city = self.cities_by_slug[spec.get("city", "tehran")]
            agency = Agency.objects.filter(name=spec["name"], city=city).first()
            if agency is None:
                agency = Agency.objects.create(
                    owner=user,
                    name=spec["name"],
                    license_number=spec["license_no"],
                    city=city,
                    phone=spec["tel"],
                    address=spec["address"],
                    bio=spec["bio"],
                    status=spec["status"],
                    verified_at=now - td(days=max(1, 45 - idx * 5))
                    if spec["status"] == Agency.Status.VERIFIED
                    else None,
                )
            AgencyMember.objects.get_or_create(
                agency=agency, user=user, defaults={"role": AgencyMember.Role.OWNER}
            )
            agencies[idx] = agency
            users[idx] = user
        return agencies, users

    def _agency_specs(self):
        V = Agency.Status.VERIFIED
        P = Agency.Status.PENDING
        return [
            dict(name="املاک آرین", phone="09121234567", owner="آرین محمدی", license_no="TH-88412",
                 tel="02188776655", city="tehran", address="سعادت‌آباد، بلوار دریا، پلاک ۱۲", status=V,
                 bio="مشاور املاک تخصصی در غرب تهران با بیش از ۱۲ سال تجربه در خرید، فروش و اجاره املاک مسکونی و تجاری."),
            dict(name="مشاور املاک کاخ", phone="09127654321", owner="سارا کاظمی", license_no="TH-77120",
                 tel="02122778899", city="tehran", address="تجریش، خیابان ولیعصر، نبش کوچه شهیدی", status=V,
                 bio="تمرکز بر املاک لوکس شمال تهران؛ از آپارتمان‌های نوساز تا ویلاهای خاص با بازدید کارشناسی."),
            dict(name="املاک شهر آفتاب", phone="09123334455", owner="رضا افشار", license_no="TH-65231",
                 tel="02177889900", city="tehran", address="نارمک، میدان هفت حوض، پلاک ۳", status=V,
                 bio="کنار شما در شرق و مرکز تهران؛ ثبت سریع آگهی، مشاوره صادقانه و همراهی تا تحویل کلید."),
            dict(name="املاک پایتخت", phone="09125556677", owner="نگار رستمی", license_no="TH-90345",
                 tel="02166554433", city="tehran", address="ونک، خیابان ملاصدرا، پلاک ۲۱", status=P,
                 bio="مشاور املاک در محدوده ونک و جردن؛ در حال تکمیل مدارک پروانه کسب برای تأیید در ایران ملک."),
            dict(name="املاک توس مشهد", phone="09151110001", owner="مهدی رضایی", license_no="KH-11001",
                 tel="05138400001", city="mashhad", address="مشهد، بلوار وکیل‌آباد، نبش دانشجو ۱۰", status=V,
                 bio="مشاور املاک فعال در مشهد؛ خرید، فروش، رهن و اجاره آپارتمان و ویلا در محدوده وکیل‌آباد و احمدآباد."),
            dict(name="املاک نقش جهان اصفهان", phone="09131110002", owner="فرشته کریمی", license_no="ES-22002",
                 tel="03136600002", city="isfahan", address="اصفهان، خیابان چهارباغ بالا، پلاک ۴۴", status=V,
                 bio="همراه شما برای خرید و اجاره خانه و آپارتمان در اصفهان؛ از بافت تاریخی جلفا تا شهرک‌های نوساز."),
            dict(name="املاک تخت جمشید شیراز", phone="09171110003", owner="امیر حسینی", license_no="FA-33003",
                 tel="07136200003", city="shiraz", address="شیراز، بلوار معالی‌آباد، نبش فرهنگ‌شهر", status=V,
                 bio="مشاور املاک در شیراز با تمرکز بر آپارتمان‌های مسکونی، ویلا و واحدهای تجاری معالی‌آباد و قصردشت."),
            dict(name="املاک ارگ تبریز", phone="09141110004", owner="لیلا احمدی", license_no="AS-44004",
                 tel="04133300004", city="tabriz", address="تبریز، باغمیشه، خیابان جدی، پلاک ۱۸", status=V,
                 bio="مشاور املاک در تبریز؛ خرید، فروش، رهن و اجاره آپارتمان‌های نوساز باغمیشه و ولیعصر."),
            dict(name="املاک البرز کرج", phone="09101110005", owner="سعید نوری", license_no="AL-55005",
                 tel="02632700005", city="karaj", address="کرج، عظیمیه، بلوار شریعتی، پلاک ۲۲", status=V,
                 bio="مشاور املاک در کرج؛ همراهی مطمئن برای خرید، فروش و اجاره خانه در عظیمیه، گوهردشت و مهرشهر."),
        ]

    # ------------------------------------------------------- official branches
    def _branch_specs(self):
        return [
            dict(
                slug="central-office",
                city="tehran",
                name="دفتر مرکزی ایران ملک",
                license_number="HM-HQ-001",
                phone="02191000000",
                address="تهران، خیابان ولیعصر، بالاتر از پارک ساعی، برج نگین، طبقه ۲",
                bio=(
                    "دفتر مرکزی ایران ملک؛ مرجع مستقیم خرید، فروش، رهن و اجاره خانه، زمین و ملک تجاری در تهران. "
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
                city="tehran",
                name="شعبه سعادت‌آباد ایران ملک",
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
                city="tehran",
                name="شعبه تهرانپارس ایران ملک",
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
                city="tehran",
                name="شعبه یوسف‌آباد ایران ملک",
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
            dict(
                slug="mashhad-branch",
                city="mashhad",
                name="شعبه مشهد ایران ملک",
                license_number="HM-BR-005",
                phone="05191000005",
                address="مشهد، بلوار امامت، نبش کوچه ۱۲، طبقه همکف",
                bio=(
                    "شعبه رسمی ایران ملک در مشهد؛ خرید، فروش، رهن کامل و اجاره آپارتمان، خانه و زمین در "
                    "محدوده وکیل‌آباد، احمدآباد و حرم مطهر با بازدید حضوری و کارشناسی سند."
                ),
                working_hours="شنبه تا پنجشنبه ۹ تا ۲۰",
                services=[
                    "خرید و فروش آپارتمان و زمین",
                    "رهن و اجاره",
                    "رهن کامل",
                    "کارشناسی و ارزیابی ملک",
                ],
                latitude=36.2970,
                longitude=59.6060,
            ),
            dict(
                slug="isfahan-branch",
                city="isfahan",
                name="شعبه اصفهان ایران ملک",
                license_number="HM-BR-006",
                phone="03191000006",
                address="اصفهان، خیابان چهارباغ بالا، پلاک ۸۸",
                bio=(
                    "شعبه رسمی ایران ملک در اصفهان؛ همراه مطمئن برای خرید و فروش خانه، آپارتمان و زمین و "
                    "رهن و اجاره واحدهای مسکونی و تجاری در محدوده چهارباغ، جلفا و مرداویج."
                ),
                working_hours="شنبه تا پنجشنبه ۹ تا ۱۹",
                services=[
                    "خرید و فروش خانه و زمین",
                    "رهن و اجاره",
                    "رهن کامل",
                    "سرمایه‌گذاری در ملک",
                ],
                latitude=32.6360,
                longitude=51.6600,
            ),
            dict(
                slug="shiraz-branch",
                city="shiraz",
                name="شعبه شیراز ایران ملک",
                license_number="HM-BR-007",
                phone="07191000007",
                address="شیراز، بلوار زند، نبش کوچه ۵، پلاک ۲۱",
                bio=(
                    "شعبه رسمی ایران ملک در شیراز؛ خرید، فروش، رهن و اجاره آپارتمان و ویلا در محدوده "
                    "معالی‌آباد، قصردشت و فرهنگ‌شهر با مشاوره مستقیم و بازدید حضوری."
                ),
                working_hours="شنبه تا پنجشنبه ۹ تا ۲۰",
                services=[
                    "خرید و فروش آپارتمان و ویلا",
                    "رهن و اجاره",
                    "رهن کامل",
                    "بازدید و مشاوره حضوری",
                ],
                latitude=29.6100,
                longitude=52.5400,
            ),
            dict(
                slug="tabriz-branch",
                city="tabriz",
                name="شعبه تبریز ایران ملک",
                license_number="HM-BR-008",
                phone="04191000008",
                address="تبریز، خیابان ولیعصر، نبش فلکه بزرگ، پلاک ۹",
                bio=(
                    "شعبه رسمی ایران ملک در تبریز؛ خرید و فروش خانه، آپارتمان و زمین و رهن و اجاره "
                    "واحدهای مسکونی و اداری در باغمیشه، ولیعصر و ائل‌گلی."
                ),
                working_hours="شنبه تا پنجشنبه ۹ تا ۱۹",
                services=[
                    "خرید و فروش خانه و زمین",
                    "رهن و اجاره",
                    "رهن کامل",
                    "کارشناسی و ارزیابی ملک",
                ],
                latitude=38.0700,
                longitude=46.3000,
            ),
        ]

    def _branch_owner(self):
        user, created = User.objects.get_or_create(
            phone="09120001111", defaults={"full_name": "ایران ملک"}
        )
        if not created and not user.full_name:
            user.full_name = "ایران ملک"
            user.save(update_fields=["full_name"])
        return user

    def _create_branches(self, now):
        owner = self._branch_owner()
        branches: dict[str, Agency] = {}
        for position, spec in enumerate(self._branch_specs(), start=1):
            city = self.cities_by_slug.get(spec.get("city", "tehran")) or self.cities_by_slug["tehran"]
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
        if City.objects.filter(slug="tehran").first() is None:
            raise RuntimeError("شهر تهران در دیتابیس پیدا نشد. ابتدا seed_demo --reset را اجرا کنید.")
        self._ensure_iran_locations()
        self._load_location_maps()
        self._seed_amenities()
        self.branches = self._create_branches(now)
        for idx, spec in enumerate(self._branch_listing_specs(), start=1):
            if Listing.objects.filter(title=spec["title"]).exists():
                continue
            self._create_listing(idx, spec, today, now)

    def _seed_iran_incremental(self):
        """Add all Iran cities and non-Tehran demo content without touching existing data."""
        self.photo_cache = {}
        self.rng = random.Random(1404)
        now = timezone.now()
        today = timezone.localdate()
        self._ensure_iran_locations()
        self._load_location_maps()
        self._seed_amenities()
        self.agencies, self.agency_users = self._create_agencies(now)
        self.branches = self._create_branches(now)
        existing_titles = set(Listing.objects.values_list("title", flat=True))
        for idx, spec in enumerate(self._iran_listing_specs(), start=1):
            if spec["title"] in existing_titles:
                continue
            self._create_listing(idx, spec, today, now)
            existing_titles.add(spec["title"])

    def _seed_amenities(self):
        """Create deterministic schools, metro stations and other amenities per neighborhood."""
        prefixes = {
            "school": "مدرسه",
            "university": "دانشگاه",
            "hospital": "بیمارستان",
            "metro": "ایستگاه مترو",
            "park": "بوستان",
            "supermarket": "سوپرمارکت",
            "pharmacy": "داروخانه",
            "mosque": "مسجد",
            "gym": "باشگاه ورزشی",
            "bank": "بانک",
            "mall": "مرکز خرید",
        }
        before = Amenity.objects.count()
        existing = set(
            Amenity.objects.values_list("city_id", "neighborhood_id", "kind", "name")
        )
        batch = []
        hoods = Neighborhood.objects.select_related("district", "district__city").order_by("id")
        for hood in hoods:
            city = hood.district.city
            base_lat = hood.latitude or hood.district.latitude or city.latitude
            base_lng = hood.longitude or hood.district.longitude or city.longitude
            if base_lat is None or base_lng is None:
                continue
            for kind, prefix in prefixes.items():
                name = f"{prefix} {hood.name}"
                key = (city.id, hood.id, kind, name)
                if key in existing:
                    continue
                # Deterministic per hood/kind so repeated seed runs are stable.
                rng = random.Random(f"amenity:{hood.slug}:{kind}:v1")
                lat = round(float(base_lat) + rng.uniform(-0.0075, 0.0075), 6)
                lng = round(float(base_lng) + rng.uniform(-0.0095, 0.0095), 6)
                batch.append(
                    Amenity(
                        city=city,
                        neighborhood=hood,
                        kind=kind,
                        name=name,
                        latitude=Decimal(str(lat)),
                        longitude=Decimal(str(lng)),
                    )
                )
        if batch:
            Amenity.objects.bulk_create(batch, batch_size=500, ignore_conflicts=True)
        return Amenity.objects.count() - before

    def _seed_investments_incremental(self):
        """Flag existing active listings that are marked as investment opportunities in the specs."""
        specs = [
            *self._listing_specs(),
            *self._branch_listing_specs(),
            *self._iran_listing_specs(),
        ]
        updated = 0
        for spec in specs:
            if not spec.get("investment"):
                continue
            listing = Listing.objects.filter(title=spec["title"]).first()
            if not listing:
                continue
            fields = self._investment_fields(spec, listing.status)
            for key, value in fields.items():
                setattr(listing, key, value)
            listing.save(update_fields=[*fields.keys(), "updated_at"])
            updated += 1
        self.stdout.write(self.style.SUCCESS(f"{updated} listing(s) marked as investment opportunities."))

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
                investment=True, growth=True,
                investment_note="خانه دوبلکس با زمین ۴۲۰ متری در الهیه؛ محدودیت عرضه و پتانسیل رشد ارزش در بلندمدت.",
                extra="معامله مستقیم با ایران ملک؛ بازدید حضوری و کارشناسی سند در دفتر مرکزی انجام می‌شود.",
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
                investment=True, growth=True,
                investment_note="واحد کلید نخورده در جردن با امکانات کامل؛ مناسب سرمایه‌گذاری میان‌مدت و اجاره لوکس.",
                extra="کلید نخورده و آماده تحویل؛ دفتر مرکزی ایران ملک مسئول هماهنگی بازدید و قرارداد است.",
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
                extra="بازسازی‌شده و آماده سکونت؛ قرارداد مستقیم با دفتر مرکزی ایران ملک منعقد می‌شود.",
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
                investment=True, price_good=True, growth=True,
                investment_note="زمین ۱۲۰۰ متری با کاربری ویلایی در شهرک گلستان؛ قیمت هر متر مناسب و پتانسیل رشد منطقه.",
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
                extra="تحویل فوری با سند تک‌برگ؛ بازدید و مذاکره مستقیم در شعبه سعادت‌آباد ایران ملک.",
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
                investment=True, price_good=True, growth=True,
                investment_note="زمین با مجوز ساخت ویلایی در حکیمیه؛ قیمت ورودی مناسب و رشد ساخت‌وساز در شرق تهران.",
                extra="فرصت مناسب برای ساخت یا سرمایه‌گذاری در شرق تهران؛ مدارک در شعبه تهرانپارس ایران ملک.",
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
                investment=True, price_good=True,
                investment_note="آپارتمان بازسازی‌شده با قیمت مناسب در یوسف‌آباد؛ مناسب خرید برای اجاره یا فروش مجدد.",
                extra="بازسازی کامل در سال گذشته؛ فروش مستقیم توسط شعبه یوسف‌آباد ایران ملک.",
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
                 investment=True, growth=True,
                 investment_note="نوساز در محله پرمتقاضی سعادت‌آباد با دسترسی عالی؛ مناسب نگهداری میان‌مدت و رشد سرمایه.",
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
                 investment=True, price_good=True, growth=True,
                 investment_note="بازسازی‌شده نزدیک مترو با قیمت هر متر پایین‌تر از میانگین یوسف‌آباد؛ پتانسیل اجاره و رشد قیمت.",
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
                 investment=True, growth=True,
                 investment_note="موقعیت اداری-تجاری ونک با تقاضای بالای اجاره؛ پتانسیل رشد قیمت در میان‌مدت.",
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
                 investment=True, price_good=True,
                 investment_note="نوساز با قیمت کل مناسب در تهرانپارس؛ گزینه کم‌ریسک برای خرید و اجاره.",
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
                 investment=True, price_good=True,
                 investment_note="قیمت ورودی پایین در نازی‌آباد نزدیک مترو؛ مناسب سرمایه‌گذاری کوچک و اجاره‌دهی.",
                 extra="قیمت مناسب برای شروع زندگی؛ نزدیک به مترو و مدارس منطقه."),
            dict(title="آپارتمان ۹۰ متری بازسازی‌شده در چهارصد دستگاه", deal=SALE, ptype="apartment", district=14, hood="چهارصد دستگاه",
                 area=90, bedrooms=2, floor=2, total=4, year=1380, sale=5_220_000_000, agency=3, photos=[9, 17],
                 flags=(True, False, True, False), verify="license", views=212, days_ago=13, renovation="renovated",
                 amenities=["درب ضد سرقت", "کمد دیواری"],
                 investment=True, price_good=True,
                 investment_note="بازسازی‌شده با سند تک‌برگ و قیمت جذاب در چهارصد دستگاه؛ نقدشوندگی مناسب.",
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
                 investment=True, growth=True,
                 investment_note="ویلای نوساز با روف‌گاردن در محدوده در حال توسعه غرب تهران؛ پتانسیل رشد قیمت.",
                 extra="روف‌گاردن زیبا با آلاچیق و فضای باربیکیو؛ دسترسی سریع به بزرگراه همت."),
            # --- Land / commercial / office for sale
            dict(title="زمین ۶۰۰ متری با مجوز ساخت در دهکده المپیک", deal=SALE, ptype="land", district=22, hood="دهکده المپیک",
                 area=600, land_area=600, sale=27_000_000_000, agency=1, photos=[15],
                 flags=(False, False, False, False), verify="license", views=276, days_ago=12, document="single_page",
                 amenities=["سند تک‌برگ", "مجوز ساخت", "بر اصلی"],
                 investment=True, price_good=True, growth=True,
                 investment_note="زمین با مجوز ساخت و قیمت هر متر مناسب در دهکده المپیک؛ مناسب ساخت و فروش یا نگهداری.",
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
                 investment=True, growth=True,
                 investment_note="دفتر اداری در قلب جردن با تقاضای پایدار اجاره؛ گزینه مناسب سرمایه‌گذاری درآمدزا.",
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

    def _iran_listing_specs(self):
        """Sample active listings across major Iranian cities (non-Tehran)."""
        A = Listing.Status.ACTIVE
        SALE = Listing.DealType.SALE
        RENT = Listing.DealType.RENT
        FULL = Listing.DealType.FULL_MORTGAGE
        return [
            # --- مشهد
            dict(
                title="آپارتمان ۱۴۰ متری سه‌خوابه در وکیل‌آباد مشهد",
                deal=SALE, ptype="apartment", city="mashhad", district=2, hood="وکیل‌آباد",
                area=140, bedrooms=3, floor=5, total=9, year=1400, sale=9_800_000_000,
                agency=5, photos=[3, 5, 9], flags=(True, True, True, False), verify="license",
                featured=True, status=A, views=310, days_ago=2,
                amenities=["لابی", "پارکینگ", "آسانسور", "کمد دیواری"],
                investment=True, growth=True,
                investment_note="آپارتمان در بلوار وکیل‌آباد مشهد با تقاضای بالای خرید و اجاره؛ پتانسیل رشد قیمت.",
                extra="دسترسی عالی به بلوار وکیل‌آباد و مراکز خرید؛ سند تک‌برگ و آماده انتقال.",
            ),
            dict(
                title="رهن کامل آپارتمان ۱۱۰ متری در احمدآباد مشهد",
                deal=FULL, ptype="apartment", city="mashhad", district=2, hood="احمدآباد",
                area=110, bedrooms=2, floor=2, total=5, year=1397, deposit=1_800_000_000,
                branch="mashhad-branch", photos=[1, 4], flags=(True, True, True, False),
                verify="document", status=A, views=198, days_ago=4,
                amenities=["کمد دیواری", "پکیج", "درب ضد سرقت"],
                extra="رهن کامل بدون اجاره ماهانه؛ واحد تمیز نزدیک حرم مطهر و خیابان احمدآباد.",
            ),
            dict(
                title="اجاره آپارتمان ۹۵ متری در ملک‌آباد مشهد",
                deal=RENT, ptype="apartment", city="mashhad", district=2, hood="ملک‌آباد",
                area=95, bedrooms=2, floor=3, total=6, year=1399, deposit=800_000_000,
                monthly=25_000_000, agency=5, photos=[6, 2], flags=(True, True, False, False),
                verify="license", status=A, views=176, days_ago=6,
                amenities=["پارکینگ", "آسانسور", "پکیج"],
                extra="مناسب خانواده‌های جوان؛ دسترسی سریع به بزرگراه و مراکز آموزشی.",
            ),
            # --- اصفهان
            dict(
                title="خانه ۲۲۰ متری با حیاط در جلفا اصفهان",
                deal=SALE, ptype="house", city="isfahan", district=1, hood="جلفا",
                area=220, land_area=300, bedrooms=4, year=1393, sale=18_500_000_000,
                branch="isfahan-branch", photos=[1, 10, 18], flags=(True, True, True, True),
                verify="document", featured=True, status=A, views=342, days_ago=1,
                amenities=["حیاط اختصاصی", "پارکینگ", "آلاچیق", "تأسیسات مستقل"],
                investment=True, growth=True,
                investment_note="خانه با حیاط در بافت اصیل جلفای اصفهان؛ محدودیت عرضه و پتانسیل رشد در بلندمدت.",
                extra="خانه‌ای آرام در بافت تاریخی جلفا با حیاط سبز و دسترسی پیاده به مراکز شهر.",
            ),
            dict(
                title="آپارتمان ۱۳۵ متری نوساز در مرداویج اصفهان",
                deal=SALE, ptype="apartment", city="isfahan", district=2, hood="مرداویج",
                area=135, bedrooms=3, floor=4, total=8, year=1402, sale=11_200_000_000,
                agency=6, photos=[3, 20, 17], flags=(True, True, True, True), verify="license",
                status=A, views=264, days_ago=3,
                amenities=["لابی", "آسانسور", "پارکینگ", "سالن ورزش"],
                investment=True, price_good=True,
                investment_note="برج نوساز مرداویج با قیمت مناسب نسبت به میانگین شهر؛ مناسب سرمایه‌گذاری و اجاره.",
                extra="برج نوساز با ویو باز و امکانات رفاهی کامل در یکی از بهترین محله‌های اصفهان.",
            ),
            dict(
                title="رهن کامل آپارتمان ۱۰۰ متری در چهارباغ اصفهان",
                deal=FULL, ptype="apartment", city="isfahan", district=1, hood="چهارباغ",
                area=100, bedrooms=2, floor=3, total=6, year=1398, deposit=2_000_000_000,
                branch="isfahan-branch", photos=[4, 6], flags=(True, True, True, False),
                verify="document", status=A, views=221, days_ago=5,
                amenities=["کمد دیواری", "پکیج", "دوربین مداربسته"],
                extra="واحد دوخوابه در نزدیکی چهارباغ بالا؛ مناسب سکونت دائم با دسترسی عالی.",
            ),
            # --- شیراز
            dict(
                title="آپارتمان ۱۲۵ متری در معالی‌آباد شیراز",
                deal=SALE, ptype="apartment", city="shiraz", district=1, hood="معالی‌آباد",
                area=125, bedrooms=3, floor=6, total=10, year=1401, sale=10_500_000_000,
                agency=7, photos=[5, 3, 19], flags=(True, True, True, True), verify="license",
                status=A, views=287, days_ago=2,
                amenities=["لابی", "آسانسور", "پارکینگ", "استخر"],
                investment=True, growth=True,
                investment_note="آپارتمان در بلوار رو به رشد معالی‌آباد شیراز؛ تقاضای بالای سکونت و پتانسیل رشد قیمت.",
                extra="آپارتمان سه‌خوابه با نورگیری عالی در بلوار معالی‌آباد؛ نزدیک مراکز خرید و درمانی.",
            ),
            dict(
                title="خانه ۱۸۰ متری در قصردشت شیراز",
                deal=RENT, ptype="house", city="shiraz", district=1, hood="قصردشت",
                area=180, land_area=250, bedrooms=3, year=1395, deposit=1_500_000_000,
                monthly=45_000_000, branch="shiraz-branch", photos=[1, 4, 10],
                flags=(True, True, True, True), verify="document", status=A, views=203, days_ago=5,
                amenities=["حیاط اختصاصی", "پارکینگ", "آلاچیق"],
                extra="خانه دوبلکس با حیاط اختصاصی در محله قصردشت؛ مناسب خانواده‌های پرجمعیت.",
            ),
            dict(
                title="رهن کامل آپارتمان ۸۵ متری در فرهنگ‌شهر شیراز",
                deal=FULL, ptype="apartment", city="shiraz", district=2, hood="فرهنگ‌شهر",
                area=85, bedrooms=2, floor=4, total=7, year=1396, deposit=1_600_000_000,
                agency=7, photos=[2, 9], flags=(True, True, False, False), verify="license",
                status=A, views=165, days_ago=7,
                amenities=["کمد دیواری", "پکیج", "پارکینگ"],
                extra="واحد شیک و تمیز در فرهنگ‌شهر؛ بدون اجاره ماهانه و آماده تحویل فوری.",
            ),
            # --- تبریز
            dict(
                title="آپارتمان ۱۵۰ متری در باغمیشه تبریز",
                deal=SALE, ptype="apartment", city="tabriz", district=1, hood="باغمیشه",
                area=150, bedrooms=3, floor=8, total=12, year=1402, sale=12_000_000_000,
                branch="tabriz-branch", photos=[3, 20, 5], flags=(True, True, True, True),
                verify="document", status=A, views=298, days_ago=2,
                amenities=["لابی", "آسانسور", "پارکینگ", "تأسیسات مستقل"],
                investment=True, growth=True,
                investment_note="برج نوساز باغمیشه تبریز در محله پرتقاضا؛ پتانسیل رشد قیمت و اجاره‌دهی مطمئن.",
                extra="برج نوساز در باغمیشه با نمای شهر؛ دسترسی سریع به مراکز خرید و بزرگراه.",
            ),
            dict(
                title="اجاره آپارتمان ۱۰۰ متری در ولیعصر تبریز",
                deal=RENT, ptype="apartment", city="tabriz", district=1, hood="ولیعصر",
                area=100, bedrooms=2, floor=3, total=6, year=1398, deposit=900_000_000,
                monthly=28_000_000, agency=8, photos=[4, 3], flags=(True, True, True, False),
                verify="license", status=A, views=184, days_ago=6,
                amenities=["آسانسور", "پارکینگ", "کمد دیواری"],
                extra="واحد دوخوابه در خیابان ولیعصر؛ دسترسی آسان به مترو و بازار تبریز.",
            ),
            # --- کرج
            dict(
                title="آپارتمان ۱۱۰ متری در عظیمیه کرج",
                deal=SALE, ptype="apartment", city="karaj", district=1, hood="عظیمیه",
                area=110, bedrooms=2, floor=3, total=5, year=1399, sale=7_500_000_000,
                agency=9, photos=[5, 9], flags=(True, True, True, False), verify="license",
                status=A, views=241, days_ago=3,
                amenities=["آسانسور", "پارکینگ", "انباری"],
                investment=True, price_good=True, growth=True,
                investment_note="قیمت مناسب در عظیمیه کرج با روند رو به رشد منطقه؛ مناسب سرمایه‌گذاری میان‌مدت.",
                extra="موقعیت عالی در عظیمیه؛ فاصله کم تا میدان مادر و مراکز خرید.",
            ),
            dict(
                title="رهن کامل آپارتمان ۹۵ متری در گوهردشت کرج",
                deal=FULL, ptype="apartment", city="karaj", district=1, hood="گوهردشت",
                area=95, bedrooms=2, floor=2, total=6, year=1395, deposit=1_500_000_000,
                agency=9, photos=[6, 2], flags=(True, False, True, False), verify="license",
                status=A, views=157, days_ago=8,
                amenities=["پکیج", "کمد دیواری"],
                extra="رهن کامل واحد دوخوابه در گوهردشت؛ محیط آرام و دسترسی مناسب به اتوبان.",
            ),
            # --- رشت
            dict(
                title="خانه ۲۰۰ متری با حیاط در گلسار رشت",
                deal=SALE, ptype="house", city="rasht", district=1, hood="گلسار",
                area=200, land_area=350, bedrooms=3, year=1397, sale=8_200_000_000,
                owner=True, photos=[1, 10, 18], flags=(True, True, True, True), verify="phone",
                status=A, views=196, days_ago=4,
                amenities=["حیاط اختصاصی", "آلاچیق", "پارکینگ"],
                investment=True, growth=True,
                investment_note="خانه با حیاط در گلسار رشت؛ مقصد گردشگری و تقاضای اقامت فصلی، با پتانسیل رشد.",
                extra="ویلای دوبلکس با حیاط سبز در گلسار رشت؛ مناسب سکونت دائم یا اقامت تعطیلات.",
            ),
            dict(
                title="اجاره آپارتمان ۸۰ متری در منظریه رشت",
                deal=RENT, ptype="apartment", city="rasht", district=2, hood="منظریه",
                area=80, bedrooms=2, floor=2, total=5, year=1394, deposit=600_000_000,
                monthly=20_000_000, owner=True, photos=[4, 6], flags=(True, False, True, False),
                verify="phone", status=A, views=143, days_ago=9,
                amenities=["کمد دیواری", "پکیج"],
                extra="واحد تمیز نزدیک مراکز آموزشی و بازار؛ مناسب زوج‌های جوان.",
            ),
            # --- قم
            dict(
                title="آپارتمان ۱۲۰ متری در پردیسان قم",
                deal=SALE, ptype="apartment", city="qom", district=1, hood="پردیسان",
                area=120, bedrooms=3, floor=2, total=5, year=1398, sale=6_200_000_000,
                owner=True, photos=[3, 9, 4], flags=(True, True, True, False), verify="phone",
                status=A, views=158, days_ago=5,
                amenities=["آسانسور", "پارکینگ", "کمد دیواری"],
                investment=True, price_good=True,
                investment_note="قیمت ورودی مناسب در پردیسان قم؛ تقاضای اجاره پایدار به‌دلیل نزدیکی به حرم.",
                extra="آپارتمان سه‌خوابه در پردیسان با دسترسی مناسب به حرم و بزرگراه.",
            ),
            dict(
                title="رهن کامل آپارتمان ۹۰ متری در پردیسان قم",
                deal=FULL, ptype="apartment", city="qom", district=1, hood="پردیسان",
                area=90, bedrooms=2, floor=3, total=6, year=1396, deposit=1_200_000_000,
                owner=True, photos=[6, 2], flags=(True, True, True, False), verify="phone",
                status=A, views=128, days_ago=10,
                amenities=["آسانسور", "پارکینگ", "پکیج"],
                extra="واحد دوخوابه با رهن کامل؛ مناسب طلاب و خانواده‌های ساکن پردیسان.",
            ),
            # --- یزد
            dict(
                title="خانه سنتی ۱۹۰ متری در صفائیه یزد",
                deal=SALE, ptype="house", city="yazd", district=1, hood="صفائیه",
                area=190, land_area=260, bedrooms=3, year=1390, sale=7_000_000_000,
                owner=True, photos=[10, 1], flags=(True, False, True, True), verify="document",
                status=A, views=172, days_ago=6,
                amenities=["حیاط اختصاصی", "تأسیسات مستقل", "پارکینگ"],
                investment=True, price_good=True,
                investment_note="خانه سنتی با حیاط مرکزی در صفائیه یزد؛ قیمت مناسب و جذابیت گردشگری برای اجاره کوتاه‌مدت.",
                extra="خانه با معماری اصیل یزدی در صفائیه؛ حیاط مرکزی و دسترسی عالی به مرکز شهر.",
            ),
            dict(
                title="اجاره آپارتمان ۱۱۰ متری در آزادشهر یزد",
                deal=RENT, ptype="apartment", city="yazd", district=2, hood="آزادشهر",
                area=110, bedrooms=2, floor=2, total=4, year=1395, deposit=700_000_000,
                monthly=18_000_000, owner=True, photos=[4, 6], flags=(True, True, True, False),
                verify="phone", status=A, views=119, days_ago=11,
                amenities=["پارکینگ", "کمد دیواری", "پکیج"],
                extra="واحد دوخوابه در آزادشهر یزد؛ نزدیک پارک و مراکز خرید.",
            ),
            # --- کیش
            dict(
                title="آپارتمان ۹۵ متری رو به دریا در کیش",
                deal=SALE, ptype="apartment", city="kish", district=1, hood="میرمهنا",
                area=95, bedrooms=2, floor=7, total=14, year=1401, sale=14_500_000_000,
                owner=True, photos=[1, 5, 17], flags=(True, True, True, True), verify="document",
                featured=True, status=A, views=376, days_ago=2,
                amenities=["لابی", "استخر", "سالن ورزش", "پارکینگ", "تأسیسات مستقل"],
                investment=True, growth=True,
                investment_note="واحد رو به دریا در برج لوکس کیش؛ تقاضای گردشگری و محدودیت عرضه، پتانسیل رشد ارزش.",
                extra="واحد رو به دریا در برج لوکس کیش؛ مناسب سرمایه‌گذاری و اقامت تعطیلات.",
            ),
            dict(
                title="رهن کامل آپارتمان ۷۵ متری در صفین کیش",
                deal=FULL, ptype="apartment", city="kish", district=1, hood="صفین",
                area=75, bedrooms=1, floor=4, total=10, year=1399, deposit=3_000_000_000,
                owner=True, photos=[2, 6], flags=(True, True, True, True), verify="phone",
                status=A, views=164, days_ago=7,
                amenities=["آسانسور", "پارکینگ", "لابی"],
                extra="رهن کامل واحد یک‌خوابه نزدیک ساحل صفین؛ مناسب اقامت کوتاه یا بلندمدت.",
            ),
            # --- کاشان
            dict(
                title="خانه ۲۴۰ متری با حیاط در فین کاشان",
                deal=SALE, ptype="house", city="kashan", district=1, hood="فین",
                area=240, land_area=320, bedrooms=4, year=1394, sale=8_500_000_000,
                owner=True, photos=[1, 10, 18], flags=(True, False, True, True), verify="document",
                status=A, views=147, days_ago=8,
                amenities=["حیاط اختصاصی", "آلاچیق", "تأسیسات مستقل"],
                investment=True, price_good=True,
                investment_note="خانه جادار در نزدیکی باغ فین کاشان؛ قیمت مناسب با پتانسیل اقامتگاه گردشگری.",
                extra="خانه‌ای جادار در نزدیکی باغ فین کاشان؛ حیاط بزرگ و آرامش کامل.",
            ),
            # --- چالوس
            dict(
                title="ویلا ۲۵۰ متری جنگلی در چالوس",
                deal=SALE, ptype="house", city="chalus", district=1, hood="هچیرود",
                area=250, land_area=500, bedrooms=4, year=1398, sale=16_000_000_000,
                owner=True, photos=[1, 4, 10], flags=(True, True, True, True), verify="document",
                featured=True, status=A, views=322, days_ago=3,
                amenities=["حیاط اختصاصی", "آلاچیق", "پارکینگ", "تأسیسات مستقل"],
                investment=True, growth=True,
                investment_note="ویلای جنگلی چالوس با زمین ۵۰۰ متری؛ محدودیت ساخت در اراضی جنگلی و پتانسیل رشد.",
                extra="ویلای جنگلی با چشم‌انداز کوه و جنگل؛ فاصله کم تا ساحل و رودخانه.",
            ),
            # --- بندرعباس
            dict(
                title="آپارتمان ۱۳۰ متری در گلشهر بندرعباس",
                deal=SALE, ptype="apartment", city="bandar-abbas", district=1, hood="گلشهر",
                area=130, bedrooms=3, floor=3, total=7, year=1399, sale=5_900_000_000,
                owner=True, photos=[3, 5], flags=(True, True, True, False), verify="phone",
                status=A, views=133, days_ago=9,
                amenities=["آسانسور", "پارکینگ", "پکیج"],
                investment=True, price_good=True,
                investment_note="قیمت مناسب در گلشهر بندرعباس با رشد تجارت و بنادر؛ مناسب سرمایه‌گذاری میان‌مدت.",
                extra="واحد سه‌خوابه در گلشهر؛ دسترسی سریع به بندر و مراکز تجاری.",
            ),
        ]

    def _description_for(self, spec, neighborhood, district) -> str:
        if spec.get("status") == Listing.Status.DRAFT:
            return ""
        area = spec["area"]
        ptype = spec["ptype"]
        city_name = district.city.name if district.city.slug != "tehran" else ""
        location = f"{neighborhood.name}، {district.name}" + (f"، {city_name}" if city_name else "")
        if ptype == "land":
            lead = f"زمین {area} متری در {location} با موقعیت دسترسی مناسب."
        elif ptype == "commercial":
            lead = f"ملک تجاری {area} متری در {location} با موقعیت تجاری مناسب."
        elif ptype == "office":
            lead = f"فضای اداری {area} متری در {location} مناسب کسب‌وکارهای کوچک و متوسط."
        elif ptype == "house":
            lead = f"خانه {area} متری در {location} با حیاط و فضای اختصاصی."
        else:
            lead = f"آپارتمان {area} متری در {location} با دسترسی مناسب به مترو، مراکز خرید و خدمات شهری."
        extra = spec.get("extra", "")
        tail = "برای هماهنگی بازدید یا دریافت اطلاعات بیشتر، درخواست خود را از طریق همین صفحه ثبت کنید."
        return f"{lead} {extra} {tail}".strip()

    def _investment_fields(self, spec, status):
        active = status == Listing.Status.ACTIVE and bool(spec.get("investment"))
        return {
            "is_investment": active,
            "investment_price_good": active and bool(spec.get("price_good")),
            "investment_growth_potential": active and bool(spec.get("growth")),
            "investment_note": spec.get("investment_note", "") if active else "",
        }

    def _create_listing(self, idx, spec, today, now):
        city, district, neighborhood = self._resolve_location(spec)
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
            city=city,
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
            **self._investment_fields(spec, status),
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
