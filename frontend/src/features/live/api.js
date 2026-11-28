import { Platform } from "react-native";
import { fetch as expoFetch } from "expo/fetch";
import { File as ExpoFile } from "expo-file-system";

const request = Platform.OS === "web" ? globalThis.fetch : expoFetch;

async function fetchWithTimeout(url, options = {}, milliseconds = 8000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), milliseconds);
  try {
    return await request(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

export function createLiveApi(baseUrl) {
  const base = baseUrl.trim().replace(/\/+$/, "");
  return {
    async checkHealth() {
      const response = await fetchWithTimeout(`${base}/health`, {}, 5000);
      if (!response.ok) throw new Error(`API ${response.status}`);
      return response.json();
    },
    async predict(frame) {
      const form = new FormData();
      if (frame.blob) {
        form.append("file", frame.blob, "frame.jpg");
      } else if (frame.uri) {
        // Expo's fetch serializer accepts Blob/File parts, not the legacy
        // React Native { uri, name, type } FormData shape.
        form.append("file", new ExpoFile(frame.uri), "frame.jpg");
      } else {
        throw new Error("Không có ảnh hợp lệ để gửi lên Backend.");
      }

      const response = await fetchWithTimeout(`${base}/predict`, {
        method: "POST",
        body: form,
      });
      if (!response.ok) throw new Error(`API ${response.status}`);
      return response.json();
    },
  };
}