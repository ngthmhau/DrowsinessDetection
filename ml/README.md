# Machine Learning scripts

Training, evaluation, dataset inspection/splitting, and camera experiments live here. Run commands from the repository root so existing scripts resolve `data/` and `models/` consistently:

```powershell
python ml/train.py
python ml/evaluate.py
python ml/check_dataset.py
```

Install ML dependencies with `pip install -r ml/requirements.txt`; install the full project Python dependencies with `pip install -r requirements.txt`. Training is intentionally not run during migration.
