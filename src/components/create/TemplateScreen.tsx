"use client";

import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { Icon } from "@/components/icons";
import { TOP_BAR } from "@/components/dashboard/styles";
import { Link } from "@/i18n/navigation";
import {
  BACK_LINK,
  PHONE_BUTTONS,
  PHONE_ISLAND,
  PREVIEW_FRAME,
  TEMPLATE_NAME,
  VIEW_OPTION,
  VIEW_SWITCH,
} from "./styles";

type View = keyof typeof PREVIEW_FRAME;

interface TemplateScreenProps {
  name: string;
  /** The gallery, with the filters the host came with. */
  back: string;
  /** The invitation alone (`?frame`), drawn in the iframe. */
  frame: string;
  /** Use this template. */
  action: ReactNode;
}

/**
 * The template page: the dark top bar (back, phone or desktop, the
 * template's name and Use this template) over the invitation. The
 * invitation sits in an iframe, so in the phone view it lays itself out at
 * a phone's width as it would on one: simple invitations read the window's
 * width, not their box's. On a phone only back and Use this template.
 */
export function TemplateScreen({
  name,
  back,
  frame,
  action,
}: TemplateScreenProps) {
  const t = useTranslations("Create");
  const [view, setView] = useState<View>("desktop");

  return (
    <div className="flex h-dvh flex-col">
      <header className="z-40 bg-primary-900">
        <div className={TOP_BAR}>
          <Link
            href={back}
            aria-label={t("backToGallery")}
            title={t("backToGallery")}
            className={BACK_LINK}
          >
            <Icon name="arrowLeft" className="size-5" strokeWidth={1.75} />
            <span className="max-lg:hidden">{t("back")}</span>
          </Link>

          {/* The name alone in the middle of the bar. */}
          <p className={TEMPLATE_NAME}>{name}</p>

          <div className="ml-auto flex items-center gap-4">
            <div className={`${VIEW_SWITCH} max-md:hidden`}>
              {(["desktop", "phone"] as const).map((each) => (
                <button
                  key={each}
                  type="button"
                  aria-pressed={view === each}
                  aria-label={t(`${each}View`)}
                  title={t(`${each}View`)}
                  onClick={() => setView(each)}
                  className={VIEW_OPTION}
                >
                  <Icon name={each} className="size-5" strokeWidth={1.75} />
                </button>
              ))}
            </div>
            {action}
          </div>
        </div>
      </header>
      {/* Behind the phone, the page's own ground. */}
      <main
        className={`flex min-h-0 flex-1 items-center justify-center ${view === "phone" ? "sm:py-6" : ""}`}
      >
        {/* One tree in both views, so switching never reloads the iframe. */}
        <div className={PREVIEW_FRAME[view].body}>
          <iframe
            src={frame}
            title={name}
            className={`block bg-neutral-50 ${PREVIEW_FRAME[view].screen}`}
          />
          {view === "phone" ? (
            <>
              <span aria-hidden="true" className={PHONE_ISLAND} />
              <span aria-hidden="true" className={PHONE_BUTTONS.volume} />
              <span aria-hidden="true" className={PHONE_BUTTONS.power} />
            </>
          ) : null}
        </div>
      </main>
    </div>
  );
}
