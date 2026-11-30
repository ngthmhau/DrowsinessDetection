import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";

const DURATIONS = [5, 10, 15, 20];

export function useBreakTimer() {
  const [durationMinutes, setDurationMinutes] = useState(10);
  const [totalSeconds, setTotalSeconds] = useState(600);
  const [seconds, setSeconds] = useState(600);
  const [breakEnd, setBreakEnd] = useState(0);
  const [status, setStatus] = useState("idle");

  useEffect(() => {
    if (!breakEnd) return undefined;
    const update = () => {
      const left = Math.max(0, Math.ceil((breakEnd - Date.now()) / 1000));
      setSeconds(left);
      if (!left) {
        setBreakEnd(0);
        setStatus("completed");
      }
    };
    update();
    const timer = setInterval(update, 500);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") update();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [breakEnd]);

  const selectDuration = useCallback((minutes) => {
    if (!DURATIONS.includes(minutes) || status === "running" || status === "paused") return;
    setDurationMinutes(minutes);
    setTotalSeconds(minutes * 60);
    setSeconds(minutes * 60);
    setStatus("idle");
  }, [status]);

  const startBreak = useCallback((minutes = durationMinutes) => {
    if (!DURATIONS.includes(minutes)) return;
    setDurationMinutes(minutes);
    setTotalSeconds(minutes * 60);
    setSeconds(minutes * 60);
    setBreakEnd(Date.now() + minutes * 60000);
    setStatus("running");
  }, [durationMinutes]);

  const stopBreak = useCallback(() => {
    setBreakEnd(0);
    setSeconds(durationMinutes * 60);
    setTotalSeconds(durationMinutes * 60);
    setStatus("idle");
  }, [durationMinutes]);

  const pauseBreak = useCallback(() => {
    if (status !== "running") return;
    const left = Math.max(0, Math.ceil((breakEnd - Date.now()) / 1000));
    setSeconds(left);
    setBreakEnd(0);
    setStatus(left ? "paused" : "completed");
  }, [breakEnd, status]);

  const resumeBreak = useCallback(() => {
    if (status !== "paused" || seconds <= 0) return;
    setBreakEnd(Date.now() + seconds * 1000);
    setStatus("running");
  }, [seconds, status]);

  const extendBreak = useCallback(() => {
    if (status === "running") {
      const remaining = Math.max(0, Math.ceil((breakEnd - Date.now()) / 1000));
      setSeconds(remaining + 300);
      setTotalSeconds((total) => total + 300);
      setBreakEnd(Math.max(Date.now(), breakEnd) + 300000);
    } else if (status === "paused") {
      setSeconds((remaining) => remaining + 300);
      setTotalSeconds((total) => total + 300);
    } else {
      startBreak(5);
    }
  }, [breakEnd, status, startBreak]);

  // Dashboard keeps its existing five-minute microbreak action.
  const toggleBreak = useCallback(() => {
    if (status === "running" || status === "paused") stopBreak();
    else startBreak(5);
  }, [status, stopBreak, startBreak]);

  return {
    seconds, totalSeconds, durationMinutes, status,
    isBreakActive: status === "running",
    selectDuration, startBreak, stopBreak, pauseBreak, resumeBreak, extendBreak,
    toggleBreak,
  };
}
