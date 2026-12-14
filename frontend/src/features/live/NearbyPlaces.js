import { useLanguage } from "../../shared/i18n/LanguageProvider";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { BedDouble, ChevronRight, Coffee, MapPin, Navigation, ParkingCircle } from "lucide-react-native";
import { Txt } from "../../shared/components/UI";
import { getCurrentLocation } from "./location";

const categoryLabels = {
  rest_area: "Trạm dừng nghỉ",
  cafe: "Quán cà phê",
  parking: "Bãi đỗ xe",
  lodging: "Nơi lưu trú",
};
const categoryIcons = { rest_area: MapPin, cafe: Coffee, parking: ParkingCircle, lodging: BedDouble };

function formatDistance(meters) {
  return meters < 1000 ? `${meters} m` : `${(meters / 1000).toFixed(1)} km`;
}

export default function NearbyPlaces({ visible, apiUrl, token }) {
  const { t } = useLanguage();
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [results, setResults] = useState(null);
  const [position, setPosition] = useState(null);
  const [navigationError, setNavigationError] = useState("");
  const requestId = useRef(0);

  useEffect(() => {
    if (!visible) return undefined;
    const id = ++requestId.current;
    const controller = new AbortController();
    let timeout;
    setLoading(true);
    setMessage("Đang lấy vị trí hiện tại…");
    setResults(null);
    setPosition(null);
    setNavigationError("");

    const load = async () => {
      try {
        const fix = await getCurrentLocation();
        if (controller.signal.aborted) return;
        const coords = {
          latitude: fix.coords.latitude,
          longitude: fix.coords.longitude,
        };
        setPosition({ ...coords, accuracy: fix.coords.accuracy });
        setMessage("Đang tìm địa điểm trong bán kính 3 km…");
        timeout = setTimeout(() => controller.abort(), 25000);
        const response = await fetch(
          `${apiUrl.trim().replace(/\/+$/, "")}/places/nearby`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(coords),
            signal: controller.signal,
          },
        );
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(typeof data.detail === "string" ? data.detail : "Không tải được địa điểm gần bạn.");
        }
        if (!Array.isArray(data.places)) throw new Error("Dữ liệu địa điểm không hợp lệ.");
        if (id === requestId.current) {
          setResults(data.places);
          setMessage(data.places.length ? "" : "Chưa tìm thấy quán cà phê, bãi đỗ xe hoặc nơi lưu trú trong bán kính 3 km.");
        }
      } catch (error) {
        if (id === requestId.current) {
          setMessage(error.name === "AbortError"
            ? "Dịch vụ tìm địa điểm phản hồi chậm. Hãy thử lại."
            : error.message || "Không lấy được vị trí hoặc địa điểm. Hãy kiểm tra quyền vị trí và kết nối mạng.");
        }
      } finally {
        clearTimeout(timeout);
        if (id === requestId.current) setLoading(false);
      }
    };
    void load();
    return () => {
      requestId.current += 1;
      controller.abort();
      clearTimeout(timeout);
    };
  }, [visible, apiUrl, token, revision]);

  const searchOnMaps = async () => {
    setNavigationError("");
    const query = encodeURIComponent(
      `trạm dừng nghỉ gần ${position.latitude},${position.longitude}`,
    );
    try {
      await Linking.openURL(
        `https://www.google.com/maps/search/?api=1&query=${query}`,
      );
    } catch {
      setNavigationError("Không mở được Google Maps. Hãy thử lại.");
    }
  };

  const navigate = async (place) => {
    setNavigationError("");
    const origin = encodeURIComponent(`${position.latitude},${position.longitude}`);
    const destination = encodeURIComponent(`${place.latitude},${place.longitude}`);
    try {
      await Linking.openURL(
        `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&travelmode=driving&dir_action=navigate`,
      );
    } catch {
      setNavigationError("Không mở được Google Maps. Hãy thử lại.");
    }
  };

  return (
    <View style={styles.section}>
      <View style={styles.heading}>
        <MapPin size={21} color="#418af5" />
        <Txt style={styles.title}>Địa điểm gần bạn</Txt>
      </View>
      <Txt style={styles.note}>Gợi ý quán cà phê, bãi đỗ xe và nơi lưu trú trong bán kính 3 km.</Txt>
      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator color="#418af5" />
          <Txt style={styles.note}>{message}</Txt>
        </View>
      ) : (
        <>
          {message ? <Txt accessibilityRole="alert" style={styles.note}>{message}</Txt> : null}
          {results?.map((place) => {
            const Icon = categoryIcons[place.category] || MapPin;
            return (
              <Pressable
                key={place.id}
                onPress={() => navigate(place)}
                accessibilityRole="link"
                accessibilityLabel={t(`Chỉ đường đến ${place.name}, cách khoảng ${formatDistance(place.distance_meters)} đường chim bay`)}
                style={({ pressed }) => [styles.place, pressed && { opacity: 0.7 }]}
              >
                <View style={styles.icon}><Icon size={22} color="#418af5" /></View>
                <View style={styles.label}>
                  <Txt translate={false} style={styles.name}>{place.name}</Txt>
                  <Txt style={styles.description}>
                    {categoryLabels[place.category]} · {formatDistance(place.distance_meters)}
                  </Txt>
                  {place.address ? <Txt style={styles.description}>{place.address}</Txt> : null}
                </View>
                <ChevronRight size={19} color="#71819a" />
              </Pressable>
            );
          })}
          {position && !results?.length ? (
            <Pressable
              accessibilityRole="link"
              onPress={searchOnMaps}
              style={styles.mapsFallback}
            >
              <MapPin size={18} color="#418af5" />
              <Txt style={styles.refreshText}>Tìm quanh vị trí này trên Google Maps</Txt>
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="button"
            onPress={() => setRevision((value) => value + 1)}
            style={styles.refresh}
          >
            <Navigation size={16} color="#418af5" />
            <Txt style={styles.refreshText}>{results ? "Cập nhật vị trí" : "Thử lấy vị trí và tìm lại"}</Txt>
          </Pressable>
        </>
      )}
      {position?.accuracy > 100 ? (
        <Txt style={styles.note}>Vị trí có sai số khoảng {Math.round(position.accuracy)} m. Khoảng cách có thể chênh lệch.</Txt>
      ) : null}
      {results?.length ? (
        <Txt style={styles.note}>Khoảng cách đường chim bay. Chọn địa điểm để xem đường đi trên Google Maps.</Txt>
      ) : null}
      {navigationError ? <Txt accessibilityRole="alert" style={styles.error}>{navigationError}</Txt> : null}
      <Pressable
        accessibilityRole="link"
        onPress={() => Linking.openURL("https://www.geoapify.com/").catch(() => {
          setNavigationError("Không mở được trang nguồn dữ liệu.");
        })}
      >
        <Txt style={styles.attribution}>Powered by Geoapify</Txt>
      </Pressable>
      <Pressable
        accessibilityRole="link"
        onPress={() => Linking.openURL("https://www.openstreetmap.org/copyright").catch(() => {
          setNavigationError("Không mở được trang nguồn dữ liệu.");
        })}
      >
        <Txt style={styles.attribution}>© OpenStreetMap contributors</Txt>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { borderTopWidth: 1, borderTopColor: "#edf0f5", paddingTop: 18 },
  heading: { flexDirection: "row", alignItems: "center", gap: 9, marginBottom: 12 },
  title: { color: "#283343", fontSize: 16, fontWeight: "700" },
  loading: { alignItems: "center", gap: 10, paddingVertical: 18 },
  note: { color: "#7a8699", fontSize: 12, lineHeight: 19, marginBottom: 8 },
  place: {
    flexDirection: "row", alignItems: "center", gap: 12,
    borderWidth: 1, borderColor: "#dfe9f7", backgroundColor: "#f7faff",
    borderRadius: 14, padding: 12, marginBottom: 9,
  },
  icon: { width: 42, height: 42, borderRadius: 12, backgroundColor: "#e5efff", alignItems: "center", justifyContent: "center" },
  label: { flex: 1 },
  name: { color: "#283343", fontSize: 14, fontWeight: "700", lineHeight: 21 },
  description: { color: "#7a8699", fontSize: 12, lineHeight: 18, marginTop: 2 },
  mapsFallback: {
    flexDirection: "row", alignItems: "center", gap: 8,
    borderRadius: 12, backgroundColor: "#eaf2ff", padding: 12, minHeight: 48,
  },
  refresh: { flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "flex-start", minHeight: 44, paddingVertical: 10 },
  refreshText: { flexShrink: 1, color: "#418af5", fontSize: 13, fontWeight: "600" },
  attribution: { color: "#7a8699", fontSize: 10, marginTop: 8, textDecorationLine: "underline" },
  error: { color: "#df5158", fontSize: 12, lineHeight: 18 },
});
