# SleepAlert Expo Frontend

The canonical frontend is a React Native + Expo application for Android, iOS, and Web.

From this directory, run `npm install` and `npm start`. Press `w` for Web or scan the Expo Go QR code for Android/iOS. See the repository root `README.md` for backend configuration and the architecture guide in `docs/architecture.md`.

The app uses Web `getUserMedia` frames and Expo Camera temporary captures on native. Both call the existing FastAPI `/predict` endpoint. Dashboard/history information remains sample data until a history API exists.
