import { LinearGradient } from "expo-linear-gradient";
import { Check, Eye, Sparkles, Video } from "lucide-react-native";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { C } from "../../shared/theme";
import { Txt } from "../../shared/components/UI";

export default function DashboardHero({ onStart, wide }) {
  return (
    <LinearGradient
      colors={["#e5f8f1", "#e9f3ff", "#f4f8ff"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.hero}
    >
      <View style={[styles.content, wide ? styles.contentWide : styles.contentCompact]}>
        <View style={styles.copy}>
          <View style={styles.capability}>
            <View style={styles.checkIcon}>
              <Check size={13} color="white" strokeWidth={3} />
            </View>
            <Txt style={styles.capabilityText}>SLEEPALERT AI · YOLOv8</Txt>
          </View>
          <Txt style={styles.title}>Stay alert. Arrive safe.</Txt>
          <Txt style={styles.description}>
            Start monitoring to detect signs of drowsiness in real time.
          </Txt>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={onStart}
            style={styles.startButton}
          >
            <Video size={17} color="white" strokeWidth={2.2} />
            <Txt style={styles.startButtonText}>Start monitoring</Txt>
          </TouchableOpacity>
        </View>

        <View style={[styles.artwork, !wide && styles.artworkCompact]}>
          <View style={styles.orbitOne} />
          <View style={styles.orbitTwo} />
          <View style={styles.eyeDisc}>
            <Eye size={wide ? 74 : 56} color="#2cbfae" strokeWidth={1.8} />
          </View>
          <View style={styles.sparkleOne}><Sparkles size={17} color="#f5b53f" /></View>
          <View style={styles.sparkleTwo}><Sparkles size={12} color="#67b8ff" /></View>
          <View style={styles.artCaption}>
            <View style={styles.artCaptionDot} />
            <Txt style={styles.artCaptionText}>Eye closure alert · ≥ 2 seconds</Txt>
          </View>
        </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  hero: {
    overflow: "hidden",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#e0ebf8",
    marginBottom: 18,
    shadowColor: "#7695bb",
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 3,
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    padding: 22,
    gap: 12,
  },
  contentWide: { minHeight: 222, paddingHorizontal: 30 },
  contentCompact: { flexDirection: "column", alignItems: "stretch", padding: 20 },
  copy: { flex: 1, alignItems: "flex-start" },
  capability: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 18,
    backgroundColor: "#d8f5e9",
    marginBottom: 12,
  },
  checkIcon: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#20b982",
    alignItems: "center",
    justifyContent: "center",
  },
  capabilityText: { color: "#244967", fontSize: 10, fontWeight: "700", letterSpacing: 0.5 },
  title: { color: C.dark, fontSize: 25, fontWeight: "800", lineHeight: 32, maxWidth: 570 },
  description: { color: C.muted, fontSize: 13, lineHeight: 20, marginTop: 7, maxWidth: 520 },
  startButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: C.primary,
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 11,
    marginTop: 15,
    shadowColor: C.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 2,
  },
  startButtonText: { color: "white", fontSize: 12, fontWeight: "700" },
  artwork: { width: 245, height: 176, alignItems: "center", justifyContent: "center" },
  artworkCompact: { width: "100%", height: 116, marginTop: 8 },
  orbitOne: { position: "absolute", width: 150, height: 150, borderRadius: 75, backgroundColor: "#8ee4d477" },
  orbitTwo: { position: "absolute", width: 116, height: 116, borderRadius: 58, backgroundColor: "#bfeeff99" },
  eyeDisc: { width: 92, height: 92, borderRadius: 46, backgroundColor: "#f7ffffdd", alignItems: "center", justifyContent: "center", shadowColor: "#60c6bd", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.18, shadowRadius: 12, elevation: 2 },
  sparkleOne: { position: "absolute", top: 22, right: 40 },
  sparkleTwo: { position: "absolute", left: 28, top: 46 },
  artCaption: { position: "absolute", bottom: 0, flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#ffffffd9", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14 },
  artCaptionDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: C.green },
  artCaptionText: { color: "#476681", fontSize: 9, fontWeight: "600" },
});


