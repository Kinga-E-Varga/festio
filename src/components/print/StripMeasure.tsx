import type { Ref } from "react";
import type { PaperPageId } from "@/lib/concertina";
import { PaperPage, type PaperPageProps } from "./PaperPages";

/** Pages of a Signature card drawn unseen, for `usePaperFits` to measure. */
export function StripMeasure({
  ref,
  ids,
  page,
}: {
  ref: Ref<HTMLDivElement>;
  ids: PaperPageId[];
  page: PaperPageProps;
}) {
  return (
    <div ref={ref} aria-hidden="true" className="strip-measure">
      {ids.map((id) => (
        <div key={id} data-page={id} className="strip-face">
          <PaperPage id={id} {...page} />
        </div>
      ))}
    </div>
  );
}
