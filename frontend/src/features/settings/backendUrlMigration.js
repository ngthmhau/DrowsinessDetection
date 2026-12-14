// Only migrate the retired SleepAlert host when installing a release update.
// Preserve user-entered custom servers and Expo Go/local development settings.
export function shouldMigrateBackendUrl(saved, suggested, platform, dev) {
  if (dev || platform === "web" || !saved || !suggested) return false;
  try {
    const previous = new URL(saved);
    const next = new URL(suggested);
    return previous.hostname === "sleepalert.13-55-206-245.sslip.io" &&
      next.protocol === "https:" && previous.hostname !== next.hostname;
  } catch {
    return false;
  }
}
