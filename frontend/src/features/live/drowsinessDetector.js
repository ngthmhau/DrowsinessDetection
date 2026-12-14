
const THRESHOLDS = {
  eye_closed: EYE_CLOSURE_THRESHOLD_MS,
//   yawn: 2000,
//   head_dropped: 3000,
};

import { MIN_EYE_CONFIDENCE as MIN_CONFIDENCE, MAX_SAMPLE_GAP_MS, EYE_CLOSURE_THRESHOLD_MS } from "./sessionMetrics.js";
const MAX_MISSING_MS = 350;
// Expo samples arrive about every 500 ms, and inference can take longer.
// A detected eye-closed frame must not reset the timer just because it arrived
// after the web detector's original 350 ms frame cadence.


export function createDrowsinessDetector() {
  const timers = {};

  for (const label of Object.keys(THRESHOLDS)) {
    timers[label] = {
      start: null,
      lastSeen: null,
    };
  }

  function update(detections, now = performance.now()) {
    const detected = new Set(
      detections
        .filter((item) => item.confidence >= MIN_CONFIDENCE)
        .map((item) => (item.class === "close_eye" ? "eye_closed" : item.class))
    );

    const warnings = [];
    const durations = {};

    for (const [label, threshold] of Object.entries(THRESHOLDS)) {
      const timer = timers[label];

      if (detected.has(label)) {
        if (
          timer.start === null ||
          (timer.lastSeen !== null &&
            now - timer.lastSeen > MAX_SAMPLE_GAP_MS)
        ) {
          timer.start = now;
        }

        timer.lastSeen = now;
      } else if (
        timer.lastSeen === null ||
        now - timer.lastSeen > MAX_MISSING_MS
      ) {
        timer.start = null;
        timer.lastSeen = null;
      }

      const duration =
        timer.start === null ? 0 : now - timer.start;

      durations[label] = Math.round(duration / 1000);

      if (
        detected.has(label) &&
        duration >= threshold
      ) {
        warnings.push(label);
      }
    }

    return {
      isDrowsy: warnings.length > 0,
      warnings,
      durations,
    };
  }

  function reset() {
    for (const timer of Object.values(timers)) {
      timer.start = null;
      timer.lastSeen = null;
    }
  }

  return { update, reset };
}
