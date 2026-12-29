import type { CSSProperties, ReactNode } from "react";
import { PRINT_BLEED_MM } from "@/lib/config";
import type { PaperKind } from "@/lib/paper-size";
import { paperSize } from "@/lib/paper-size";

/**
 * Everything one printable prints. `data-paper` is what the PDF service saves
 * by and checks: a page's width and height in mm, bleed included, how many
 * pages, and the bleed.
 */
export function Paper({
  kind,
  style,
  className,
  children,
}: {
  kind: PaperKind;
  style?: CSSProperties;
  className?: string;
  children: ReactNode;
}) {
  const { width, height, pages } = paperSize(kind);
  const size = {
    "--sheet-w": `${width}mm`,
    "--sheet-h": `${height}mm`,
    "--bleed": `${PRINT_BLEED_MM}mm`,
  };
  return (
    <main
      data-paper={`${width}x${height}x${pages}x${PRINT_BLEED_MM}`}
      style={{ ...style, ...size } as CSSProperties}
      className={className}
    >
      {children}
    </main>
  );
}

/** One printed side: a page of the PDF, its bleed included. */
export function PaperSheet({ children }: { children?: ReactNode }) {
  return <section className="paper-sheet">{children}</section>;
}
