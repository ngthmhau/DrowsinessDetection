
from pathlib import Path
import random
import shutil

random.seed(42)

SOURCE = Path("data/raw/train")
DEST = Path("data/processed")

RATIOS = {
    "train": 0.70,
    "val": 0.15,
    "test": 0.15,
}

CLASSES = ["Open_Eyes", "Closed_Eyes"]
EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp"}

# Không ghi đè dữ liệu đã chia
if DEST.exists() and any(DEST.iterdir()):
    raise RuntimeError(
        f"{DEST} đã có dữ liệu. Hãy kiểm tra trước khi chạy lại."
    )

for class_name in CLASSES:
    source_folder = SOURCE / class_name

    if not source_folder.is_dir():
        raise FileNotFoundError(source_folder)

    images = [
        p for p in source_folder.rglob("*")
        if p.is_file() and p.suffix.lower() in EXTENSIONS
    ]

    random.shuffle(images)

    n = len(images)
    n_train = int(n * RATIOS["train"])
    n_val = int(n * RATIOS["val"])

    splits = {
        "train": images[:n_train],
        "val": images[n_train:n_train + n_val],
        "test": images[n_train + n_val:],
    }

    for split_name, files in splits.items():
        output_folder = DEST / split_name / class_name
        output_folder.mkdir(parents=True, exist_ok=True)

        for i, file in enumerate(files):
            # Tạo tên duy nhất để tránh trùng tên file
            output_name = f"{i:06d}_{file.name}"
            shutil.copy2(file, output_folder / output_name)

        print(f"{split_name}/{class_name}: {len(files)} ảnh")

print("Chia dataset hoàn tất!")
