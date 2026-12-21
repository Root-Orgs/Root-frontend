import { RootLogo } from "./RootLogo";

/**
 * Line art for the auth panel.
 *
 * The brand mark itself, scaled up and dimmed: a stacked vault with roots
 * reaching down to the customers paying into it. Static rather than animated
 * — it sits beside a field someone is typing into, where motion distracts.
 */
export function AuthArt() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 grid place-items-center"
    >
      <RootLogo className="h-[78%] w-[78%] text-accent/[0.22]" />
    </div>
  );
}
