import { useEffect } from "react";
import { plainShapes } from "./plainShapes";
import { plainTiles } from "./plainTiles";

/**
 * Marks the page (`data-paper-ready`) once it can be saved as it is: its
 * photos in, its drawings and patterns plain shapes, its fonts in and the words fitted to
 * them. `redo` is what the fitting came to: each change starts the wait again.
 */
export function usePaperReady(redo: string): void {
  useEffect(() => {
    const mark = document.documentElement.dataset;
    let left = false;
    delete mark.paperReady;
    void inTurn(settled).then(() => {
      if (!left) mark.paperReady = "true";
    });
    return () => {
      left = true;
    };
  }, [redo]);
}

let last: Promise<void> = Promise.resolve();

/** One at a time: two at once would each turn the same drawing into shapes, one over the other. */
function inTurn(work: () => Promise<void>): Promise<void> {
  last = last.then(work, work);
  return last;
}

async function settled(): Promise<void> {
  await Promise.all([...document.images].map(loaded));
  await plainShapes(document.body);
  await plainTiles(document.body);
  /* Letters just drawn (Romanian's, Hungarian's) can start another font file: only two quiet frames say all are in. */
  do {
    await document.fonts.ready;
    await frame();
    await frame();
  } while (document.fonts.status !== "loaded");
}

/** One image in; a broken one holds nothing up: the card prints as the invitation shows it. */
function loaded(image: HTMLImageElement): Promise<void> {
  image.loading = "eager";
  return image.decode().catch(() => undefined);
}

function frame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}
