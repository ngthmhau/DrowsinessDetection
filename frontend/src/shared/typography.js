import { C } from "./theme";

// Shared text styles for page headings. Txt selects the matching Inter font weight.
export const pageTypography = {
  title: { color: C.dark, fontSize: 30, lineHeight: 37, fontWeight: "800" },
  subtitle: { color: "#64748b", fontSize: 13, lineHeight: 20, marginTop: 3 },
};

// Block text roles; state colors and contrasting text can override these defaults.
export const blockTypography = {
  title: { color: C.dark, fontSize: 16, lineHeight: 24, fontWeight: "700" },
  section: { color: C.dark, fontSize: 14, lineHeight: 21, fontWeight: "600" },
  body: { color: C.text, fontSize: 14, lineHeight: 21, fontWeight: "400" },
  muted: { color: C.muted, fontSize: 12, lineHeight: 18, fontWeight: "400" },
  label: { color: C.muted, fontSize: 12, lineHeight: 18, fontWeight: "500" },
  caption: { color: C.muted, fontSize: 11, lineHeight: 16, fontWeight: "400" },
  value: { color: C.dark, fontSize: 24, lineHeight: 32, fontWeight: "700" },
  button: { color: "white", fontSize: 13, lineHeight: 20, fontWeight: "700" },
};
