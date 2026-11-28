# Architecture

## Frontend

`frontend/` is the canonical Expo application. Shared screens and business logic live under `src/features/`; shared UI, theme, and styles live under `src/shared/`. Live Detection selects `CameraPreview.web.js` for browser `getUserMedia` and `CameraPreview.native.js` for Android/iOS. The browser draws a downscaled canvas frame; native currently uses Expo Camera's temporary still capture because Expo Go does not expose a frame processor. Both submit the same multipart `file` to `/predict`. `DetectionOverlay` maps backend pixel coordinates to the preview bounds and mirrors horizontal coordinates for the front camera.

`frontend-vite-legacy/` is retained until camera, alarm, and responsive UI behavior have been checked on real browser and mobile devices. It is not the canonical frontend and should not receive new features.

## Backend

`backend/main.py` creates the FastAPI app and configures CORS/lifespan. `backend/app/api/routes.py` owns HTTP routes; `services/inference.py` loads YOLO once at application startup and reuses the model; `schemas/` describes response data; `config.py` centralizes model path and request limits. `/health` and `/predict` contracts are unchanged.

## ML and assets

`ml/` contains the existing training, evaluation, and experiment scripts. `data/` and `models/` remain at repository root: scripts refer to them relative to the repository root and the backend shares the YOLO checkpoint. This avoids copying or relocating large datasets and weights. Run ML scripts with the repository root as the working directory.

## Data persistence

The current app labels dashboard/history values as samples; there is no persistence API. MongoDB is intentionally not configured until a concrete persistence feature is requested.
