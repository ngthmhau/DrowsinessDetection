export const ALARM_OPTIONS = [
  {
    id: "classic",
    label: "Bíp mặc định",
    source: require("../../../assets/alarm.wav"),
  },
  { id: "soft", label: "Bíp nhẹ", source: require("../../../assets/alarm-soft.wav") },
  {
    id: "double",
    label: "Bíp đôi",
    source: require("../../../assets/alarm-double.wav"),
  },
];

export const DEFAULT_ALARM_ID = ALARM_OPTIONS[0].id;

export function getAlarmSource(id) {
  return (ALARM_OPTIONS.find((option) => option.id === id) || ALARM_OPTIONS[0])
    .source;
}
