import { useEffect, useRef, useState } from "react";
import { TextInput, TouchableOpacity } from "react-native";
import { setAudioModeAsync, useAudioPlayer } from "expo-audio";
import * as DocumentPicker from "expo-document-picker";
import { ALARM_OPTIONS } from "./alarmSounds";
import { savePickedAlarm } from "./customAlarmFile";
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
}) {
  const [error, setError] = useState("");
  const classic = useAudioPlayer(ALARM_OPTIONS[0].source);
  const soft = useAudioPlayer(ALARM_OPTIONS[1].source);
  const double = useAudioPlayer(ALARM_OPTIONS[2].source);
  const custom = useAudioPlayer(customAlarm?.uri ?? null);
  const players = [classic, soft, double];
  const customUri = useRef(customAlarm?.uri);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }, []);

  useEffect(() => {
    if (customAlarm?.uri && customUri.current !== customAlarm.uri) {
      custom.replace(customAlarm.uri);
      customUri.current = customAlarm.uri;
    }
  }, [customAlarm?.uri, custom]);

  function playPreview(player) {
    setError("");
    [...players, custom].forEach((sound) => sound.pause());
    player
      .seekTo(0)
      .then(() => player.play())
      .catch(() => {
        setError("Không phát được âm báo. Kiểm tra âm lượng thiết bị.");
      });
  }

  function selectBuiltIn(id, index) {
    onAlarmChange(id);
    playPreview(players[index]);
  }

  function selectCustom() {
    onAlarmChange("custom");
    playPreview(custom);
  }

  async function chooseCustomAlarm() {
    setError("");
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "audio/*",
        copyToCacheDirectory: true,
        base64: true,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const saved = await savePickedAlarm(result.assets[0]);
      custom.replace(saved.uri);
      customUri.current = saved.uri;
      await onCustomAlarm(saved);
      playPreview(custom);
    } catch (cause) {
      setError(cause.message || "Không lưu được âm báo đã chọn.");
    }
  }

  return (
    <>
      <Txt style={styles.heading}>Settings</Txt>
      <Card
        title="Âm báo buồn ngủ"
        subtitle="Chọn âm sẽ phát khi mắt nhắm liên tục ít nhất 2 giây."
      >
        {ALARM_OPTIONS.map((option, index) => (
          <TouchableOpacity
            key={option.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: alarmId === option.id }}
            onPress={() => selectBuiltIn(option.id, index)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              padding: 13,
              borderRadius: 9,
              borderWidth: 1,
              borderColor: alarmId === option.id ? C.green : C.border,
              backgroundColor: alarmId === option.id ? C.mint : "white",
              marginTop: 9,
            }}
          >
            <Txt style={{ fontSize: 18, color: C.green }}>
              {alarmId === option.id ? "◉" : "○"}
            </Txt>
            <Txt>{option.label}</Txt>
          </TouchableOpacity>
        ))}
        {customAlarm && (
          <TouchableOpacity
            accessibilityRole="radio"
            accessibilityState={{ checked: alarmId === "custom" }}
            onPress={selectCustom}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              padding: 13,
              borderRadius: 9,
              borderWidth: 1,
              borderColor: alarmId === "custom" ? C.green : C.border,
              backgroundColor: alarmId === "custom" ? C.mint : "white",
              marginTop: 9,
            }}
          >
            <Txt style={{ fontSize: 18, color: C.green }}>
              {alarmId === "custom" ? "◉" : "○"}
            </Txt>
            <Txt style={{ flex: 1 }} numberOfLines={1}>
              Âm của m: {customAlarm.name}
            </Txt>
          </TouchableOpacity>
        )}
        <Button secondary onPress={chooseCustomAlarm} style={{ marginTop: 14 }}>
          ↑ Chọn âm từ máy (MP3, WAV, M4A · tối đa 1 MB)
        </Button>
        {error ? (
          <Txt style={{ color: C.red, marginTop: 8 }}>{error}</Txt>
        ) : null}
      </Card>
      <Card
        title="Backend address"
        subtitle="App tự lấy IP máy tính từ Expo Go khi có thể."
      >
        <TextInput
          value={apiUrl}
          onChangeText={onApiUrlChange}
          autoCapitalize="none"
          keyboardType="url"
          style={styles.input}
          placeholder="http://<IP-máy-tính>:8000"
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
      </Card>
      <Card title="Detection settings">
        <Txt style={styles.muted}>
          Eye closure: 2 seconds · Minimum confidence: 50%.
        </Txt>
      </Card>
    </>
  );
}
