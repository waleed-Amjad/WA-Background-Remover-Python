import argparse
import sys
from io import BytesIO
from pathlib import Path

import requests
from PIL import Image, ImageFilter, ImageOps, UnidentifiedImageError
from rembg import remove


def load_image(source: str) -> Image.Image:
    if source.startswith(("http://", "https://")):
        response = requests.get(source, timeout=30)
        response.raise_for_status()
        source = BytesIO(response.content)

    with Image.open(source) as image:
        return ImageOps.exif_transpose(image).convert("RGBA")


def main():
    parser = argparse.ArgumentParser(description="Remove, blur, or replace an image background.")
    parser.add_argument("input")
    parser.add_argument("output")
    parser.add_argument("--effect", choices=("remove", "blur", "replace"), default="remove")
    parser.add_argument("--radius", type=int, choices=range(1, 51), default=18)
    replacement = parser.add_mutually_exclusive_group()
    replacement.add_argument("--color")
    replacement.add_argument("--background")
    args = parser.parse_args()
    if args.effect == "replace" and not (args.color or args.background):
        parser.error("Replacement requires a color or an image.")

    try:
        original = load_image(args.input)
        background = load_image(args.background) if args.background else None
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError) as error:
        print(error, file=sys.stderr)
        return 2

    foreground = remove(original)
    if args.effect == "blur":
        blurred = original.filter(ImageFilter.GaussianBlur(args.radius))
        foreground = Image.alpha_composite(blurred, foreground)
    elif args.effect == "replace":
        if background is None:
            background = Image.new("RGBA", original.size, args.color)
        else:
            background = ImageOps.fit(background, original.size, Image.Resampling.LANCZOS)
        foreground = Image.alpha_composite(background, foreground)

    output = Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)
    foreground.save(output)
    return 0


if __name__ == "__main__":
    sys.exit(main())
