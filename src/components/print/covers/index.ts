import type { ComponentType } from "react";
import { COVER_ID } from "@/modular/nav";
import type { ModularDesign, VariantProps } from "@/types/modular";
import type { PaperGround } from "../paper";
import { BirthdayCake } from "./BirthdayCake";
import { Champagne } from "./Champagne";
import { DateBlock } from "./DateBlock";
import { FullCentred } from "./FullCentred";
import { Playbill } from "./Playbill";
import { Stamp } from "./Stamp";
import { Ticket } from "./Ticket";
import { Wildflower } from "./Wildflower";

export type PrintCoverProps = Pick<
  VariantProps,
  "values" | "basics" | "language"
> & {
  /** Coloured paper; off, it is white. */
  tinted: boolean;
};

/*
 * Page 1 of the concertina card: a cover of its own for each online cover
 * style, by the style's id, and what the coloured paper of the whole card
 * takes its colour from. A cover drawn on the paper itself (or, the Card
 * covers' inside, partly) turns white with it; Full centred, Birthday cake
 * and Ticket keep every colour. Whatever touches the page's edge runs 3 mm
 * past it (`-inset-3`), for the cut; the preview clips it.
 */
export const PRINT_COVERS: Record<
  string,
  { Cover: ComponentType<PrintCoverProps>; paper: PaperGround }
> = {
  "10": { Cover: DateBlock, paper: "surface" },
  "11": { Cover: FullCentred, paper: "surface" },
  "3": { Cover: Champagne, paper: "accent" },
  "4": { Cover: BirthdayCake, paper: "accent" },
  "5": { Cover: Wildflower, paper: "surface-alt" },
  "6": { Cover: Stamp, paper: "card" },
  "7": { Cover: Playbill, paper: "card" },
  "8": { Cover: Ticket, paper: "border" },
};

/** The print cover of an online cover style; one without its own gets the first style's. */
export function printCover({ sections }: ModularDesign) {
  const variant = sections.find(
    ({ definition }) => definition.id === COVER_ID,
  )?.variant;
  return PRINT_COVERS[variant ?? ""] ?? PRINT_COVERS["10"];
}
