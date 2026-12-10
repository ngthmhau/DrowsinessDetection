import { useLanguage } from "../../shared/i18n/LanguageProvider";
import { LinearGradient } from "expo-linear-gradient";
import { BellOff, X } from "lucide-react-native";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Txt } from "../../shared/components/UI";
import NearbyPlaces from "./NearbyPlaces";

export default function DrowsinessAlertModal({
  visible,
  monitoringMode,
  apiUrl,
  token,
  onDismiss,
  onRest,
  onMute,
}) {
  const { t } = useLanguage();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDismiss}
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        <View
          style={styles.card}
          accessibilityViewIsModal
          accessibilityLabel={t("Cảnh báo buồn ngủ")}
        >
          <Pressable
            onPress={onDismiss}
            accessibilityRole="button"
            accessibilityLabel={t("Đóng cảnh báo")}
            hitSlop={12}
            style={styles.close}
          >
            <X size={21} color="#8992a3" />
          </Pressable>
          <ScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.illustration} accessible={false}>
              <Txt style={styles.moon}>🌙</Txt>
              <Txt style={styles.sleepSmall}>z</Txt>
              <Txt style={styles.sleepLarge}>z</Txt>
            </View>
            <Txt style={styles.title}>Phát hiện dấu hiệu buồn ngủ</Txt>
            <Txt style={styles.subtitle}>
              Bạn có muốn nghỉ ngơi một chút không?
            </Txt>

            <View style={styles.actions}>
              <Pressable
                onPress={onRest}
                accessibilityRole="button"
                style={styles.action}
              >
                <LinearGradient
                  colors={["#ffac45", "#ff8b2c"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.actionFill}
                >
                  <Txt style={styles.restText}>Nghỉ ngơi</Txt>
                </LinearGradient>
              </Pressable>
              <Pressable
                onPress={onDismiss}
                accessibilityRole="button"
                style={[styles.action, styles.continueButton]}
              >
                <Txt style={styles.continueText}>Tiếp tục</Txt>
              </Pressable>
            </View>

            <Pressable
              onPress={onMute}
              accessibilityRole="button"
              accessibilityLabel={t("Tắt âm thanh cho lần cảnh báo này")}
              style={styles.muteButton}
            >
              <BellOff size={19} color="#7e8695" />
              <Txt style={styles.muteText}>Tắt âm cảnh báo lần này</Txt>
            </Pressable>

            {monitoringMode === "driving" ? (
              <NearbyPlaces visible={visible} apiUrl={apiUrl} token={token} />
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(25, 40, 72, 0.28)",
    paddingHorizontal: 16,
    paddingVertical: 32,
  },
  card: {
    width: "100%",
    maxWidth: 480,
    maxHeight: "100%",
    backgroundColor: "#ffffff",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#edf1f8",
    shadowColor: "#1e3258",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 28,
    elevation: 12,
    overflow: "hidden",
  },
  close: {
    position: "absolute",
    right: 16,
    top: 16,
    zIndex: 1,
    padding: 5,
  },
  content: { paddingHorizontal: 22, paddingTop: 24, paddingBottom: 22 },
  illustration: {
    height: 86,
    width: 110,
    alignSelf: "center",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  moon: { fontSize: 62, lineHeight: 80 },
  sleepSmall: {
    position: "absolute",
    right: 17,
    top: 21,
    color: "#4a8eff",
    fontSize: 18,
    fontWeight: "800",
  },
  sleepLarge: {
    position: "absolute",
    right: 3,
    top: 5,
    color: "#4a8eff",
    fontSize: 23,
    fontWeight: "800",
  },
  title: {
    color: "#202b3c",
    fontSize: 23,
    fontWeight: "800",
    textAlign: "center",
    lineHeight: 31,
  },
  subtitle: {
    color: "#7a8190",
    fontSize: 15,
    lineHeight: 23,
    textAlign: "center",
    marginTop: 6,
  },
  actions: { flexDirection: "row", gap: 12, marginTop: 24 },
  action: { flex: 1, minHeight: 48, borderRadius: 14, overflow: "hidden" },
  actionFill: {
    flex: 1,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  restText: { color: "#ffffff", fontSize: 16, fontWeight: "700" },
  continueButton: {
    backgroundColor: "#cce2ff",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
  },
  continueText: { color: "#295f9e", fontSize: 16, fontWeight: "700" },
  muteButton: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingVertical: 17,
    paddingHorizontal: 8,
    minHeight: 48,
  },
  muteText: { color: "#7e8695", fontSize: 13 },
});
