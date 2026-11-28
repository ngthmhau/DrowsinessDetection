// WEB-ONLY styles. Edit the values here to change the Expo website without
// changing the Android/iPhone app. Unlisted styles inherit from shared/styles.js.
const webOverrides = {
  sidebar: { width: 225 },
  content: { maxWidth: 1200, padding: 18 },
  card: { padding: 18 },
  kpi: { minHeight: 130, padding: 15 },
  chart: { height: 170 },
  bar: { width: "65%", maxWidth: 44 },
  peakBars: { height: 105 },
  focus: { width: 140, height: 140, borderRadius: 70 },
  // A wide preview avoids the tight crop caused by the old fixed-height box.
  cameraBox: {
    height: undefined,
    aspectRatio: 16 / 9,
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
  },
  button: { paddingVertical: 11, paddingHorizontal: 13 },
};

export function applyPlatformStyles(baseStyles) {
  return Object.fromEntries(
    Object.entries(baseStyles).map(([name, style]) => [
      name,
      { ...style, ...webOverrides[name] },
    ]),
  );
}

export function getLayout(width) {
  const wide = width >= 900; // Web sidebar and two-column layout breakpoint.
  return {
    wide,
    kpiWidth: wide ? "24%" : "48%",
    mainColumnFlex: 2, // Main charts column width ratio.
    sideColumnFlex: 1, // Sentinel / focus / break column width ratio.
  };
}
