import { inView, m, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import type { GameId, Match, PersonId } from '@/core/model';
import type { PersonProgression } from '@/core/stats';
import { t } from '@/i18n/t';
import { TrophyIcon } from '@/ui/components/Icons';
import { PressableButton } from '@/ui/components/Pressable';
import { cx } from '@/ui/components/classNames';
import { useElementSize } from '@/ui/components/useElementSize';
import { fullDate, initialOf, matchCountText, winsText } from './statsView';
import {
  CHART_PAD_BOTTOM,
  CHART_PAD_LEFT,
  CHART_PAD_RIGHT,
  CHART_PAD_TOP,
  COIN_GAP,
  DRAG_START,
  TAP_DISTANCE,
  chartTicks,
  chartXs,
  linePath,
  nearestLine,
  nearestMatch,
  plotHeight,
  spreadLabels,
  yearMarks,
} from './winsChartGeometry';
import styles from './WinsChart.module.css';

// Design I3-E: the lines draw themselves from the left, then the coins pop up; coins glide to
// the state of a match while reading. Soft and without overshoot, like the rest of the page.
const DRAW = { duration: 1.2, ease: [0.22, 1, 0.36, 1] } as const;
const DRAW_STEP = 0.03;
const POP = { duration: 0.42, delay: 0.95, ease: [0.34, 1.32, 0.5, 1] } as const;
const GLIDE = { duration: 0.16, ease: 'easeOut' } as const;
const FADE = { duration: 0.25 } as const;
const HEAD_FADE = { duration: 0.18, ease: 'easeOut' } as const;
const GLOW = { duration: 0.6, ease: 'easeOut' } as const;
// The lines draw themselves once half of the chart is on screen (PO 30.11.2026).
const DRAW_VISIBLE = 0.5;
const COIN_SIZE = 20;
// The card has 8 px padding on both sides.
const CARD_PADDING = 16;

/** What the chart needs to draw the progression of a table (US-ST-04). */
export type WinsChartProps = {
  readonly progression: readonly PersonProgression[];
  /** The matches of the filter in the order of the progression (Specification 3.7). */
  readonly matches: readonly Match[];
  readonly nameOf: (personId: PersonId) => string;
  readonly colorOf: (personId: PersonId) => string;
  readonly gameNameOf: (gameId: GameId) => string;
};

/**
 * The progression of the wins as a card (US-ST-04, design I3-E): it measures its width and
 * draws the chart in it.
 */
export function WinsChart(props: WinsChartProps): React.JSX.Element {
  const ref = useRef<HTMLDivElement>(null);
  const size = useElementSize(ref);
  return (
    <div ref={ref} className={styles.card}>
      {size !== null && size.width > CARD_PADDING && (
        <WinsChartBody {...props} width={size.width - CARD_PADDING} />
      )}
    </div>
  );
}

type Pointer = { readonly x: number; readonly y: number; readonly id: number };

/**
 * The drawing for a known width (US-ST-04 AK-1 and AK-3 to AK-7): lines in the colours of the
 * persons, coins at their ends; a tap highlights a person, a sideways drag reads single matches.
 */
export function WinsChartBody({
  progression,
  matches,
  nameOf,
  colorOf,
  gameNameOf,
  width,
}: WinsChartProps & { readonly width: number }): React.JSX.Element {
  const [highlighted, setHighlighted] = useState<PersonId | null>(null);
  const [reading, setReading] = useState<number | null>(null);
  const pointer = useRef<Pointer | null>(null);
  const dragging = useRef(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const plotRef = useRef<HTMLDivElement>(null);
  const isReduced = useReducedMotion() === true;
  const [isInView, setInView] = useState(false);
  // The drawing that has been shown; a new one waits until the chart is on screen.
  const [shownKey, setShownKey] = useState<string | null>(null);

  const count = matches.length;
  const plot = plotHeight(progression.length, width);
  const height = CHART_PAD_TOP + plot + CHART_PAD_BOTTOM;
  const x0 = CHART_PAD_LEFT;
  const x1 = width - CHART_PAD_RIGHT;
  const yTop = CHART_PAD_TOP;
  const yBottom = CHART_PAD_TOP + plot;
  const finalOf = (person: PersonProgression): number => person.wins.at(-1) ?? 0;
  const { top, ticks } = chartTicks(Math.max(0, ...progression.map(finalOf)));
  const yOf = (value: number): number => yBottom - ((yBottom - yTop) * value) / top;
  const xs = chartXs(count, x0, x1);
  const years = yearMarks(
    matches.map((match) => match.date),
    xs,
  );
  // Leaders on top, the highlighted person above all.
  const order = [...progression]
    .map((person, seat) => ({ person, seat }))
    .sort((a, b) => finalOf(a.person) - finalOf(b.person) || b.seat - a.seat)
    .map(({ person }) => person);
  const drawn =
    highlighted === null
      ? order
      : [
          ...order.filter((person) => person.personId !== highlighted),
          ...order.filter((person) => person.personId === highlighted),
        ];
  // In the order of drawing: on an equal distance a tap picks the line on top (K-47).
  const lines = drawn.map((person) => ({ key: person.personId, ys: person.wins.map(yOf) }));
  const step = reading ?? count;
  const coinTops = spreadLabels(
    progression.map((person) => ({ key: person.personId, y: yOf(person.wins[step] ?? 0) })),
    COIN_GAP,
    yTop - 6,
    yBottom + 6,
  );
  const coinX = x1 + 10;
  // A new drawing (other data, filter or width) draws the lines again; highlighting does not.
  const drawKey = [
    width,
    count,
    matches[0]?.id,
    matches.at(-1)?.id,
    ...progression.map(finalOf),
  ].join('|');
  // Motion watches whether half of the chart is on screen (an external system). Without an
  // IntersectionObserver (the tests) the chart counts as on screen.
  useEffect(() => {
    const element = plotRef.current;
    if (element === null || !('IntersectionObserver' in window)) {
      return;
    }
    return inView(
      element,
      () => {
        setInView(true);
        return () => {
          setInView(false);
        };
      },
      { amount: DRAW_VISIBLE },
    );
  }, []);
  const isOnScreen = isInView || !('IntersectionObserver' in window);
  if (isOnScreen && shownKey !== drawKey) {
    setShownKey(drawKey);
  }
  const isDrawn = isReduced || shownKey === drawKey || isOnScreen;
  const isFaded = (personId: PersonId): boolean => highlighted !== null && highlighted !== personId;
  const toggle = (personId: PersonId | null): void => {
    setHighlighted(personId === null || personId === highlighted ? null : personId);
  };
  const localPoint = (event: React.PointerEvent): { x: number; y: number } => {
    const box = svgRef.current?.getBoundingClientRect();
    return { x: event.clientX - (box?.left ?? 0), y: event.clientY - (box?.top ?? 0) };
  };
  const stop = (): void => {
    pointer.current = null;
    dragging.current = false;
  };

  const first = matches[0];
  const last = matches.at(-1);
  const readMatch = reading === null ? null : matches[reading - 1];
  const summary = t('statistik.verlaufBild', {
    staende: [...progression]
      .sort((a, b) => finalOf(b) - finalOf(a))
      .map((person) =>
        t('statistik.verlaufStand', { name: nameOf(person.personId), siege: finalOf(person) }),
      )
      .join(', '),
  });

  return (
    <>
      <div className={styles.head}>
        {/* The line above fades over between hint, person and match (PO 30.11.2026). */}
        <m.div
          key={reading !== null ? 'reading' : (highlighted ?? 'hint')}
          className={styles.headInner}
          initial={isReduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={HEAD_FADE}
        >
          {readMatch !== undefined && readMatch !== null ? (
            <>
              <span className={styles.headText}>
                <b>{t('statistik.verlaufPartie', { nummer: reading ?? 0 })}</b>
                <span className={styles.muted}>
                  {t('statistik.verlaufPartieOrt', {
                    datum: fullDate(readMatch.date),
                    spiel: gameNameOf(readMatch.gameId),
                  })}
                </span>
              </span>
              <span className={styles.headWinners}>
                {readMatch.winnerIds.length > 1 && (
                  <small className={styles.muted}>{t('statistik.kennzahlen.unentschieden')}</small>
                )}
                {readMatch.winnerIds.slice(0, 3).map((personId) => (
                  <ChartCoin
                    key={personId}
                    name={nameOf(personId)}
                    color={colorOf(personId)}
                    label={initialOf(nameOf(personId))}
                  />
                ))}
                {readMatch.winnerIds.length === 1 && <TrophyIcon size={15} />}
              </span>
            </>
          ) : highlighted !== null ? (
            <span className={styles.headText}>
              <ChartCoin
                name={nameOf(highlighted)}
                color={colorOf(highlighted)}
                label={initialOf(nameOf(highlighted))}
              />
              <b>{nameOf(highlighted)}</b>
              <span className={styles.muted}>
                {t('statistik.verlaufPerson', {
                  siege: winsText(
                    finalOf(
                      progression.find((person) => person.personId === highlighted) ?? {
                        personId: highlighted,
                        wins: [],
                      },
                    ),
                  ),
                  partien: matchCountText(count),
                })}
              </span>
            </span>
          ) : (
            <span className={cx(styles.headText, styles.muted)}>{t('statistik.verlaufTipp')}</span>
          )}
        </m.div>
      </div>
      <div
        ref={plotRef}
        className={styles.plot}
        style={{ height: `${String(height)}px` }}
        role="slider"
        tabIndex={0}
        aria-label={t('statistik.verlaufAblesen')}
        aria-valuemin={1}
        aria-valuemax={count}
        aria-valuenow={step}
        aria-valuetext={
          readMatch === undefined || readMatch === null
            ? t('statistik.verlaufEnde')
            : t('statistik.verlaufWert', {
                nummer: step,
                datum: fullDate(readMatch.date),
                spiel: gameNameOf(readMatch.gameId),
                sieger: readMatch.winnerIds.map(nameOf).join(t('ergebnis.und')),
              })
        }
        onKeyDown={(event) => {
          const now = reading ?? count;
          const next =
            event.key === 'ArrowLeft'
              ? Math.max(1, now - 1)
              : event.key === 'ArrowRight'
                ? Math.min(count, now + 1)
                : event.key === 'Home'
                  ? 1
                  : event.key === 'End'
                    ? count
                    : null;
          if (event.key === 'Escape') {
            setReading(null);
          } else if (next !== null) {
            event.preventDefault();
            setReading(next);
          }
        }}
        onBlur={() => {
          setReading(null);
        }}
        onPointerDown={(event) => {
          if (event.target instanceof Element && event.target.closest('button') !== null) {
            return;
          }
          pointer.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
          dragging.current = false;
        }}
        onPointerMove={(event) => {
          const start = pointer.current;
          if (start === null) {
            if (event.pointerType === 'mouse') {
              // Over the coins the mouse shows the end, so a coin can be clicked.
              const { x } = localPoint(event);
              setReading(x > x1 + 4 ? null : nearestMatch(xs, x));
            }
            return;
          }
          const dx = event.clientX - start.x;
          const dy = event.clientY - start.y;
          if (!dragging.current && Math.abs(dx) > DRAG_START && Math.abs(dx) > Math.abs(dy)) {
            dragging.current = true;
            event.currentTarget.setPointerCapture(start.id);
          }
          if (dragging.current) {
            setReading(nearestMatch(xs, localPoint(event).x));
          }
        }}
        onPointerUp={(event) => {
          if (pointer.current !== null && !dragging.current) {
            const point = localPoint(event);
            toggle(nearestLine(lines, xs, point.x, point.y, TAP_DISTANCE));
          }
          if (dragging.current) {
            setReading(null);
          }
          stop();
        }}
        onPointerCancel={() => {
          if (dragging.current) {
            setReading(null);
          }
          stop();
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === 'mouse' && pointer.current === null) {
            setReading(null);
          }
        }}
      >
        <svg
          ref={svgRef}
          className={styles.svg}
          width={width}
          height={height}
          viewBox={`0 0 ${String(width)} ${String(height)}`}
          role="img"
          aria-label={summary}
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line className={styles.grid} x1={x0} x2={x1} y1={yOf(tick)} y2={yOf(tick)} />
              <text className={styles.tick} x={x0 - 7} y={yOf(tick) + 3.5} textAnchor="end">
                {tick}
              </text>
            </g>
          ))}
          {years.map((mark) => (
            <g key={mark.year}>
              <line className={styles.year} x1={mark.x} x2={mark.x} y1={yTop - 4} y2={yBottom} />
              <text className={styles.yearText} x={mark.x + 3} y={yTop + 6}>
                {mark.year}
              </text>
            </g>
          ))}
          {first !== undefined && (
            <text className={styles.tick} x={x0} y={height - 6}>
              {fullDate(first.date)}
            </text>
          )}
          {last !== undefined && (
            <text className={styles.tick} x={x1} y={height - 6} textAnchor="end">
              {fullDate(last.date)}
            </text>
          )}
          <g key={drawKey}>
            {drawn.map((person) => {
              const path = linePath(xs, person.wins.map(yOf));
              const delay = order.indexOf(person) * DRAW_STEP;
              const isOn = highlighted === person.personId;
              const draw = isReduced
                ? { initial: false as const, animate: { pathLength: 1 } }
                : {
                    initial: { pathLength: 0 },
                    animate: { pathLength: isDrawn ? 1 : 0 },
                    transition: { pathLength: { ...DRAW, delay }, strokeWidth: FADE },
                  };
              return (
                <m.g
                  key={person.personId}
                  animate={{ opacity: isFaded(person.personId) ? 0.16 : 1 }}
                  transition={isReduced ? { duration: 0 } : FADE}
                >
                  <m.path className={styles.halo} d={path} {...draw} />
                  {/* The highlighted line grows thicker softly (PO 30.11.2026). */}
                  <m.path
                    className={styles.stroke}
                    d={path}
                    style={{ stroke: colorOf(person.personId) }}
                    data-testid={`line-${person.personId}`}
                    {...draw}
                    animate={{ ...draw.animate, strokeWidth: isOn ? 3.25 : 2.25 }}
                  />
                </m.g>
              );
            })}
          </g>
          {reading === null ? (
            isDrawn &&
            progression.map((person) => {
              const end = yOf(finalOf(person));
              const placed = coinTops.get(person.personId) ?? end;
              return Math.abs(placed - end) > 1.5 ? (
                <path
                  key={person.personId}
                  className={styles.link}
                  d={`M${String(x1 + 4)},${end.toFixed(1)}C${String(x1 + 11)},${end.toFixed(1)} ${String(x1 + 9)},${placed.toFixed(1)} ${String(x1 + 15)},${placed.toFixed(1)}`}
                  style={{
                    stroke: colorOf(person.personId),
                    opacity: isFaded(person.personId) ? 0.15 : 0.9,
                  }}
                />
              ) : null;
            })
          ) : (
            <>
              <line
                className={styles.guide}
                x1={xs[reading]}
                x2={xs[reading]}
                y1={yTop - 4}
                y2={yBottom}
              />
              {progression
                .filter((person) => !isFaded(person.personId))
                .map((person) => (
                  <circle
                    key={person.personId}
                    className={styles.dot}
                    cx={xs[reading]}
                    cy={yOf(person.wins[reading] ?? 0)}
                    r={4}
                    style={{ fill: colorOf(person.personId) }}
                  />
                ))}
              {/* The dot of the winner lights up once (PO 30.11.2026). */}
              {!isReduced &&
                (readMatch?.winnerIds ?? [])
                  .filter((personId) => !isFaded(personId))
                  .map((personId) => (
                    <m.circle
                      key={`${String(reading)}-${personId}`}
                      cx={xs[reading]}
                      cy={yOf(
                        progression.find((person) => person.personId === personId)?.wins[reading] ??
                          0,
                      )}
                      style={{ fill: colorOf(personId) }}
                      initial={{ r: 4, opacity: 0.7 }}
                      animate={{ r: 11, opacity: 0 }}
                      transition={GLOW}
                    />
                  ))}
            </>
          )}
        </svg>
        {progression.map((person) => {
          const value = person.wins[step] ?? 0;
          return (
            // The outer part glides and fades at once; the inner one pops up once per drawing,
            // after the lines (a delay on the fading made the coin lag behind its line).
            <m.div
              key={person.personId}
              className={styles.coinSpot}
              style={{ left: `${String(coinX)}px` }}
              initial={isReduced ? false : { y: (coinTops.get(person.personId) ?? 0) - 11 }}
              animate={{
                opacity: isFaded(person.personId) ? 0.3 : 1,
                y: (coinTops.get(person.personId) ?? 0) - 11,
              }}
              transition={isReduced ? { duration: 0 } : { y: GLIDE, opacity: FADE }}
            >
              <m.span
                key={drawKey}
                className={styles.coinPop}
                initial={isReduced ? false : { opacity: 0, scale: 0.4 }}
                animate={isDrawn ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.4 }}
                transition={isReduced ? { duration: 0 } : POP}
              >
                <PressableButton
                  type="button"
                  className={cx(styles.coinButton, highlighted === person.personId && styles.on)}
                  aria-label={t('statistik.verlaufMuenze', {
                    name: nameOf(person.personId),
                    siege: winsText(finalOf(person)),
                  })}
                  aria-pressed={highlighted === person.personId}
                  onClick={() => {
                    toggle(person.personId);
                  }}
                >
                  <ChartCoin
                    name={nameOf(person.personId)}
                    color={colorOf(person.personId)}
                    label={reading === null ? initialOf(nameOf(person.personId)) : String(value)}
                    isValue={reading !== null}
                  />
                </PressableButton>
              </m.span>
            </m.div>
          );
        })}
      </div>
    </>
  );
}

// A person as a small coin in the table colour; while reading it shows the number of wins.
function ChartCoin({
  name,
  color,
  label,
  isValue = false,
}: {
  readonly name: string;
  readonly color: string;
  readonly label: string;
  readonly isValue?: boolean;
}): React.JSX.Element {
  return (
    <span
      className={cx(styles.coin, isValue && styles.coinValue, label.length > 2 && styles.coinWide)}
      style={{
        background: color,
        width: `${String(COIN_SIZE)}px`,
        height: `${String(COIN_SIZE)}px`,
      }}
      data-name={name}
      aria-hidden="true"
    >
      {label}
    </span>
  );
}
