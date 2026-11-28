const MAX_BYTES = 1024 * 1024;
const SUPPORTED = {
  mp3: "audio/mpeg",
  wav: "audio/wav",
  m4a: "audio/mp4",
};

export async function savePickedAlarm(asset) {
  const extension = asset.name.split(".").pop()?.toLowerCase();
  const mime = SUPPORTED[extension];
  if (!mime) throw new Error("Chọn file MP3, WAV hoặc M4A.");
  if ((asset.size ?? asset.file?.size ?? 0) > MAX_BYTES) {
    throw new Error("File âm báo cần nhỏ hơn 1 MB.");
  }
  if (!asset.base64) throw new Error("Không đọc được file âm thanh.");
  const base64 = asset.base64.replace(/^data:[^,]*,/, "");
  if (base64.length > Math.ceil((MAX_BYTES * 4) / 3) + 8) {
    throw new Error("File âm báo cần nhỏ hơn 1 MB.");
  }
  return { name: asset.name, uri: `data:${mime};base64,${base64}` };
}

export function isSavedAlarmAvailable(alarm) {
  return Boolean(alarm?.uri?.startsWith("data:audio/"));
}
