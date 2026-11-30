const jsonRequest = async (baseUrl, path, payload, token) => {
  const normalizedUrl = baseUrl?.trim().replace(/\/+$/, "");
  if (!normalizedUrl) throw new Error("Hãy nhập địa chỉ Backend trong phần Kết nối API.");

  let response;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    response = await fetch(`${normalizedUrl}${path}`, {
      method: payload ? "POST" : "GET",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(payload ? { body: JSON.stringify(payload) } : {}),
    });
  } catch (cause) {
    if (cause.name === "AbortError") {
      throw new Error("Backend phản hồi quá lâu. Hãy kiểm tra terminal Backend và kết nối MongoDB.");
    }
    throw new Error(`Không kết nối được Backend tại ${normalizedUrl}. Kiểm tra địa chỉ API và terminal Backend.`);
  } finally {
    clearTimeout(timeout);
  }

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = body.detail;
    const message = Array.isArray(detail)
      ? detail.map((item) => item.msg).join(" · ")
      : detail;
    const fallback = response.status >= 500
      ? "Backend đang gặp lỗi. Hãy kiểm tra terminal Backend và thử lại."
      : "Yêu cầu không thành công. Vui lòng thử lại.";
    const error = new Error(message || fallback);
    error.status = response.status;
    throw error;
  }
  return body;
};

export const authApi = {
  register: (baseUrl, payload) => jsonRequest(baseUrl, "/auth/register", payload),
  login: (baseUrl, payload) => jsonRequest(baseUrl, "/auth/login", payload),
  me: (baseUrl, token) => jsonRequest(baseUrl, "/auth/me", null, token),
};

