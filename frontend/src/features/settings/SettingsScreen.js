import { useLanguage } from "../../shared/i18n/LanguageProvider";
import { useRef } from "react";
import { Platform, TextInput, TouchableOpacity, View } from "react-native";
import { LogOut, UserRound } from "lucide-react-native";
import AlarmSoundPicker from "./AlarmSoundPicker";
import LanguageSelector from "./LanguageSelector";
import { C } from "../../shared/theme";
import styles from "../../shared/styles";
import { Button, Card, Txt } from "../../shared/components/UI";

export default function Settings({
  apiUrl,
  onApiUrlChange,
  suggestedUrl,
  alarmId,
  onAlarmChange,
  customAlarm,
  onCustomAlarm,
  breakAlarmSettings,
  user,
  onLogout,
}) {
  const { t } = useLanguage();
  const previewPlayer = useRef(null);
  const onPreviewStart = (player) => {
    if (previewPlayer.current && previewPlayer.current !== player) {
      previewPlayer.current.pause();
    }
    previewPlayer.current = player;
    return () => previewPlayer.current === player;
  };

  return (
    <>
      <Txt style={[styles.heading, { marginBottom: 20, lineHeight: 36 }]}>Settings</Txt>
      <LanguageSelector />
      
      <AlarmSoundPicker
        title="Âm báo buồn ngủ"
        subtitle="Chọn âm sẽ phát khi mắt nhắm liên tục ít nhất 2 giây."
        alarmId={alarmId}
        onAlarmChange={onAlarmChange}
        customAlarm={customAlarm}
        onCustomAlarm={onCustomAlarm}
        onPreviewStart={onPreviewStart}
      />
      <AlarmSoundPicker
        title="Âm báo kết thúc nghỉ ngơi"
        subtitle="Phát một lần khi hết giờ nghỉ. Chọn âm để nghe ngay."
        kind="break"
        alarmId={breakAlarmSettings.alarmId}
        onAlarmChange={breakAlarmSettings.changeAlarm}
        customAlarm={breakAlarmSettings.customAlarm}
        onCustomAlarm={breakAlarmSettings.saveCustomAlarm}
        onPreviewStart={onPreviewStart}
      />
      {Platform.OS !== "web" && <Card
        title="Backend address"
        subtitle="App tự lấy IP máy tính từ Expo Go khi có thể."
      >
        <TextInput
          value={apiUrl}
          onChangeText={onApiUrlChange}
          autoCapitalize="none"
          keyboardType="url"
          style={styles.input}
          placeholder={t("http://<IP-máy-tính>:8000")}
        />
        {suggestedUrl && suggestedUrl !== apiUrl && (
          <Button
            secondary
            onPress={() => onApiUrlChange(suggestedUrl)}
            style={{ marginTop: 10 }}
          >
            Dùng địa chỉ tự động: {suggestedUrl}
          </Button>
        )}
        <Txt style={[styles.muted, { marginTop: 12 }]}>
          Điện thoại và máy tính cần cùng Wi-Fi. Chạy backend với --host 0.0.0.0
          --port 8000. Địa chỉ này được lưu cho lần mở app sau.
        </Txt>
      </Card>}
      

      {user && (
        <Card title="Tài khoản SleepAlert" subtitle="Bạn đang đăng nhập bằng tài khoản này.">
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={t("Đăng xuất")} onPress={onLogout} style={{ flexDirection: "row", alignItems: "center", gap: 12, marginTop: 12, padding: 12, borderRadius: 13, backgroundColor: "#f3f7fd" }}>
            <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: "#e8f1ff", alignItems: "center", justifyContent: "center" }}><UserRound size={19} color={C.primary} /></View>
            <View style={{ flex: 1 }}><Txt translate={false} style={{ fontSize: 13, fontWeight: "700" }}>{user.name}</Txt><Txt translate={false} style={styles.muted}>{user.email}</Txt></View>
            <LogOut size={18} color={C.red} />
          </TouchableOpacity>
        </Card>
      )}
    </>
  );
}
