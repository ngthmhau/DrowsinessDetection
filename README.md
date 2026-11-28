# SleepAlert

SleepAlert is a cross-platform drowsiness monitoring project. The frontend is one React Native + Expo app for Android, iOS, and Web; the backend is FastAPI with a reusable YOLOv8 inference service. MongoDB is not configured yet.

## Repository layout

```text
backend/                 FastAPI entrypoint, API routes, schemas, config, inference service
frontend/                Expo app and feature-first React Native Web source
frontend-vite-legacy/     Preserved Vite implementation pending device-level parity verification
ml/                      Training, evaluation, dataset tools, and experiments
data/                    Existing raw and processed training datasets
models/                  Shared inference/training checkpoints and model assets
docs/                    Architecture and run guide
```

`data/` and `models/` stay at the repository root because both `ml/` scripts and the API use them. No MongoDB connection or migration is present. `mobile/` has been removed after confirming it contained only Expo cache and build output.

## Prerequisites

- Python environment with packages from `backend/requirements.txt` (or the existing root requirements).
- Node.js/npm and dependencies installed in `frontend/`.
- `models/best02.pt` for the current API model.

## Run the API

From the repository root, activate `.venv` if present, then:

```powershell
python -m uvicorn backend.main:app --reload --host 0.0.0.0 --port 8000
```

The model path defaults to `models/best02.pt`. Override with `SLEEPALERT_MODEL_PATH` if needed. Check `http://127.0.0.1:8000/health`. `POST /predict` accepts multipart field `file` (JPEG/PNG) and returns `{ "detections": [{ "class", "confidence", "bbox" }] }`.

## Run Frontend

From `frontend/`:

```powershell
npm install
npm start
```

Press `w` for Web or scan the QR code with Expo Go. `npm run web` launches only Web. On a physical phone, set the backend URL in Settings to the computer's LAN IP, for example `http://192.168.x.x:8000`; keep both devices on the same Wi-Fi and allow port 8000 through the firewall.

## Machine Learning scripts

Run scripts from the repository root so their existing `data/...` and `models/...` paths resolve:

```powershell
python ml/train.py
python ml/evaluate.py
python ml/check_dataset.py
```

Training is not run as part of setup or refactoring.

## Validation

```powershell
cd frontend
npx expo export --platform all --no-bytecode
```

Web and native bundles can be checked in this environment. Real camera permission, bounding-box alignment, audio playback, and backend connectivity still need physical-device testing.
