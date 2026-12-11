import type { ModularPalette } from "@/types/modular";

/** Muted slate blue with clay and a sage band, on stone surfaces and a warm grey ground. */
export const palette: ModularPalette = {
  id: "flint",
  name: "Flint",
  mood: "subtle",
  scheme: "light",
  colorFamilies: ["blue", "brown"],
  colors: {
    surface: "#efece5",
    "surface-alt": "#dfd9cd",
    ink: "#252b33",
    "ink-muted": "#4f535a",
    line: "#cbc4b6",
    accent: "#455669",
    "accent-ink": "#f4f2ec",
    "accent-soft": "#c4cfdb",
    secondary: "#7c4632",
    "secondary-ink": "#fbf3ee",
    "secondary-soft": "#e6c4b5",
    tertiary: "#b9c4a6",
    "tertiary-ink": "#222b18",
    error: "#b3261e",
  },
  envelope: {
    paper: "#c0ae8a",
    liner: "accent",
    string: "#766251",
    seal: "liner",
    tag: "surface",
    shadow: "#88785b",
    ground: "surface-alt",
  },
};
