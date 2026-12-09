import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    // The page tests' second copy of the app:
    ".next-test/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // The Cloud Functions' bundle, built from src/.
    "functions/lib/**",
    // Archived features, not part of the app.
    "archived/**",
    // Specs, plans and design prototypes, not part of the app.
    "context/**",
  ]),
]);

export default eslintConfig;
