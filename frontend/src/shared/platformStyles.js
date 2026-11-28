// Styles and layout used by the Android and iOS app.
// Keep phone changes in App.js. Web-only overrides live in platformStyles.web.js.
export function applyPlatformStyles(baseStyles) {
  return baseStyles;
}

export function getLayout(width) {
  const wide = width >= 900;
  return {
    wide,
    kpiWidth: wide ? "24%" : "48%",
    mainColumnFlex: 2,
    sideColumnFlex: 1,
  };
}
