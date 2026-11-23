
from pathlib import Path
from PIL import Image

IMAGE_DIRECTORY = Path("assets/images/onboarding")

IMAGE_FILES = [
    "bills.png",
    "gadgets.png",
    "groceries.png",
    "logistics.png",
]

for filename in IMAGE_FILES:
    image_path = IMAGE_DIRECTORY / filename

    if not image_path.exists():
        print(f"NOT FOUND: {image_path}")
        continue

    try:
        with Image.open(image_path) as original:
            print(f"\nProcessing: {filename}")
            print(f"Original format: {original.format}")
            print(f"Original mode: {original.mode}")
            print(f"Original dimensions: {original.size}")

            converted = original.convert("RGBA")

            converted.save(
                image_path,
                format="PNG",
                optimize=True
            )

            # Verify the converted image.
            with Image.open(image_path) as check:
                check.verify()

            print(f"SUCCESS: {filename} converted and verified.")

    except Exception as error:
        print(f"FAILED: {filename}: {error}")

print("\nImage conversion completed.")
