import { z } from "zod";
import { countSchema } from "@/db/schemas/common";

/**
 * `templateCounts/{templateId}` — how many deleted events were last saved on
 * the template. Events that still exist name theirs (`templateId`), closed
 * ones too, so a template's total is those plus this. A number only: nothing
 * of the host, the event or the date.
 */
export const templateCountSchema = z.object({ deleted: countSchema });
