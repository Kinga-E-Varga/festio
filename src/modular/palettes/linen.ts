import type { ModularPalette } from "@/types/modular";

/** Deep olive with rosewood and a dusty clay-rose band, on linen surfaces and a warm grey ground. */
export const palette: ModularPalette = {
  id: "linen",
  name: "Linen",
  mood: "subtle",
  scheme: "light",
  colorFamilies: ["green", "brown"],
  colors: {
    surface: "#f0ede4",
    "surface-alt": "#dfdbcc",
    ink: "#282a22",
    "ink-muted": "#585a4f",
    line: "#d1cdbd",
    accent: "#4f5b30",
    "accent-ink": "#f4f2ea",
    "accent-soft": "#d0d5ba",
    secondary: "#7a4d47",
    "secondary-ink": "#f8f1ee",
    "secondary-soft": "#dfcdc6",
    tertiary: "#c4a59b",
    "tertiary-ink": "#2b1b17",
    error: "#a8322a",
  },
  envelope: {
    paper: "#c1af8c",
    liner: "accent",
    string: "#7a604a",
    seal: "liner",
    tag: "surface",
    shadow: "#6f6647",
    ground: "surface-alt",
  },
};
