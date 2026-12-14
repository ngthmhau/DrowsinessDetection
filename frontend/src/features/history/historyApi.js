// FastAPI validation details can be strings, objects, or lists of field errors.
// Extract readable messages instead of coercing an object to "[object Object]".
export function formatHistoryApiError(detail, status) {
  function message(value) {
    if (typeof value === "string") return value.trim();
    if (Array.isArray(value)) return value.map(message).filter(Boolean).join("; ");
    if (!value || typeof value !== "object") return "";
    const text = message(value.msg || value.message || value.detail);
    if (!text) return "";
    const field = Array.isArray(value.loc) ? value.loc.filter(part => part !== "body").join(".") : "";
    return field ? field + ": " + text : text;
  }
  const text = message(detail);
  return text ? "History API " + status + ": " + text : "History API " + status;
}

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
    throw new Error(formatHistoryApiError(body.detail, response.status));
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
