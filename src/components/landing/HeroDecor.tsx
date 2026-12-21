/**
 * Line-art decoration for the hero's empty upper corners.
 *
 * A wireframe globe with a coin sitting against it: deposits arriving from
 * anywhere, into one place. Deliberately quiet — it fills dead space beside
 * the headline without competing with the animation behind it.
 *
 * Hidden below `lg`, where those corners do not exist and the art would only
 * crowd the copy.
 */

const RADIUS = 110;

/** Longitudes, as ellipses narrowing towards the poles. */
const LONGITUDES = [1, 0.72, 0.42, 0.14].flatMap((scale) =>
  scale === 1 ? [scale] : [scale, -scale],
);

/** Latitudes, as flattened ellipses at each height. */
const LATITUDES = [-0.72, -0.4, 0, 0.4, 0.72];

function Globe({ flip = false }: { flip?: boolean }) {
  return (
    <g transform={flip ? "scale(-1,1)" : undefined}>
      <circle cx="0" cy="0" r={RADIUS} />

      {LONGITUDES.map((scale) => (
        <ellipse
          key={`lon-${scale}`}
          cx="0"
          cy="0"
          rx={Math.abs(scale) * RADIUS}
          ry={RADIUS}
        />
      ))}

      {LATITUDES.map((position) => {
        const y = position * RADIUS;
        // Half-width of the sphere at this height.
        const rx = Math.sqrt(Math.max(RADIUS * RADIUS - y * y, 0));
        return (
          <ellipse
            key={`lat-${position}`}
            cx="0"
            cy={y}
            rx={rx}
            ry={rx * 0.18}
          />
        );
      })}
    </g>
  );
}

/** The coin resting against the globe, with its rim picked out.
 *
 *  Sat just outside the sphere and drawn brighter than the wireframe — at
 *  the globe's centre it simply disappeared among the longitude lines. */
function Coin({ flip = false }: { flip?: boolean }) {
  const x = flip ? RADIUS + 18 : -(RADIUS + 18);
  return (
    <g transform={`translate(${x}, 10)`} strokeWidth="1.6">
      <circle cx="0" cy="0" r="42" />
      <circle cx="0" cy="0" r="34" opacity="0.5" />
    </g>
  );
}

function Art({ flip = false, className }: { flip?: boolean; className: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="-215 -170 430 340"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      vectorEffect="non-scaling-stroke"
    >
      <g opacity="0.55">
        <Globe flip={flip} />
      </g>
      <Coin flip={flip} />
    </svg>
  );
}

export function HeroDecor() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 hidden lg:block"
    >
      <Art
        flip
        className="absolute -left-20 top-14 h-64 w-64 text-accent/25 xl:-left-8"
      />
      <Art className="absolute -right-16 top-6 h-72 w-72 text-accent/[0.28] xl:-right-4" />
    </div>
  );
}
