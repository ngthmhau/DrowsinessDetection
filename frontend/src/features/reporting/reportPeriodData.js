const DAY = 86400000;
const dateKey = date => date.toISOString().slice(0, 10);
export function vietnamToday(now = new Date()) {
  return dateKey(new Date(now.getTime() + 7 * 3600000));
}
export function presetRange(preset, now = new Date()) {
  const end = vietnamToday(now);
  return { start: preset === "all" ? null : dateKey(new Date(Date.parse(end + "T00:00:00Z") - (Number(preset) - 1) * DAY)), end };
}
export function parseReportDate(value) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (!match) return null;
  const key = `${match[3]}-${match[2]}-${match[1]}`;
  const date = new Date(key + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && dateKey(date) === key ? key : null;
}
export function displayReportDate(key) {
  return key ? key.split("-").reverse().join("/") : "";
}
export function modeDistribution(rows = []) {
  const total = rows.reduce((sum, row) => sum + Math.max(0, Number(row.count) || 0), 0);
  return ["driving", "study", null].map(id => ({ id,
    count: rows.filter(row => id === null ? !["driving", "study"].includes(row._id) : row._id === id)
      .reduce((sum, row) => sum + Math.max(0, Number(row.count) || 0), 0),
  })).map(row => ({ ...row, percent: total ? row.count / total * 100 : 0 }));
}
