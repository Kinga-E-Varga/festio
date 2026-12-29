import { useLocale, useTranslations } from "next-intl";
import {
  guestWords,
  type GuestWords,
} from "@/components/dashboard/guest-list/words";

/** `guestWords` in the language the host reads the dashboard in. */
export function useQuestionWords(): GuestWords {
  return guestWords(
    useTranslations("GuestList"),
    useTranslations("Suggested"),
    useLocale(),
  );
}
