export const ALARM_OPTIONS = [
  { id: "classic", label: "Chuông đồng hồ reo", source: require("../../../assets/alert-siren.wav") },
  { id: "soft", label: "Còi báo động", source: require("../../../assets/alert-pulse.wav") },
  { id: "double", label: "Báo động ngắt nhịp", source: require("../../../assets/alert-urgent.wav") },
];

export const BREAK_ALARM_OPTIONS = [
  { id: "classic", label: "Chuông thư giãn", source: require("../../../assets/break-chime.wav") },
  { id: "soft", label: "Giai điệu nhẹ", source: require("../../../assets/break-melody.wav") },
  { id: "double", label: "Âm báo hoàn tất", source: require("../../../assets/break-complete.wav") },
];

// Keep stored IDs compatible while selecting a distinct sound set for each use.
export const DEFAULT_ALARM_ID = ALARM_OPTIONS[0].id;
export function getAlarmOptions(kind = "drowsiness") {
  return kind === "break" ? BREAK_ALARM_OPTIONS : ALARM_OPTIONS;
}
export function getAlarmSource(id, kind = "drowsiness") {
  const options = getAlarmOptions(kind);
  return (options.find(option => option.id === id) || options[0]).source;
}
