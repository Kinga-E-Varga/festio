/** A mask that is one SVG file. */
const SVG_MASK = /^url\("?([^")]+\.svg)"?\)$/;
const NOTHING = "rgba(0, 0, 0, 0)";

interface Layer {
  element: HTMLElement;
  side: "before" | "after";
  file: string;
  fill: string;
  /** Its place in the element, as inline style. */
  place: string;
}

/**
 * Turns every drawing painted through a mask (`::before`, `::after`: the
 * invitation's drawings and flowers) into the drawing itself, plain shapes in
 * the same place and colour. In a PDF a mask leaves a faint line at its edge.
 * A layer already turned is left alone.
 */
export async function plainShapes(root: HTMLElement): Promise<void> {
  const layers = [...root.querySelectorAll<HTMLElement>("*")].flatMap(
    (element) =>
      (["before", "after"] as const).flatMap((side) => layerOf(element, side)),
  );
  const drawn = await Promise.all(
    layers.map(async (layer) => ({ layer, drawing: await drawingOf(layer) })),
  );
  for (const { layer, drawing } of drawn) {
    const { element, side } = layer;
    element.dataset.plain = `${element.dataset.plain ?? ""} ${side}`.trim();
    if (!drawing) continue;
    if (side === "before") element.prepend(drawing);
    else element.append(drawing);
  }
}

function layerOf(element: HTMLElement, side: Layer["side"]): Layer[] {
  const style = getComputedStyle(element, `::${side}`);
  if (style.content === "none") return [];
  const file = SVG_MASK.exec(style.maskImage)?.[1];
  if (!file) return [];
  const { left, top, width, height } = style;
  const place = `position:absolute;left:${left};top:${top};width:${width};height:${height}`;
  return [{ element, side, file, fill: style.backgroundColor, place }];
}

/** The layer's file as an element, filled with its colour; null for a see-through one. */
async function drawingOf({ file, fill, place }: Layer): Promise<Node | null> {
  if (fill === NOTHING) return null;
  const answer = await fetch(file);
  if (!answer.ok) throw new Error(`No drawing at ${file}`);
  const source = new DOMParser().parseFromString(
    await answer.text(),
    "image/svg+xml",
  );
  const drawing = document.importNode(source.documentElement, true);
  drawing.setAttribute("style", `${place};fill:${fill}`);
  /* A mask takes a line's shape, never its colour. */
  for (const line of drawing.querySelectorAll(
    "[stroke]:not([stroke='none'])",
  )) {
    line.setAttribute("stroke", fill);
  }
  return drawing;
}
