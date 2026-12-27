import type { ReactNode } from "react";
import { Icon } from "@/components/icons";
import { Link } from "@/i18n/navigation";
import { MORE_LINK } from "./styles";

/** A quiet link with an arrow that nudges right on hover (`MORE_LINK`): About Festio's Learn more, Packages' Browse. */
export function MoreLink({
  href,
  className = "",
  children,
}: {
  href: string;
  /** Its room above, the caller's. */
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={`${MORE_LINK} ${className}`}>
      {children}
      <Icon
        name="arrowRight"
        strokeWidth={1.75}
        className="size-4 transition-transform group-hover:translate-x-0.5"
      />
    </Link>
  );
}
