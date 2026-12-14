// Durations are estimates from sampled frames, never proof that a person slept.
export const EYE_CLOSURE_THRESHOLD_MS = 1000;
export const FRAME_SAMPLE_INTERVAL_MS = 500;
export const MAX_SAMPLE_GAP_MS = 2500;
export const MIN_EYE_CONFIDENCE = 0.5;

export function createSessionMetrics(startedAt) {
  let lastSample = null;
  let previousKnown = false;
  let observedMs = 0;
  let episode = null;
  let sequence = 0;
  let revision = 0;
  let completedCount = 0;
  let completedMs = 0;
  let longestMs = 0;
  let finishedAt = null;
  let pausedAt = null;
  let pausedMs = 0;
  let acceptAfter = startedAt;
  const pending = new Map();
  const seconds = (ms) => Math.round(Math.max(0, ms) * 1000) / 1000000;
  const duration = () => episode ? episode.last - episode.start : 0;
  const asEvent = (complete) => ({
    client_event_id: episode.id,
    event_type: "eye_closed",
    confidence: episode.confidence,
    started_offset_seconds: seconds(episode.start - startedAt),
    duration_seconds: seconds(duration()),
    is_complete: complete,
  });
  function closeEpisode() {
    if (episode && duration() >= EYE_CLOSURE_THRESHOLD_MS) {
      pending.set(episode.id, asEvent(true));
      completedCount += 1;
      completedMs += duration();
      longestMs = Math.max(longestMs, duration());
    }
    episode = null;
  }

  function sample(items, now) {
    if (finishedAt !== null || pausedAt !== null || now < acceptAfter || (lastSample !== null && now <= lastSample)) return;
    const confident = items.filter((item) => item.confidence >= MIN_EYE_CONFIDENCE);
    const closed = confident.filter((item) => ["close_eye", "eye_closed"].includes(item.class));
    const known = closed.length > 0 || confident.some((item) => ["open_eye", "eye_open"].includes(item.class));
    const continuous = lastSample !== null && now - lastSample <= MAX_SAMPLE_GAP_MS;
    if (continuous && previousKnown && known) observedMs += now - lastSample;
    if (!continuous || !known || !closed.length) closeEpisode();
    if (closed.length) {
      const confidence = Math.max(...closed.map((item) => item.confidence));
      if (!episode) episode = { id: `eye-${++sequence}`, start: now, last: now, confidence };
      else { episode.last = now; episode.confidence = Math.max(episode.confidence, confidence); }
    }
    lastSample = now;
    previousKnown = known;
  }

  function gap() {
    closeEpisode();
    previousKnown = false;
    lastSample = null;
  }

  function monitoringMilliseconds(now) {
    const end = finishedAt ?? now;
    return Math.max(0, end - startedAt - pausedMs - (pausedAt === null ? 0 : end - pausedAt));
  }

  function pause(now) {
    if (finishedAt !== null || pausedAt !== null) return;
    gap();
    pausedAt = now;
  }

  function resume(now) {
    if (finishedAt !== null || pausedAt === null) return;
    pausedMs += Math.max(0, now - pausedAt);
    pausedAt = null;
    acceptAfter = now;
    gap();
  }

  function snapshot(now) {
    // No extrapolation after the last frame: camera/network gaps stay unknown.
    if (episode && now - episode.last > MAX_SAMPLE_GAP_MS) gap();
    const elapsed = monitoringMilliseconds(now);
    const activeMs = duration() >= EYE_CLOSURE_THRESHOLD_MS ? duration() : 0;
    return {
      revision: ++revision,
      monitoring_seconds: seconds(elapsed),
      elapsed_seconds: seconds((finishedAt ?? now) - startedAt),
      is_paused: finishedAt === null && pausedAt !== null,
      observed_seconds: seconds(Math.min(observedMs, elapsed)),
      unknown_seconds: seconds(Math.max(0, elapsed - observedMs)),
      drowsy_seconds: seconds(completedMs + activeMs),
      longest_drowsy_seconds: seconds(Math.max(longestMs, activeMs)),
      episode_count: completedCount + (activeMs > 0 ? 1 : 0),
      events: [...pending.values(), ...(activeMs > 0 ? [asEvent(false)] : [])],
    };
  }

  function finish(now) {
    if (finishedAt === null) { finishedAt = now; closeEpisode(); }
    return snapshot(finishedAt);
  }

  function acknowledge(events) {
    for (const event of events) {
      const saved = pending.get(event.client_event_id);
      if (event.is_complete && saved?.duration_seconds === event.duration_seconds) pending.delete(event.client_event_id);
    }
  }
  return { sample, gap, snapshot, finish, acknowledge, pause, resume,
    isPaused: () => pausedAt !== null,
    monitoringSeconds: (now) => seconds(monitoringMilliseconds(now)),
  };
}
