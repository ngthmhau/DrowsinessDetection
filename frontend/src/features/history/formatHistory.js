export function formatDuration(totalSeconds = 0, locale = "vi-VN") {
  const seconds = Math.max(0, Number(totalSeconds) || 0);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (locale.startsWith("vi")) return hours ? `${hours} giờ ${minutes} phút` : `${minutes} phút`;
  if (hours) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export function formatPreciseDuration(value, locale = "vi-VN") {
  if (value == null || !Number.isFinite(Number(value))) return "—";
  const total = Math.round(Math.max(0, Number(value)) * 10) / 10;
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = Math.round((total % 60) * 10) / 10;
  const vi = locale.startsWith("vi");
  const parts = [];
  if (hours) parts.push(`${hours} ${vi ? "giờ" : "h"}`);
  if (minutes) parts.push(`${minutes} ${vi ? "phút" : "min"}`);
  if (seconds || !parts.length) parts.push(`${seconds.toLocaleString(locale, { maximumFractionDigits: 1 })} ${vi ? "giây" : "s"}`);
  return parts.join(" ");
}

export function formatTimestamp(value, locale = "vi-VN") {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(locale, {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
