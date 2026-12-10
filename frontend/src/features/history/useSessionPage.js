import { useEffect, useState } from "react";
import { createHistoryApi } from "./historyApi";

export function useSessionPage(apiUrl, token, refreshKey) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const identity = `${apiUrl}\n${token}`;
  const query = `${identity}\n${page}\n${pageSize}`;
  useEffect(() => {
    if (!token) { setResult(null); return undefined; }
    let active = true;
    setLoading(true);
    setError("");
    createHistoryApi(apiUrl, token).loadSessionPage(page, pageSize)
      .then(data => {
        if (!active) return;
        const lastPage = Math.max(1, Math.ceil(data.total / pageSize));
        setResult({ ...data, identity, query });
        if (page > lastPage) setPage(lastPage);
      })
      .catch(cause => { if (active) setError(cause.message || "Không tải được lịch sử."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [apiUrl, token, page, pageSize, refreshKey, retry]);
  const sameAccount = result?.identity === identity;
  const matches = result?.query === query;
  return {
    page, pageSize, total: sameAccount ? result.total : 0,
    sessions: matches ? result.items : [], loading: Boolean(token) && (loading || (!matches && !error)), error,
    onPageChange: next => setPage(Math.max(1, next)),
    onPageSizeChange: size => {
      if (![10, 20, 50].includes(size)) return;
      setPage(1); setPageSize(size);
    },
    retry: () => setRetry(value => value + 1),
  };
}
