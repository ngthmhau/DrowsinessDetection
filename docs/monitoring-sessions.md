# Monitoring session measurements

A session starts after the user requests monitoring and grants camera permission. Stop ends that session; Start creates another. Changing mode also starts another session. Choosing Rest from the drowsiness alert pauses the current session and turns off the camera. Continue returns to the same mode and session. Leaving Rest for a different page completes the paused session. While actively monitoring, moving the app to the background or hiding the browser tab marks it interrupted. During an intentional rest break, backgrounding does not complete the session.

New sessions store the mode, start/end timestamps, total monitoring duration, observed duration, unknown duration, drowsy episode count, total drowsy duration and longest episode. Older sessions keep their existing counts and display missing duration measurements explicitly.

## Measurement rules

- Durations use a monotonic clock and frame capture timestamps. Intentional rest time is excluded from monitoring and unknown duration. Episode offsets retain wall-clock elapsed time so events after a break keep their correct timestamps. Closed-eye continuity always ends at the break.
- Only eye detections at confidence 0.5 or above are considered known samples.
- A continuous closed-eye episode must reach 2 seconds. Once qualified, its duration includes those first 2 seconds.
- Consecutive samples more than 2.5 seconds apart break continuity. Missing eye detections and failed requests also break continuity.
- Episode duration ends at the last closed-eye sample. It is not extrapolated until the next response.
- Time between consecutive known eye samples is observed time. Remaining monitoring time is unknown; it is not counted as awake or asleep.
- These measurements estimate signs of drowsiness from sampled frames; they do not confirm actual sleep.

## Persistence and compatibility

The frontend posts a checkpoint every 10 seconds and a final checkpoint when monitoring stops. Event IDs are unique within each session, so retries update the same episode. Increasing revision numbers prevent a delayed checkpoint from replacing newer totals. Pending completed episodes remain queued until successfully acknowledged.

If the process is killed or the device loses connectivity, the final checkpoint might not arrive. After 60 seconds without a heartbeat, reading history marks an actively monitoring session interrupted at its last saved checkpoint. Intentionally paused sessions are exempt so a long break can resume; starting another session closes any abandoned one. Closing/reloading the app loses the in-memory continuation; that is not persistent cross-device resume. Unsynced measurements can be lost. No monitoring time is invented after the last checkpoint.

The backend still accepts old start/stop/event requests. Install the updated backend before using the updated frontend. Existing APKs and deployed web bundles do not automatically receive these source changes.

## Verification

From `frontend`: `node --test tests/language.test.mjs tests/session-metrics.test.mjs tests/session-lifecycle.test.mjs`.

From `backend`, with backend dependencies installed: `python -m unittest test_history_metrics -v`.

Backend tests use mocks and a separate FastAPI test app, without accessing MongoDB.
