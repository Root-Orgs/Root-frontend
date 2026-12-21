/**
 * Line art for the auth panel: isometric planes stacked into one vault, with
 * inflow lines converging on it.
 *
 * Static SVG rather than the hero's canvas — this sits beside a form someone
 * is typing into, and a moving background there is a distraction rather than
 * an argument.
 */
export function AuthArt() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 800 800"
      className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.55]"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id="root-edge" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.45" />
          <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0.05" />
        </linearGradient>
      </defs>

      <g
        stroke="url(#root-edge)"
        strokeWidth="1.1"
        fill="none"
        strokeLinejoin="round"
      >
        {/* Three stacked isometric planes — the single vault, seen edge-on. */}
        {[0, 54, 108].map((offset, index) => (
          <g key={offset} opacity={1 - index * 0.22}>
            <path
              d={`M400 ${150 + offset} 580 ${245 + offset} 400 ${340 + offset} 220 ${245 + offset}Z`}
            />
            <path
              d={`M220 ${245 + offset} 220 ${275 + offset} 400 ${370 + offset} 580 ${275 + offset} 580 ${245 + offset}`}
            />
            <path d={`M400 ${340 + offset} 400 ${370 + offset}`} />
          </g>
        ))}

        {/* Inflows converging on the stack, echoing the landing hero. */}
        {[
          "M40 780 Q 180 600 330 430",
          "M160 800 Q 250 620 360 440",
          "M300 810 Q 340 640 390 450",
          "M470 810 Q 450 640 420 450",
          "M620 800 Q 540 620 450 440",
          "M760 780 Q 620 600 480 430",
        ].map((d) => (
          <path key={d} d={d} opacity="0.5" />
        ))}
      </g>

      {/* Coins mid-flight. */}
      <g fill="var(--color-accent)">
        {[
          [250, 560, 2.6, 0.5],
          [352, 520, 2.1, 0.38],
          [404, 600, 2.4, 0.3],
          [470, 540, 2.2, 0.45],
          [560, 600, 2.8, 0.28],
          [398, 452, 3.2, 0.7],
          [432, 470, 2.4, 0.55],
        ].map(([cx, cy, r, o]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} opacity={o} />
        ))}
      </g>
    </svg>
  );
}
