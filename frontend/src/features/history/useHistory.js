import { useCallback, useEffect, useState } from "react";
import { createHistoryApi } from "./historyApi";

const emptySummary = {
  total_sessions: 0,
  total_alerts: 0,
  total_monitoring_seconds: 0,
  average_session_seconds: 0,
  alerts_by_day: [],
  alerts_by_hour: [],
};

export function useHistory(apiUrl, token) {
  const [data, setData] = useState({ summary: emptySummary, sessions: [], events: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  const refresh = useCallback(() => setRevision((value) => value + 1), []);

  useEffect(() => {
    if (!token) return undefined;
    let active = true;
    setLoading(true);
    createHistoryApi(apiUrl, token)
      .load()
      .then((result) => {
        if (active) {
          setData(result);
          setError("");
        }
      })
      .catch((cause) => {
        if (active) setError(cause.message || "Không tải được lịch sử.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiUrl, token, revision]);

  return { ...data, loading, error, refresh };
}
