import uuid
from io import BytesIO

from django.core.files.base import ContentFile
from PIL import Image, ImageOps, UnidentifiedImageError

MAX_UPLOAD_BYTES = 8 * 1024 * 1024
ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}


def validate_image_upload(uploaded_file) -> None:
    """Validate size and real image format before doing any heavy work."""
    if uploaded_file is None:
        return
    if uploaded_file.size > MAX_UPLOAD_BYTES:
        raise ValueError("حجم تصویر نباید بیشتر از ۸ مگابایت باشد.")
    try:
        uploaded_file.seek(0)
        image = Image.open(uploaded_file)
        image.verify()
        if image.format not in ALLOWED_FORMATS:
            raise ValueError("فرمت تصویر باید JPG، PNG یا WEBP باشد.")
    except (UnidentifiedImageError, OSError, SyntaxError) as exc:
        raise ValueError("فایل ارسال‌شده یک تصویر معتبر نیست.") from exc
    finally:
        uploaded_file.seek(0)


def optimize_listing_image(uploaded_file) -> ContentFile:
    """Normalize orientation, strip EXIF, resize and encode as progressive JPEG."""
    validate_image_upload(uploaded_file)
    uploaded_file.seek(0)
    image = Image.open(uploaded_file)
    image = ImageOps.exif_transpose(image)

    if image.mode in {"RGBA", "LA", "P"}:
        background = Image.new("RGB", image.size, (255, 255, 255))
        rgba = image.convert("RGBA")
        background.paste(rgba, mask=rgba.split()[-1])
        image = background
    elif image.mode != "RGB":
        image = image.convert("RGB")

    image.thumbnail((1600, 1600), Image.Resampling.LANCZOS)
    buffer = BytesIO()
    image.save(buffer, format="JPEG", quality=82, optimize=True, progressive=True)
    filename = f"{uuid.uuid4().hex}.jpg"
    return ContentFile(buffer.getvalue(), name=filename)


def optimize_agency_image(uploaded_file, max_size=(800, 800)) -> ContentFile:
    validate_image_upload(uploaded_file)
    uploaded_file.seek(0)
    image = Image.open(uploaded_file)
    image = ImageOps.exif_transpose(image)
    if image.mode in {"RGBA", "LA", "P"}:
        background = Image.new("RGB", image.size, (255, 255, 255))
        rgba = image.convert("RGBA")
        background.paste(rgba, mask=rgba.split()[-1])
        image = background
    elif image.mode != "RGB":
        image = image.convert("RGB")
    image.thumbnail(max_size, Image.Resampling.LANCZOS)
    buffer = BytesIO()
    image.save(buffer, format="JPEG", quality=85, optimize=True)
    return ContentFile(buffer.getvalue(), name=f"{uuid.uuid4().hex}.jpg")
