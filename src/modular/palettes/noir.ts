import type { ModularPalette } from "@/types/modular";

/** Champagne gold with dusty steel blue and a deep slate blue band, on near-black surfaces and a warm stone ground. */
export const palette: ModularPalette = {
  id: "noir",
  name: "Noir",
  mood: "subtle",
  scheme: "dark",
  colorFamilies: ["gold", "blue"],
  colors: {
    surface: "#14161a",
    "surface-alt": "#22252b",
    ink: "#f0ebe1",
    "ink-muted": "#abaaa1",
    line: "#383c44",
    accent: "#c8a86b",
    "accent-ink": "#14161a",
    "accent-soft": "#3a3326",
    secondary: "#8ea2b6",
    "secondary-ink": "#14161a",
    "secondary-soft": "#28313c",
    tertiary: "#35475b",
    "tertiary-ink": "#ece5d6",
    error: "#f08a7e",
  },
  envelope: {
    paper: "#c7ad7b",
    liner: "tertiary",
    string: "#71604a",
    seal: "liner",
    tag: "ink",
    shadow: "#837454",
    ground: "#eae2cf",
  },
};
