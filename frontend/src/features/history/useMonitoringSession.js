import { useEffect, useRef } from "react";
import { AppState, Platform } from "react-native";
import { createHistoryApi } from "./historyApi";
import { createSessionMetrics } from "../live/sessionMetrics";

// Session ownership stays above the camera screen so a rest break can pause
// observation without ending the saved session. Explicit stop still ends it.
export function useMonitoringSession({ running, paused = false, monitoringMode, apiUrl, token, onHistoryChange, onError, onInterrupt }) {
  const enabled = running || paused;
  const current = useRef(null);
  const lifecycle = useRef(Promise.resolve());
  const callbacks = useRef({ onHistoryChange, onError, onInterrupt });
  callbacks.current = { onHistoryChange, onError, onInterrupt };

  useEffect(() => {
    if (!enabled || !token) return undefined;
    const metrics = createSessionMetrics(performance.now());
    const api = createHistoryApi(apiUrl, token);
    const state = { metrics, closed: false, queue: Promise.resolve(), session: null };
    current.current = state;
    // Retrying creation after a timeout could leave an unknown active session.
    // Keep a single creation request; the backend expires unreported sessions.
    const started = lifecycle.current.catch(() => {}).then(() => api.startSession(monitoringMode))
      .then((session) => { state.session = session; return session; });
    started.catch(() => {});

    function save(snapshot, final = false, reason = "completed") {
      state.queue = state.queue.catch(() => {}).then(async () => {
        const session = await started;
        const chunks = [];
        for (let i = 0; i < snapshot.events.length; i += 100) chunks.push(snapshot.events.slice(i, i + 100));
        if (!chunks.length) chunks.push([]);
        // A batch is acknowledged only when every event was accepted. Retrying
        // after a partial save is safe because events have per-session IDs.
        for (const events of chunks) await api.saveProgress(session.id, { ...snapshot, events });
        metrics.acknowledge(snapshot.events);
        if (final) await api.stopSession(session.id, { ...snapshot, events: [], status: reason });
        callbacks.current.onHistoryChange?.();
        if (!state.closed) callbacks.current.onError?.("");
      }).catch((cause) => callbacks.current.onError?.(`Không lưu được thống kê phiên: ${cause.message}`));
      return state.queue;
    }

    function finish(reason) {
      if (state.closed) return;
      state.closed = true;
      lifecycle.current = save(metrics.finish(performance.now()), true, reason);
      if (current.current === state) current.current = null;
    }
    state.finish = finish;
    state.pause = () => {
      if (state.closed || metrics.isPaused()) return;
      metrics.pause(performance.now());
      save(metrics.snapshot(performance.now()));
    };
    state.resume = () => {
      if (state.closed || !metrics.isPaused()) return;
      metrics.resume(performance.now());
      save(metrics.snapshot(performance.now()));
    };
    const timer = setInterval(() => { if (!state.closed) save(metrics.snapshot(performance.now())); }, 10000);
    // The first checkpoint marks this as a measured session even without alerts.
    save(metrics.snapshot(performance.now()));
    // Switching browser tabs keeps the camera request and the same session alive.
    // Actual frame gaps remain unknown time in sessionMetrics, never inferred sleep.
    const subscription = Platform.OS !== "web" ? AppState.addEventListener("change", (next) => {
      if (next !== "active" && !metrics.isPaused()) { finish("interrupted"); callbacks.current.onInterrupt?.(); }
    }) : null;
    const checkpoint = () => {
      if (!state.closed) save(metrics.snapshot(performance.now()));
    };
    if (Platform.OS === "web" && typeof document !== "undefined") document.addEventListener("visibilitychange", checkpoint);
    return () => {
      clearInterval(timer);
      subscription?.remove();
      if (Platform.OS === "web" && typeof document !== "undefined") document.removeEventListener("visibilitychange", checkpoint);
      finish("completed");
    };
  }, [enabled, monitoringMode, apiUrl, token]);

  useEffect(() => {
    if (paused) current.current?.pause();
    else if (running) current.current?.resume();
  }, [paused, running, monitoringMode, apiUrl, token]);

  return {
    sample: (items, capturedAt) => current.current?.metrics.sample(items, capturedAt),
    gap: () => current.current?.metrics.gap(),
    interrupt: () => current.current?.finish("interrupted"),
    pause: () => current.current?.pause(),
    monitoringSeconds: () => current.current?.metrics.monitoringSeconds(performance.now()) ?? 0,
  };
}
