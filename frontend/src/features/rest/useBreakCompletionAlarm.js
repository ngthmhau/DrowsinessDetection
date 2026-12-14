import { useCallback, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { getAlarmSource } from "../settings/alarmSounds";

export function useBreakCompletionAlarm(status, alarmId, customAlarm) {
  const source = alarmId === "custom" && customAlarm?.uri
    ? customAlarm.uri
    : getAlarmSource(alarmId, "break");
  const player = useAudioPlayer(source);
  const playback = useAudioPlayerStatus(player);
  const played = useRef(false);
  const prepareTimer = useRef(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }, []);

  const prepareSound = useCallback(() => {
    if (Platform.OS !== "web") return;
    // Start this media element during the user's click before delayed playback.
    clearTimeout(prepareTimer.current);
    player.volume = 0;
    player.loop = false;
    player.play();
    prepareTimer.current = setTimeout(() => {
      prepareTimer.current = null;
      player.pause();
      player.volume = 1;
      void player.seekTo(0).catch(() => {});
    }, 150);
  }, [player]);

  useEffect(() => {
    if (status !== "completed") {
      played.current = false;
      setError("");
      if (status !== "running" || !prepareTimer.current) {
        clearTimeout(prepareTimer.current);
        prepareTimer.current = null;
        player.pause();
      }
      return undefined;
    }
    clearTimeout(prepareTimer.current);
    prepareTimer.current = null;
    if (played.current || !playback.isLoaded) return undefined;
    played.current = true;
    let active = true;
    player.loop = false;
    player.volume = 1;
    player.muted = false;
    player.seekTo(0)
      .then(() => { if (active) player.play(); })
      .catch(() => {
        if (active) setError("Không phát được âm báo kết thúc nghỉ. Hãy kiểm tra âm lượng và thử phát lại.");
      });
    return () => { active = false; };
  }, [status, playback.isLoaded, player]);

  useEffect(() => {
    if (status === "completed" && playback.error) {
      setError("Không phát được âm báo kết thúc nghỉ. Hãy cho phép âm thanh trong trình duyệt hoặc chọn file khác trong Cài đặt.");
    }
  }, [status, playback.error]);

  useEffect(() => () => {
    clearTimeout(prepareTimer.current);
    player.pause();
  }, [player]);

  const replay = useCallback(() => {
    setError("");
    player.pause();
    player.loop = false;
    player.volume = 1;
    player.muted = false;
    player.seekTo(0)
      .then(() => player.play())
      .catch(() => setError("Không phát được âm báo. Hãy kiểm tra âm lượng hoặc chọn file khác."));
  }, [player]);

  return { prepareSound, error, replay };
}
