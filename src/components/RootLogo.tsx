/**
 * The Root mark: a stacked vault with roots spreading down to the customers
 * paying into it.
 *
 * Two variants, because one set of geometry cannot serve both sizes. The
 * source artwork is drawn on a 1000×800 canvas with a 6-unit stroke; scaled
 * into a 22px nav mark that stroke lands at roughly 0.13px and disappears.
 * [`RootMark`] is the compact cut — fewer roots, proportionally heavier
 * stroke — and [`RootLogo`] is the full drawing for places with room.
 */

/** One isometric slab of the vault. */
function Slab({ y, lift }: { y: number; lift: number }) {
  return (
    <>
      <polygon points={`500,${y} 760,${y + 110} 500,${y + 220} 240,${y + 110}`} />
      <polygon
        points={`500,${y + lift} 760,${y + 110 + lift} 500,${y + 220 + lift} 240,${y + 110 + lift}`}
      />
      <line x1="500" y1={y} x2="500" y2={y + lift} />
      <line x1="760" y1={y + 110} x2="760" y2={y + 110 + lift} />
      <line x1="500" y1={y + 220} x2="500" y2={y + 220 + lift} />
      <line x1="240" y1={y + 110} x2="240" y2={y + 110 + lift} />
    </>
  );
}

/** Compact mark for small sizes — navbars, the dashboard header, favicons. */
export function RootMark({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="150 40 700 700"
      className={className}
      width="24"
      height="24"
      fill="none"
      aria-hidden="true"
    >
      <g
        stroke="currentColor"
        strokeWidth="30"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Spaced wider than the full drawing: at 24px the source spacing
            merges the two slabs into one smudge. */}
        <Slab y={75} lift={34} />
        <Slab y={245} lift={34} />

        {/* Three roots only: at 24px any more becomes a smudge. */}
        <polyline points="465,505 375,580 305,650" />
        <polyline points="500,508 500,600 500,672" />
        <polyline points="535,505 625,580 695,650" />
      </g>

      <g fill="currentColor">
        <circle cx="305" cy="650" r="44" />
        <circle cx="500" cy="672" r="44" />
        <circle cx="695" cy="650" r="44" />
      </g>
    </svg>
  );
}

/** Full drawing, for the auth panel and anywhere with real space. */
export function RootLogo({ className = "" }: { className?: string }) {
  const roots = [
    "480,453 400,520 200,600 130,620",
    "485,454 425,520 280,640 180,680",
    "490,455 450,520 340,660 260,720",
    "495,456 470,520 410,680 380,745",
    "500,457 500,535 485,670 480,755",
    "501,457 505,535 515,670 520,755",
    "505,456 530,520 590,680 620,745",
    "510,455 550,520 660,660 740,720",
    "515,454 575,520 720,640 820,680",
    "520,453 600,520 800,600 870,620",
  ];

  const branches = [
    "400,520 320,570 250,600",
    "340,660 290,710",
    "600,520 680,570 750,600",
    "660,660 710,710",
    "470,520 440,610",
    "530,520 560,610",
  ];

  const tips: [number, number, number][] = [
    [130, 620, 9], [180, 680, 9], [260, 720, 9], [380, 745, 9],
    [480, 755, 9], [520, 755, 9], [620, 745, 9], [740, 720, 9],
    [820, 680, 9], [870, 620, 9],
    [250, 600, 7], [290, 710, 7], [750, 600, 7], [710, 710, 7],
    [440, 610, 7], [560, 610, 7],
    [350, 610, 6], [650, 610, 6], [420, 640, 6], [580, 640, 6],
  ];

  return (
    <svg
      viewBox="100 60 800 720"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <g
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <Slab y={85} lift={32} />
        <Slab y={145} lift={32} />
        <Slab y={205} lift={32} />

        {roots.map((points) => (
          <polyline key={points} points={points} />
        ))}
        {branches.map((points) => (
          <polyline key={points} points={points} />
        ))}
      </g>

      <g fill="currentColor">
        {tips.map(([cx, cy, r]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
        ))}
      </g>
    </svg>
  );
}
