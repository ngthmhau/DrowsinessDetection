export function formatDashboardDuration(value, locale = "vi-VN") {
  const seconds = Number(value);
  const minutes = Number.isFinite(seconds) ? Math.floor(Math.max(0, seconds) / 60) : 0;
  const hours = Math.floor(minutes / 60);
  const unit = locale.startsWith("vi") ? "p" : "m";
  return hours ? `${hours}h ${minutes % 60}${unit}` : `${minutes}${unit}`;
}

// The API groups events by UTC hour. Display the peak in Vietnam time (UTC+7).
export function getDashboardPeak(records = []) {
  const counts = getDashboardHourlySeries(records).map(row => row.count);
  const peakCount = Math.max(...counts);
  if (!peakCount) return { count: 0, utcLabel: null, localLabel: null };
  const hour = counts.indexOf(peakCount);
  const label = value => `${String(value).padStart(2, "0")}:00`;
  return { count: peakCount, utcLabel: label(hour), localLabel: label((hour + 7) % 24) };
}

export function getDashboardHourlySeries(records = []) {
  const counts = Array(24).fill(0);
  for (const { _id: hour, count } of records) {
    if (Number.isInteger(hour) && hour >= 0 && hour < 24 && Number.isFinite(Number(count))) {
      counts[hour] += Math.max(0, Number(count));
    }
  }
  const label = hour => `${String(hour % 24).padStart(2, "0")}:00`;
  return counts.map((count, hour) => ({
    hour, count,
    utcRange: `${label(hour)} – ${label(hour + 1)}`,
    localRange: `${label(hour + 7)} – ${label(hour + 8)}`,
  }));
}

export function getHourlyAxis(maxCount) {
  const maximum = Number.isFinite(maxCount) ? Math.max(1, maxCount) : 1;
  const rawStep = maximum / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const factor = [1, 2, 2.5, 4, 5, 10].find(value => value >= rawStep / magnitude);
  const step = Math.max(1, Math.ceil(factor * magnitude));
  return { max: step * 4, ticks: [4, 3, 2, 1, 0].map(value => value * step) };
}

export function getVietnamHourlySeries(records = []) {
  return getDashboardHourlySeries(records)
    .map(row => ({ ...row, utcHour: row.hour, hour: (row.hour + 7) % 24 }))
    .sort((left, right) => left.hour - right.hour);
}
export function getMonitoringSummaryStats(summary = {}, locale = "vi-VN") {
  const data = summary || {};
  const duration = value => formatDashboardDuration(value, locale).replace(/ /g, "");
  return [
    { label: "Tổng thời gian", value: duration(data.total_monitoring_seconds), note: "Giám sát" },
    { label: "Cảnh báo", value: String(data.total_alerts || 0), note: "Sự kiện đã lưu" },
    { label: "Phiên giám sát", value: String(data.total_sessions || 0), note: "Đã lưu" },
    { label: "Thời lượng TB", value: duration(data.average_session_seconds), note: "Mỗi phiên" },
  ];
}
