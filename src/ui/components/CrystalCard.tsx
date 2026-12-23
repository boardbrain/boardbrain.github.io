import { useId } from 'react';
import { CRYSTAL_PATH } from './crystalPath';
import { LogoCard } from './LogoCard';
import { SIGN_PLACE } from './logoShape';
import styles from './CrystalCard.module.css';

/**
 * The crystal card, the joker that finds "Glas" (US-GB-01 AK-5), in the box of the logo: edge and
 * sign have the colours of the crystal in every design.
 */
export function CrystalCard({
  hasPips = true,
}: {
  /** The hexagons in the corners; left out where the card is too small for them. */
  readonly hasPips?: boolean;
}): React.JSX.Element {
  const paint = `${useId()}-crystal`;
  return (
    <>
      <linearGradient id={paint} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" className={styles.violet} />
        <stop offset="0.5" className={styles.ice} />
        <stop offset="1" className={styles.rose} />
      </linearGradient>
      <LogoCard edge={`url(#${paint})`} hasPips={hasPips} />
      <g transform={SIGN_PLACE}>
        <path className={styles.gem} d={CRYSTAL_PATH} stroke={`url(#${paint})`} />
      </g>
    </>
  );
}
