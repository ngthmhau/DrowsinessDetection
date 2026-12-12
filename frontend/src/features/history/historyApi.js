const request = async (baseUrl, token, path, method = "GET", payload) => {
  const base = baseUrl?.trim().replace(/\/+$/, "");
  if (!base) throw new Error("Backend URL is not configured.");
  let response;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    response = await fetch(`${base}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(payload ? { "Content-Type": "application/json" } : {}),
      },
      ...(payload ? { body: JSON.stringify(payload) } : {}),
      signal: controller.signal,
    });
  } catch (cause) {
    if (cause?.name === "AbortError") {
      throw new Error("Backend phản hồi quá 15 giây. Kiểm tra MongoDB hoặc tải lại lịch sử sau.");
    }
    throw new Error(
      `Trình duyệt không kết nối được ${base}${path}. Kiểm tra Backend, địa chỉ API và CORS cho địa chỉ web đang mở.`,
    );
  } finally {
    clearTimeout(timeout);
  }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body.detail || `History API ${response.status}`);
  }
  return body;
};

export function createHistoryApi(baseUrl, token) {
  return {
    startSession: (monitoringMode) => request(baseUrl, token, "/history/sessions", "POST", { monitoring_mode: monitoringMode, metrics_version: 1 }),
    stopSession: (sessionId, payload = {}) => request(baseUrl, token, `/history/sessions/${sessionId}/stop`, "POST", payload),
    saveProgress: (sessionId, payload) => request(baseUrl, token, `/history/sessions/${sessionId}/progress`, "POST", payload),
    recordEvent: (sessionId, payload) => request(baseUrl, token, `/history/sessions/${sessionId}/events`, "POST", payload),
    loadSessionPage: (page, pageSize) => request(baseUrl, token, `/history/sessions/page?page=${page}&page_size=${pageSize}`),
    loadReport: (start, end) => request(baseUrl, token, `/history/report?end_date=${encodeURIComponent(end)}${start ? "&start_date=" + encodeURIComponent(start) : ""}`),
    load: async () => {
      const [summary, sessions, events] = await Promise.all([
        request(baseUrl, token, "/history/summary"),
        request(baseUrl, token, "/history/sessions?limit=50"),
        request(baseUrl, token, "/history/events?limit=100"),
      ]);
      return { summary, sessions, events };
    },
  };
}
