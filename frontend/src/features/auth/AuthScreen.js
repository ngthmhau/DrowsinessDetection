import { useLanguage } from "../../shared/i18n/LanguageProvider";
import { useState } from "react";
import { LinearGradient } from "expo-linear-gradient";
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import {
  ArrowRight,
  BellRing,
  ChartNoAxesColumnIncreasing,
  Check,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ScanEye,
  ShieldCheck,
  UserRound,
  Video,
} from "lucide-react-native";
import { Txt } from "../../shared/components/UI";
import { C } from "../../shared/theme";

const benefits = [
  { icon: Video, label: "Giám sát buồn ngủ theo thời gian thực", color: "#22b997", tint: "#e3faf3" },
  { icon: BellRing, label: "Cảnh báo khi phát hiện dấu hiệu", color: "#f0a132", tint: "#fff3df" },
  { icon: ChartNoAxesColumnIncreasing, label: "Theo dõi lịch sử và thống kê", color: "#8b76e8", tint: "#f0edff" },
];

export default function AuthScreen({ apiUrl, onApiUrlChange, onAuthenticate }) {
  const { t } = useLanguage();
  const { width } = useWindowDimensions();
  const wide = width >= 880;
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const isRegister = mode === "register";

  async function submit() {
    setError("");
    if (isRegister && password !== confirmPassword) {
      setError("Mật khẩu nhập lại chưa khớp.");
      return;
    }
    if (isRegister && !agreed) {
      setError("Vui lòng đồng ý với điều khoản để tạo tài khoản.");
      return;
    }
    setBusy(true);
    try {
      const payload = isRegister
        ? { name, email, password }
        : { email, password };
      await onAuthenticate(mode, payload, remember);
    } catch (cause) {
      setError(cause.message || "Không thể xác thực tài khoản.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <LinearGradient colors={["#f7faff", "#eaf3ff", "#e7faf5"]} style={styles.screen}>
      <ScrollView contentContainerStyle={[styles.scroll, wide && styles.scrollWide]} keyboardShouldPersistTaps="handled">
        <View style={[styles.layout, wide && styles.layoutWide]}>
          {wide && (
            <View style={styles.intro}>
              <View style={styles.brandRow}>
                <View style={styles.brandMark}><ScanEye size={29} color="#3982f4" strokeWidth={2.2} /></View>
                <View>
                  <Txt style={styles.brand}>SleepAlert</Txt>
                  <Txt style={styles.brandSub}>Drowsiness Detection</Txt>
                </View>
              </View>
              <Txt style={styles.headline}>Phát hiện và cảnh báo buồn ngủ thông minh</Txt>
              <Txt style={styles.description}>Hỗ trợ duy trì sự tỉnh táo khi học tập, làm việc, đọc sách và trong các hoạt động hằng ngày.</Txt>
              <View style={styles.illustration}>
                <View style={styles.haloLarge} />
                <View style={styles.haloSmall} />
                <View style={styles.faceCard}>
                  <ScanEye size={84} color="#4186f5" strokeWidth={1.5} />
                  <View style={styles.faceCheck}><Check size={16} color="white" strokeWidth={3} /></View>
                </View>
                <View style={styles.bellBubble}><BellRing size={25} color="#f2654a" /></View>
                <View style={styles.zMark}><Txt style={styles.zText}>Z z</Txt></View>
              </View>
              <View style={styles.benefits}>
                {benefits.map(({ icon: Icon, label, color, tint }) => (
                  <View key={label} style={styles.benefit}>
                    <View style={[styles.benefitIcon, { backgroundColor: tint }]}><Icon size={19} color={color} /></View>
                    <Txt style={styles.benefitText}>{label}</Txt>
                  </View>
                ))}
              </View>
            </View>
          )}

          <View style={[styles.formCard, wide && styles.formCardWide]}>
            {!wide && (
              <View style={styles.mobileBrand}>
                <View style={styles.brandMark}><ScanEye size={26} color="#3982f4" strokeWidth={2.2} /></View>
                <View><Txt style={styles.brand}>SleepAlert</Txt><Txt style={styles.brandSub}>Drowsiness Detection</Txt></View>
              </View>
            )}
            <View style={styles.tabs}>
              <TouchableOpacity onPress={() => { setMode("login"); setError(""); }} style={[styles.tab, !isRegister && styles.tabActive]}>
                <UserRound size={17} color={!isRegister ? "#1764df" : "#526783"} />
                <Txt style={[styles.tabText, !isRegister && styles.tabTextActive]}>Đăng nhập</Txt>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => { setMode("register"); setError(""); }} style={[styles.tab, isRegister && styles.tabActive]}>
                <UserRound size={17} color={isRegister ? "#1764df" : "#526783"} />
                <Txt style={[styles.tabText, isRegister && styles.tabTextActive]}>Đăng ký</Txt>
              </TouchableOpacity>
            </View>

            <Txt style={styles.formTitle}>{isRegister ? "Tạo tài khoản SleepAlert" : "Chào mừng trở lại!"}</Txt>
            <Txt style={styles.formSubtitle}>{isRegister ? "Tạo tài khoản để lưu và xem dữ liệu của bạn." : "Đăng nhập vào tài khoản SleepAlert của bạn."}</Txt>

            {isRegister && <Field icon={UserRound} placeholder={t("Họ và tên")} value={name} onChangeText={setName} autoCapitalize="words" returnKeyType="next" />}
            <Field icon={Mail} placeholder={t("Email")} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" returnKeyType="next" />
            <Field icon={LockKeyhole} placeholder={t("Mật khẩu")} value={password} onChangeText={setPassword} secureTextEntry={!showPassword} autoCapitalize="none" returnKeyType={isRegister ? "next" : "go"} onSubmitEditing={!isRegister ? submit : undefined} trailing={(
              <TouchableOpacity accessibilityRole="button" accessibilityLabel={t(showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu")} onPress={() => setShowPassword((current) => !current)} style={styles.eyeButton}>
                {showPassword ? <EyeOff size={18} color="#71819a" /> : <Eye size={18} color="#71819a" />}
              </TouchableOpacity>
            )} />
            {isRegister && <Field icon={LockKeyhole} placeholder={t("Nhập lại mật khẩu")} value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry={!showPassword} autoCapitalize="none" returnKeyType="go" onSubmitEditing={submit} />}

            {isRegister ? (
              <TouchableOpacity onPress={() => setAgreed((current) => !current)} style={styles.checkRow}>
                <View style={[styles.checkbox, agreed && styles.checkboxActive]}>{agreed && <Check size={14} color="white" strokeWidth={3} />}</View>
                <Txt style={styles.checkText}>Tôi đồng ý với điều khoản sử dụng và chính sách bảo mật của SleepAlert.</Txt>
              </TouchableOpacity>
            ) : (
              <View style={styles.optionsRow}>
                <TouchableOpacity onPress={() => setRemember((current) => !current)} style={styles.rememberRow}>
                  <View style={[styles.checkbox, remember && styles.checkboxActive]}>{remember && <Check size={14} color="white" strokeWidth={3} />}</View>
                  <Txt style={styles.checkText}>Ghi nhớ đăng nhập</Txt>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setError("Chức năng khôi phục mật khẩu qua email chưa được cấu hình.")}><Txt style={styles.forgot}>Quên mật khẩu?</Txt></TouchableOpacity>
              </View>
            )}

            {error ? <Txt accessibilityRole="alert" style={styles.error}>{error}</Txt> : null}
            <TouchableOpacity accessibilityRole="button" onPress={submit} disabled={busy} style={styles.submitOuter}>
              <LinearGradient colors={["#4e91f6", "#2168df"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.submit}>
                {busy ? <ActivityIndicator color="white" /> : <><Txt style={styles.submitText}>{isRegister ? "Tạo tài khoản" : "Đăng nhập"}</Txt><ArrowRight size={21} color="white" /></>}
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.secureNote}>
              <ShieldCheck size={16} color="#26a98c" />
              <Txt style={styles.secureText}>Thông tin tài khoản được lưu an toàn trong SleepAlert.</Txt>
            </View>
            {Platform.OS !== "web" && <View style={styles.apiBlock}>
              <Txt style={styles.apiLabel}>Kết nối Backend</Txt>
              <TextInput value={apiUrl} onChangeText={onApiUrlChange} placeholder={t("http://IP-máy-tính:8000")} placeholderTextColor="#9aa8bc" autoCapitalize="none" keyboardType="url" style={styles.apiInput} />
            </View>}
          </View>
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

function Field({ icon: Icon, trailing, ...inputProps }) {
  return (
    <View style={styles.fieldBlock}>
      <View style={styles.fieldIcon}><Icon size={18} color="#536887" strokeWidth={2} /></View>
      <TextInput
        {...inputProps}
        placeholderTextColor="#7788a2"
        style={styles.input}
      />
      {trailing}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: "100%" },
  scroll: { flexGrow: 1, justifyContent: "center", padding: 20, paddingVertical: 30 },
  scrollWide: { paddingHorizontal: "5.5%" },
  layout: { width: "100%", maxWidth: 570, alignSelf: "center" },
  layoutWide: { maxWidth: 1400, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 52 },
  intro: { flex: 1, maxWidth: 640, paddingVertical: 20 },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  mobileBrand: { flexDirection: "row", alignItems: "center", gap: 10, alignSelf: "center", marginBottom: 20 },
  brandMark: { width: 48, height: 48, borderRadius: 17, backgroundColor: "#e2edff", alignItems: "center", justifyContent: "center" },
  brand: { color: "#142b50", fontSize: 22, lineHeight: 27, fontWeight: "800" },
  brandSub: { color: "#546a8c", fontSize: 12, marginTop: 1 },
  headline: { color: "#142b50", fontSize: 39, lineHeight: 47, fontWeight: "800", marginTop: 45, maxWidth: 590 },
  description: { color: "#5c7193", fontSize: 16, lineHeight: 25, marginTop: 14, maxWidth: 530 },
  illustration: { height: 250, alignItems: "center", justifyContent: "center", marginTop: 6, overflow: "hidden" },
  haloLarge: { position: "absolute", width: 290, height: 220, borderRadius: 120, backgroundColor: "#d9edff" },
  haloSmall: { position: "absolute", width: 190, height: 160, borderRadius: 100, backgroundColor: "#c8f1e9" },
  faceCard: { width: 132, height: 132, borderRadius: 38, backgroundColor: "#fafdffdd", alignItems: "center", justifyContent: "center", transform: [{ rotate: "-5deg" }], shadowColor: "#5a86c6", shadowOpacity: 0.15, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 4 },
  faceCheck: { position: "absolute", right: 4, bottom: 9, width: 30, height: 30, borderRadius: 15, backgroundColor: "#2cb99a", alignItems: "center", justifyContent: "center" },
  bellBubble: { position: "absolute", top: 35, right: "20%", width: 58, height: 58, borderRadius: 22, backgroundColor: "#fff5ed", alignItems: "center", justifyContent: "center" },
  zMark: { position: "absolute", left: "19%", top: 65, transform: [{ rotate: "-15deg" }] },
  zText: { color: "#4b8df0", fontSize: 24, fontWeight: "800" },
  benefits: { flexDirection: "row", justifyContent: "space-between", gap: 9, marginTop: 4 },
  benefit: { flex: 1, alignItems: "center", gap: 8 },
  benefitIcon: { width: 43, height: 43, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  benefitText: { color: "#263c5d", fontSize: 10, lineHeight: 15, textAlign: "center" },
  formCard: { width: "100%", backgroundColor: "#ffffffec", borderRadius: 28, padding: 23, borderWidth: 1, borderColor: "#ffffff", shadowColor: "#7290bb", shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.14, shadowRadius: 30, elevation: 7 },
  formCardWide: { maxWidth: 560, padding: 34, borderRadius: 30 },
  tabs: { flexDirection: "row", padding: 4, borderRadius: 18, backgroundColor: "#f0f3f8", marginBottom: 23 },
  tab: { minHeight: 48, flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 15 },
  tabActive: { backgroundColor: "#dceaff", shadowColor: "#6689bc", shadowOpacity: 0.08, shadowRadius: 8, elevation: 1 },
  tabText: { color: "#263952", fontSize: 14, fontWeight: "600" },
  tabTextActive: { color: "#155ed4", fontWeight: "700" },
  formTitle: { color: "#142b50", fontSize: 25, textAlign: "center", fontWeight: "800" },
  formSubtitle: { color: "#5d7191", fontSize: 12, textAlign: "center", lineHeight: 19, marginTop: 6, marginBottom: 16 },
  fieldBlock: { minHeight: 51, flexDirection: "row", alignItems: "center", backgroundColor: "#ffffffd9", borderWidth: 1, borderColor: "#d8e2f0", borderRadius: 14, marginTop: 11, paddingLeft: 13, shadowColor: "#718db2", shadowOpacity: 0.04, shadowRadius: 5, elevation: 1 },
  fieldIcon: { width: 27, alignItems: "flex-start" },
  input: { flex: 1, minWidth: 0, color: "#1d3150", fontFamily: "Inter_400Regular", paddingVertical: 12, paddingHorizontal: 8, fontSize: 13, outlineStyle: "none" },
  eyeButton: { minWidth: 42, alignItems: "center", justifyContent: "center", alignSelf: "stretch" },
  optionsRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 15, marginBottom: 3 },
  rememberRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  checkRow: { flexDirection: "row", alignItems: "flex-start", gap: 9, marginTop: 15, marginBottom: 2 },
  checkbox: { width: 22, height: 22, borderWidth: 1.5, borderColor: "#9aabc0", borderRadius: 6, alignItems: "center", justifyContent: "center" },
  checkboxActive: { backgroundColor: "#347ff0", borderColor: "#347ff0" },
  checkText: { color: "#263952", fontSize: 11, lineHeight: 17, flexShrink: 1 },
  forgot: { color: "#1764df", fontSize: 11, fontWeight: "600" },
  error: { color: "#c63f4b", backgroundColor: "#fff0f0", borderRadius: 10, padding: 10, fontSize: 11, lineHeight: 16, marginTop: 12 },
  submitOuter: { marginTop: 17, borderRadius: 15, overflow: "hidden", shadowColor: "#347eea", shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.24, shadowRadius: 12, elevation: 3 },
  submit: { minHeight: 52, flexDirection: "row", gap: 12, alignItems: "center", justifyContent: "center", borderRadius: 15 },
  submitText: { color: "white", fontSize: 15, fontWeight: "700" },
  secureNote: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, marginTop: 16 },
  secureText: { color: "#657995", fontSize: 10 },
  apiBlock: { borderTopWidth: 1, borderTopColor: "#e8edf4", marginTop: 17, paddingTop: 13 },
  apiLabel: { color: "#71819a", fontSize: 10, marginBottom: 6 },
  apiInput: { height: 39, borderWidth: 1, borderColor: "#dce5f0", borderRadius: 11, color: "#344968", fontFamily: "Inter_400Regular", paddingHorizontal: 11, fontSize: 11, outlineStyle: "none" },
});


