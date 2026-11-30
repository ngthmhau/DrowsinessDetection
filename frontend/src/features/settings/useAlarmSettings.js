import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ALARM_OPTIONS, DEFAULT_ALARM_ID } from "./alarmSounds";
import { isSavedAlarmAvailable } from "./customAlarmFile";

export function useAlarmSettings(kind = "drowsiness") {
  const alarmStorageKey = kind === "break" ? "sleepalert.breakAlarmSound" : "sleepalert.alarmSound";
  const customStorageKey = kind === "break" ? "sleepalert.breakCustomAlarm" : "sleepalert.customAlarm";
  const [alarmId, setAlarmId] = useState(DEFAULT_ALARM_ID);
  const [customAlarm, setCustomAlarm] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      AsyncStorage.getItem(alarmStorageKey),
      AsyncStorage.getItem(customStorageKey),
    ])
      .then(([storedId, storedCustom]) => {
        if (!active) return;
        const custom = storedCustom ? JSON.parse(storedCustom) : null;
        if (isSavedAlarmAvailable(custom)) setCustomAlarm(custom);
        if (ALARM_OPTIONS.some((option) => option.id === storedId)) {
          setAlarmId(storedId);
        } else if (storedId === "custom" && isSavedAlarmAvailable(custom)) {
          setAlarmId("custom");
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [alarmStorageKey, customStorageKey]);

  function changeAlarm(id) {
    setAlarmId(id);
    AsyncStorage.setItem(alarmStorageKey, id).catch(() => {});
  }

  async function saveCustomAlarm(alarm) {
    await AsyncStorage.setItem(customStorageKey, JSON.stringify(alarm));
    await AsyncStorage.setItem(alarmStorageKey, "custom");
    setCustomAlarm(alarm);
    setAlarmId("custom");
  }

  return { alarmId, customAlarm, changeAlarm, saveCustomAlarm };
}
