from pathlib import Path
from PIL import Image, ImageOps

SOURCE_DIR = Path("raw_images")
OUTPUT_DIR = Path("frontend/public/images")
MAX_WIDTH = 1920
WEBP_QUALITY = 82

EXPECTED_NAMES = [
    "jasne_1",
    "ciemne_1",
    "jasne_2",
    "ciemne_2",
    "jasne_3",
    "ciemne_3",
]


def convert_all() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    for base_name in EXPECTED_NAMES:
        matches = [
            p for p in SOURCE_DIR.iterdir()
            if p.is_file() and p.stem.lower() == base_name and p.suffix.lower() in {".jpg", ".jpeg", ".png"}
        ]
        if not matches:
            print(f"[BRAK] Nie znaleziono pliku dla: {base_name}")
            continue

        src_path = matches[0]
        dst_path = OUTPUT_DIR / f"{base_name}.webp"

        with Image.open(src_path) as img:
            # Poprawia obrót zdjęcia zapisany w metadanych aparatu (EXIF)
            img = ImageOps.exif_transpose(img).convert("RGB")

            if img.width > MAX_WIDTH:
                ratio = MAX_WIDTH / img.width
                new_height = int(img.height * ratio)
                img = img.resize((MAX_WIDTH, new_height), Image.Resampling.LANCZOS)

            img.save(dst_path, format="WEBP", quality=WEBP_QUALITY, method=6)

        src_kb = src_path.stat().st_size / 1024
        dst_kb = dst_path.stat().st_size / 1024
        print(f"[OK] {src_path.name} ({src_kb:.0f} KB) -> {dst_path} ({dst_kb:.0f} KB)")


if __name__ == "__main__":
    convert_all()