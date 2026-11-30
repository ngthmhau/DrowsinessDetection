# SleepAlert

SleepAlert is a cross-platform drowsiness monitoring project. The frontend is one React Native + Expo app for Android, iOS, and Web; the backend is FastAPI with a reusable YOLOv8 inference service. MongoDB account storage is optional and activated through backend environment settings.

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

`data/` and `models/` stay at the repository root because both `ml/` scripts and the API use them. The `backend/app/features/auth/` module handles account registration and login. MongoDB is used for the `users` collection when configured; monitoring history is not stored yet. `mobile/` contained only Expo cache and build output and has been removed.

## Prerequisites

- Python environment with packages from `backend/requirements.txt` (or the existing root requirements).
- Node.js/npm and dependencies installed in `frontend/`.
- `models/best02.pt` for the current API model.

## Authentication and MongoDB

The Expo app opens on a login / registration screen. FastAPI exposes `POST /auth/register`, `POST /auth/login`, and `GET /auth/me`. History routes create/finish sessions, record eye-closure alert episodes, and return account-scoped summaries and event lists. Passwords are stored as scrypt hashes; the API returns a signed bearer token. A unique index protects email addresses. The existing `/health` and `/predict` API contracts remain unchanged.

Copy `backend/.env.example` to `backend/.env`, then fill in your local MongoDB URI (or Atlas URI), database name, and a random JWT secret of at least 32 characters. The `.env` file is ignored by Git. For example:

```env
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DATABASE=sleepalert
SLEEPALERT_JWT_SECRET=<your-random-secret>
SLEEPALERT_TOKEN_EXPIRES_MINUTES=10080
```

Generate the secret with `python -c "import secrets; print(secrets.token_urlsafe(48))"`. If `MONGODB_URI` is blank, the camera AI API still starts, while auth endpoints return `503` until MongoDB is configured. Registration stores account profiles in `users`. Each started/stopped camera run is saved in `monitoring_sessions`, and each drowsiness alert episode is saved in `drowsiness_events`. The History and Dashboard screens read these account-scoped records from the API. Password reset email and social sign-in are not configured.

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
