import { useEffect, useRef, useState } from "react";
import { TouchableOpacity } from "react-native";
import { setAudioModeAsync, useAudioPlayer } from "expo-audio";
import * as DocumentPicker from "expo-document-picker";
import { getAlarmOptions } from "./alarmSounds";
import { savePickedAlarm } from "./customAlarmFile";
import { C } from "../../shared/theme";
import { Button, Card, Txt } from "../../shared/components/UI";

export default function AlarmSoundPicker({
  title, subtitle, kind = "drowsiness",
  alarmId, onAlarmChange, customAlarm, onCustomAlarm, onPreviewStart,
}) {
  const options = getAlarmOptions(kind);
  const [error, setError] = useState("");
  const classic = useAudioPlayer(options[0].source);
  const soft = useAudioPlayer(options[1].source);
  const double = useAudioPlayer(options[2].source);
  const custom = useAudioPlayer(null);
  const players = [classic, soft, double];
  const customUri = useRef(null);
  const previewRequest = useRef(0);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }, []);

  useEffect(() => {
    if (customAlarm?.uri && customUri.current !== customAlarm.uri) {
      custom.replace(customAlarm.uri);
      customUri.current = customAlarm.uri;
    }
  }, [customAlarm?.uri, custom]);

  useEffect(() => () => {
    previewRequest.current += 1;
  }, []);

  function playPreview(player) {
    setError("");
    [...players, custom].forEach((sound) => sound.pause());
    const request = ++previewRequest.current;
    const isCurrentPreview = onPreviewStart?.(player);
    player
      .seekTo(0)
      .then(() => {
        if (request === previewRequest.current && (!isCurrentPreview || isCurrentPreview())) {
          player.play();
        }
      })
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
      const saved = await savePickedAlarm(result.assets[0], kind);
      custom.replace(saved.uri);
      customUri.current = saved.uri;
      await onCustomAlarm(saved);
      playPreview(custom);
    } catch (cause) {
      setError(cause.message || "Không lưu được âm báo đã chọn.");
    }
  }

  return (
    <Card
      title={title}
      subtitle={subtitle}
    >
      {options.map((option, index) => (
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
            Âm đã tải lên: {customAlarm.name}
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
  );
}
