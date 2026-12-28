/**
 * Runs `fit` each time fonts finish loading; the return stops it. Not
 * `document.fonts.ready`: that can answer before the letters just drawn
 * (Romanian's, Hungarian's) have started loading, and never again.
 */
export function onFontsLoaded(fit: () => void): () => void {
  document.fonts.addEventListener("loadingdone", fit);
  return () => document.fonts.removeEventListener("loadingdone", fit);
}
