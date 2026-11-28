import { useEffect, useState } from "react";

export function useBreakTimer() {
  const [breakEnd, setBreakEnd] = useState(0);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!breakEnd) return;
    const id = setInterval(() => {
      const left = Math.max(0, Math.ceil((breakEnd - Date.now()) / 1000));
      setSeconds(left);
      if (!left) setBreakEnd(0);
    }, 1000);
    return () => clearInterval(id);
  }, [breakEnd]);

  function toggleBreak() {
    if (breakEnd) {
      setBreakEnd(0);
      setSeconds(0);
    } else {
      setBreakEnd(Date.now() + 300000);
      setSeconds(300);
    }
  }

  return { seconds, isBreakActive: breakEnd > 0, toggleBreak };
}
