import { File, Paths } from "expo-file-system";

const MAX_BYTES = 1024 * 1024;
const SUPPORTED = ["mp3", "wav", "m4a"];

export async function savePickedAlarm(asset, kind = "drowsiness") {
  const extension = asset.name.split(".").pop()?.toLowerCase();
  if (!SUPPORTED.includes(extension)) {
    throw new Error("Chọn file MP3, WAV hoặc M4A.");
  }
  const picked = new File(asset.uri);
  if ((asset.size ?? picked.size) > MAX_BYTES) {
    throw new Error("File âm báo cần nhỏ hơn 1 MB.");
  }

  const filename = kind === "break"
    ? `sleepalert-break-custom-${Date.now()}.${extension}`
    : `sleepalert-custom-${Date.now()}.${extension}`;
  const saved = new File(Paths.document, filename);
  await picked.copy(saved, { overwrite: true });
  return { name: asset.name, uri: saved.uri };
}

export function isSavedAlarmAvailable(alarm) {
  return Boolean(alarm?.uri && new File(alarm.uri).exists);
}
