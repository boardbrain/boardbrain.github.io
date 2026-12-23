import { animate } from 'motion/react';
import { useEffect, useRef } from 'react';
import styles from './LogoPile.module.css';

const SECONDS = 0.45;
const STAGGER = 0.05;
/** Where the stars shine around the crystal, how large and in which of its colours. */
const STARS = [
  { x: 8, y: 6, radius: 3.4, color: styles.violet },
  { x: 43, y: 10, radius: 4.2, color: styles.ice },
  { x: 46, y: 31, radius: 2.8, color: styles.rose },
  { x: 6, y: 34, radius: 2.6, color: styles.blue },
  { x: 36, y: 47, radius: 3, color: styles.violet },
];

function star(radius: number): string {
  const r = String(radius);
  return `M0 -${r}Q0 0 ${r} 0Q0 0 0 ${r}Q0 0 -${r} 0Q0 0 0 -${r}Z`;
}

/** Five stars that shine up around the crystal once it has landed (US-GB-01 AK-6). */
export function Sparkle(): React.JSX.Element {
  return (
    <>
      {STARS.map(({ x, y, radius, color }, index) => (
        <g key={`${String(x)}-${String(y)}`} transform={`translate(${String(x)} ${String(y)})`}>
          <Star radius={radius} color={color} delay={index * STAGGER} />
        </g>
      ))}
    </>
  );
}

function Star({
  radius,
  color,
  delay,
}: {
  readonly radius: number;
  readonly color: string | undefined;
  readonly delay: number;
}): React.JSX.Element {
  const path = useRef<SVGPathElement>(null);
  // Motion (external system): grows, turns by an eighth and goes.
  useEffect(() => {
    const controls = animate(0, 1, {
      duration: SECONDS,
      delay,
      ease: 'linear',
      onUpdate: (share) => {
        const size = Math.max(0.01, Math.sin(Math.PI * share));
        path.current?.setAttribute('opacity', size.toFixed(2));
        path.current?.setAttribute(
          'transform',
          `rotate(${(45 * share).toFixed(1)}) scale(${size.toFixed(3)})`,
        );
      },
      onComplete: () => {
        path.current?.setAttribute('opacity', '0');
      },
    });
    return () => {
      controls.stop();
    };
  }, [delay]);
  return <path ref={path} className={color} d={star(radius)} opacity="0" />;
}
