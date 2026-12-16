import { InviteNotice } from "./InviteNotice";
import type { NoticeLook } from "./notice-look";

/**
 * A frozen event's page: the host's own message to guests, alone, in the
 * invitation's look. No heading from Festio: the host says whether it is off
 * or postponed.
 */
export function FrozenNotice({
  look,
  message,
}: {
  look: NoticeLook;
  message?: string;
}) {
  return (
    <InviteNotice look={look}>
      <p className={`${look.skin.line} text-balance whitespace-pre-line`}>
        {message}
      </p>
    </InviteNotice>
  );
}
