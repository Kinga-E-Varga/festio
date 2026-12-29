"use client";

import { useTranslations } from "next-intl";
import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import type { PaperFits } from "@/lib/concertina";
import type { Language } from "@/lib/language";
import type { InvitationBasics, ModularDesign } from "@/types/modular";
import type { ConcertinaSettings } from "@/types/print";
import { PaperPage, type PaperPageProps } from "./PaperPages";
import { StripCover } from "./StripCover";
import { stripScale } from "./usePaperFits";

/** How long the card stays shut on arrival before it opens by itself. */
const OPEN_DELAY = 700;

interface ConcertinaPreviewProps {
  cover: ModularDesign;
  basics: InvitationBasics;
  language: Language;
  settings: ConcertinaSettings;
  page: PaperPageProps;
  fits: PaperFits;
}

/**
 * The Signature printable as it is handled: a small card with the cover on
 * it, opening down into a strip of four pages. It opens once by itself, so
 * the pages the host is choosing are in view; a click shuts and opens it.
 */
export function ConcertinaPreview({
  cover,
  basics,
  language,
  settings,
  page,
  fits,
}: ConcertinaPreviewProps) {
  const t = useTranslations("PrintPanel");
  const [open, setOpen] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const id = window.setTimeout(() => setOpen(true), OPEN_DELAY);
    timer.current = id;
    return () => window.clearTimeout(id);
  }, []);

  function toggle() {
    window.clearTimeout(timer.current);
    setOpen((was) => !was);
  }

  const scale = stripScale(
    [settings.second, settings.third, settings.last],
    fits,
  );
  const face = (id: ConcertinaSettings["second" | "third" | "last"]) => (
    <Face scale={scale}>
      <PaperPage id={id} {...page} />
    </Face>
  );

  return (
    <div className="strip-stage side-scroll light-scroll">
      <div className="strip-stack">
        <div className="strip" data-open={open}>
          <div className="strip-page">
            <Face>
              <StripCover
                cover={cover}
                basics={basics}
                language={language}
                tinted={settings.tinted}
              />
            </Face>
            <div className="strip-page" data-fold="back">
              {face(settings.second)}
              <div className="strip-page" data-fold="front">
                {face(settings.third)}
                <div className="strip-page" data-fold="back">
                  {face(settings.last)}
                </div>
              </div>
            </div>
          </div>
        </div>
        <p className="eyebrow tracking-[0.16em]! text-[color:var(--c2)]">
          {open ? t("clickClose") : t("clickOpen")}
        </p>
        {/* Over the card and its caption: a button may not hold what is printed on it. */}
        <button
          type="button"
          aria-pressed={open}
          aria-label={t("openCard")}
          onClick={toggle}
          className="absolute inset-0 z-10 cursor-pointer"
        />
      </div>
    </div>
  );
}

/** A page's printed side, and the strip's blank other side behind it. */
function Face({
  scale = 1,
  children,
}: {
  scale?: number;
  children: ReactNode;
}) {
  return (
    <>
      <div
        data-side="print"
        style={{ "--paper-scale": scale } as CSSProperties}
        className="strip-face"
      >
        {children}
      </div>
      <div data-side="blank" className="strip-face" />
    </>
  );
}
