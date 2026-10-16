
from pathlib import Path

dataset_path = Path("data/raw/train")

for class_name in ["Closed_Eyes", "Open_Eyes"]:
    folder = dataset_path / class_name

    if not folder.exists():
        print(f"Không tìm thấy thư mục: {folder}")
        continue

    images = [
        p for p in folder.rglob("*")
        if p.suffix.lower() in [".jpg", ".jpeg", ".png", ".bmp"]
    ]

    print(f"{class_name}: {len(images)} ảnh")
