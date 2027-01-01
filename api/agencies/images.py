from io import BytesIO

from django.core.files.base import ContentFile
from PIL import Image, ImageOps

from listings.images import ALLOWED_FORMATS, MAX_UPLOAD_BYTES


def optimize_agency_image(uploaded_file, max_size=(800, 800)) -> ContentFile:
    if uploaded_file.size > MAX_UPLOAD_BYTES:
        raise ValueError("حجم تصویر نباید بیشتر از ۸ مگابایت باشد.")
    uploaded_file.seek(0)
    image = Image.open(uploaded_file)
    if image.format not in ALLOWED_FORMATS:
        raise ValueError("فرمت تصویر باید JPG، PNG یا WEBP باشد.")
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
    return ContentFile(buffer.getvalue(), name="upload.jpg")
