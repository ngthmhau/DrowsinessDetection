const DAY = 86400000;
const countValue = (value) => Math.max(0, Number(value) || 0);

// Server day/hour aggregations use UTC. Do not re-group these as local dates.
export function buildReport(summary = {}, now = new Date()) {
  const data = summary || {};
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const daily = new Map();
  for (const row of data.alerts_by_day || []) daily.set(row._id, (daily.get(row._id) || 0) + countValue(row.count));
  let currentWeek = 0, previousWeek = 0;
  for (let ago = 0; ago < 14; ago++) {
    const key = new Date(today - ago * DAY).toISOString().slice(0, 10);
    if (ago < 7) currentWeek += daily.get(key) || 0;
    else previousWeek += daily.get(key) || 0;
  }
  const hours = Array.from({ length: 24 }, (_, hour) => ({ hour, count: 0 }));
  for (const row of data.alerts_by_hour || []) {
    if (Number.isInteger(row._id) && row._id >= 0 && row._id < 24) hours[row._id].count += countValue(row.count);
  }
  const peak = Math.max(...hours.map(row => row.count));
  const totalSessions = countValue(data.total_sessions), totalAlerts = countValue(data.total_alerts);
  return {
    totalSessions, totalAlerts, empty: totalSessions === 0 && totalAlerts === 0,
    currentWeek, previousWeek, change: currentWeek - previousWeek, hours,
    peakHours: peak ? hours.filter(row => row.count === peak).map(row => row.hour) : [],
  };
}
