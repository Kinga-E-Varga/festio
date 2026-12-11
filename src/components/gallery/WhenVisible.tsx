"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

/** How far ahead of the screen a card starts drawing, so it's ready as it scrolls in. */
const AHEAD = "300px";

/**
 * Its children only once it comes near the screen, then for good; until
 * then `placeholder`. A gallery card's invitation loads its fonts and photos
 * only when it is drawn, so a long gallery never loads them all at once.
 */
export function WhenVisible({
  children,
  placeholder,
}: {
  children: ReactNode;
  placeholder: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const node = box.current;
    if (seen || !node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setSeen(true);
      },
      { rootMargin: AHEAD },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [seen]);

  return (
    <div ref={box} className="size-full">
      {seen ? children : placeholder}
    </div>
  );
}
