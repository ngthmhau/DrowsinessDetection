import * as Location from "expo-location";
import { Platform } from "react-native";

let permissionRequest;

export function requestLocationPermission() {
  if (!permissionRequest) {
    permissionRequest = Location.requestForegroundPermissionsAsync()
      .finally(() => { permissionRequest = null; });
  }
  return permissionRequest;
}

export async function getCurrentLocation() {
  if (
    Platform.OS === "web" &&
    typeof window !== "undefined" &&
    !window.isSecureContext
  ) {
    throw new Error("Web cần HTTPS hoặc localhost để lấy vị trí. Với điện thoại, hãy dùng Expo Go hoặc mở web qua HTTPS.");
  }
  const permission = await requestLocationPermission();
  if (!permission.granted) {
    throw new Error("Bạn chưa cho phép vị trí. Hãy bật quyền vị trí cho SleepAlert trong trình duyệt hoặc cài đặt điện thoại rồi thử lại.");
  }

  let timer;
  try {
    return await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("Lấy vị trí quá lâu. Hãy bật GPS và thử lại ở nơi có tín hiệu tốt hơn.")), 15000);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
