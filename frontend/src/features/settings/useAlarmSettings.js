import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ALARM_OPTIONS, DEFAULT_ALARM_ID } from "./alarmSounds";
import { isSavedAlarmAvailable } from "./customAlarmFile";

const ALARM_STORAGE_KEY = "sleepalert.alarmSound";
const CUSTOM_ALARM_STORAGE_KEY = "sleepalert.customAlarm";

export function useAlarmSettings() {
  const [alarmId, setAlarmId] = useState(DEFAULT_ALARM_ID);
  const [customAlarm, setCustomAlarm] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      AsyncStorage.getItem(ALARM_STORAGE_KEY),
      AsyncStorage.getItem(CUSTOM_ALARM_STORAGE_KEY),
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
  }, []);

  function changeAlarm(id) {
    setAlarmId(id);
    AsyncStorage.setItem(ALARM_STORAGE_KEY, id).catch(() => {});
  }

  async function saveCustomAlarm(alarm) {
    await AsyncStorage.setItem(CUSTOM_ALARM_STORAGE_KEY, JSON.stringify(alarm));
    await AsyncStorage.setItem(ALARM_STORAGE_KEY, "custom");
    setCustomAlarm(alarm);
    setAlarmId("custom");
  }

  return { alarmId, customAlarm, changeAlarm, saveCustomAlarm };
}
