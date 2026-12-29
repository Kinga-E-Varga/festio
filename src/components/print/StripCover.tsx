import type { Language } from "@/lib/language";
import { COVER_ID } from "@/modular/nav";
import { modularVars } from "@/modular/vars";
import type { InvitationBasics, ModularDesign } from "@/types/modular";
import { printCover } from "./covers";

/** Page 1 of the concertina card: the invitation's cover in its print version, on a `.strip-face`. */
export function StripCover({
  cover,
  basics,
  language,
  tinted,
}: {
  cover: ModularDesign;
  basics: InvitationBasics;
  language: Language;
  tinted: boolean;
}) {
  const { Cover } = printCover(cover);
  return (
    /* No motion at all, so each drawing is at rest: only paused (`PAUSE`), a bubble that starts unseen would stay so. */
    <div
      inert
      className="**:animate-none!"
      data-scheme={cover.palette.scheme}
      style={modularVars(cover.palette, cover.fontPair)}
    >
      <div className="strip-cover">
        <Cover
          values={cover.values[COVER_ID] ?? {}}
          basics={basics}
          language={language}
          tinted={tinted}
        />
      </div>
    </div>
  );
}
