import { useId } from 'react';
import { FRONT, PIPS } from './logoShape';
import styles from './Logo.module.css';

/**
 * The empty front card of the logo (design K-20 L2): face, edge in the accent colour and the two
 * hexagons. The logo draws the brain on it, a dealt card its suit (US-GB-01 AK-5).
 */
export function LogoCard({
  filter,
  edge,
  hasPips = true,
}: {
  /** The shadow of the logo; a moving card has a plain one instead. */
  readonly filter?: string;
  /** Another paint for the edge, e.g. a gradient. */
  readonly edge?: string | undefined;
  readonly hasPips?: boolean;
}): React.JSX.Element {
  const face = `${useId()}-face`;
  return (
    <>
      <linearGradient id={face} x1="0" y1="0" x2="0.6" y2="1">
        <stop offset="0" className={styles.faceTop} />
        <stop offset="1" className={styles.faceBottom} />
      </linearGradient>
      <rect
        className={styles.front}
        x={FRONT.x}
        y={FRONT.y}
        width={FRONT.width}
        height={FRONT.height}
        rx={FRONT.rx}
        fill={`url(#${face})`}
        filter={filter}
        style={{ stroke: edge }}
      />
      {hasPips &&
        PIPS.map((points) => <polygon key={points} className={styles.pip} points={points} />)}
    </>
  );
}
