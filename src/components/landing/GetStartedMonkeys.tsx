import Image from "next/image";

/**
 * Get started's two monkeys, facing each other, built from
 * `art/landing/monkey-1.svg` and `monkey-2.svg` in the wolves' colours, each
 * cropped to its drawing: `monkey-1` on the left, `monkey-2` on the right,
 * as tall as the hero's wolves (`--hero-wolf`), `monkey-2` at the same scale
 * (its drawing 517.5 of the other's 542.5), standing on one line, the
 * wolves' space between them (`--hero-wolf-gap`). From `md` the scroll
 * brings them there from the sides, the wolves' move the other way round:
 * the same distance (`--hero-wolf-travel`) over the same scroll
 * (`--part`, set by `GetStartedCall`). On a phone, and with reduced motion, they stand still.
 */
export function GetStartedMonkeys({ className }: { className: string }) {
  return (
    <div
      className={`flex items-end justify-center [--monkey-space:var(--hero-wolf-gap)] md:[--monkey-space:calc(var(--hero-wolf-gap)+var(--hero-wolf-travel)*(1-var(--part,1)))] ${className}`}
    >
      <Image
        src="/landing/monkey-1.svg"
        alt=""
        width={360}
        height={543}
        unoptimized
        className="h-(--hero-wolf) w-auto"
      />
      <Image
        src="/landing/monkey-2.svg"
        alt=""
        width={331}
        height={518}
        unoptimized
        className="ml-(--monkey-space) h-[calc(var(--hero-wolf)*517.5/542.5)] w-auto"
      />
    </div>
  );
}
