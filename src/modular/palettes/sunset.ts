import type { ModularPalette } from "@/types/modular";

/** Periwinkle with coral and a muted gold band, on deep navy surfaces and a warm grey ground. */
export const palette: ModularPalette = {
  id: "sunset",
  name: "Sunset",
  mood: "vivid",
  scheme: "dark",
  colorFamilies: ["purple", "orange"],
  colors: {
    surface: "#0a1c24",
    "surface-alt": "#172a37",
    ink: "#f5ece0",
    "ink-muted": "rgb(168, 176, 191)",
    line: "#2a4252",
    accent: "#9a97d6",
    "accent-ink": "#191827",
    "accent-soft": "#33365b",
    secondary: "#d97b6c",
    "secondary-ink": "#25120d",
    "secondary-soft": "#331b27",
    tertiary: "#d9b16d",
    "tertiary-ink": "#2b2112",
    error: "#ef6f6c",
  },
  envelope: {
    paper: "#c88564",
    liner: "#1b333d",
    string: "#704c34",
    seal: "liner",
    tag: "#f5ece0",
    shadow: "#8b5130",
    ground: "#e9dacb",
  },
};
