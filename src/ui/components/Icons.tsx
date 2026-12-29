import { useId, type ReactNode } from 'react';
import { CRYSTAL_PATH } from './crystalPath';

type IconProps = {
  readonly size?: number | undefined;
};

const ICON_SIZE = 20;

/**
 * Magnifying glass. Decorative: the button around it carries the label.
 */
export function SearchIcon({ size = ICON_SIZE }: IconProps): React.JSX.Element {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4-4" />
    </svg>
  );
}

/**
 * Arrow to the left. Decorative: the button around it carries the label.
 */
export function BackIcon({ size = ICON_SIZE }: IconProps): React.JSX.Element {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}

/**
 * Cross. Decorative: the button around it carries the label.
 */
export function CloseIcon({ size = ICON_SIZE }: IconProps): React.JSX.Element {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

type OutlineProps = IconProps & {
  readonly children: ReactNode;
};

// Shared frame of the outline icons for the card hand and the playing cards.
function Outline({ size = ICON_SIZE, children }: OutlineProps): React.JSX.Element {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

/**
 * House for the start view. Decorative: the link around it carries the label.
 */
export function HomeIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />
    </Outline>
  );
}

/**
 * Open box for the area "Daten" (design D-3, I4-B). Decorative.
 */
export function BoxIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M3 7h18v4H3zM5 11v9h14v-9M10 15h4" />
    </Outline>
  );
}

/**
 * Filing cabinet with two drawers for archived persons, tables and games (design I5-B Y1); the
 * box stays with "Daten". Decorative.
 */
export function ArchiveIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M5 3h14v18H5zM5 12h14M10 7.5h4M10 16.5h4" />
    </Outline>
  );
}

/**
 * Folder for the management area. Decorative.
 */
export function FolderIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    </Outline>
  );
}

/**
 * Two persons. Decorative.
 */
export function PeopleIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-1a6 6 0 0 1 12 0v1M16 3.5a4 4 0 0 1 0 7.5M22 21v-1a6 6 0 0 0-4-5.6" />
    </Outline>
  );
}

/**
 * Round table with four seats. Decorative.
 */
export function TableIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12 4.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM12 22.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM3 13.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM21 13.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" />
    </Outline>
  );
}

/**
 * Die with five pips. Decorative.
 */
export function DiceIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01" />
    </Outline>
  );
}

/**
 * Phone with a turning arrow for the hint to hold the phone upright. Decorative.
 */
export function RotateIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M6 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 18h1M18.5 7.5a7 7 0 0 1 0 9M16.8 15.2l1.7 1.3 1.3-1.8" />
    </Outline>
  );
}

/**
 * Arrow to the right at the end of a row that opens a page. Decorative.
 */
export function ChevronIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M9 5l7 7-7 7" />
    </Outline>
  );
}

/**
 * Plus for "new". Decorative: the button around it carries the label.
 */
export function PlusIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M12 5v14M5 12h14" />
    </Outline>
  );
}

/**
 * Bar chart for the statistics (design I3-C). Decorative.
 */
export function ChartIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
    </Outline>
  );
}

/**
 * Pen for "rename" and "edit". Decorative: the button around it carries the label.
 */
export function PenIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" />
    </Outline>
  );
}

/**
 * Triangle for "start". Decorative: the button around it carries the label.
 */
export function PlayIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M7 4l13 8-13 8z" />
    </Outline>
  );
}

/**
 * Circular arrow for "repeat". Decorative: the button around it carries the label.
 */
export function AgainIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" />
    </Outline>
  );
}

/**
 * Two triangles and a bar for "Animation überspringen" (design I2-E). Decorative: the button
 * around it carries the label.
 */
export function SkipIcon({ size = ICON_SIZE }: IconProps): React.JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 6.5l7 5.5-7 5.5zM11.5 6.5l7 5.5-7 5.5z" fill="currentColor" />
      <path d="M20.5 6.5v11" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Drum with two sticks for the tension mode (design D-2, K4). Decorative: the button around it
 * carries the label.
 */
export function DrumIcon({ size = ICON_SIZE }: IconProps): React.JSX.Element {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4.5 10c0-1.7 3.4-3 7.5-3s7.5 1.3 7.5 3v6.5c0 1.7-3.4 3-7.5 3s-7.5-1.3-7.5-3zM4.5 10c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3M7 3l4 5.5M17 3l-4 5.5" />
    </svg>
  );
}

/**
 * Letter i in a circle for more information. Decorative: the button around it carries the label.
 */
export function InfoIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5.5M12 7.6v.01" />
    </Outline>
  );
}

/**
 * Door with an arrow out for "end the match" (design I2-C, X2). Decorative: the button around it
 * carries the label.
 */
export function ExitDoorIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M14 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h8M10 12h11M17.5 8.5L21 12l-3.5 3.5" />
    </Outline>
  );
}

/**
 * Check mark, e.g. for "Platzierung fertig" (design I2-D). Decorative: the text beside it says it.
 */
export function CheckIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M5 12.5l4.5 4.5L19 7" />
    </Outline>
  );
}

/**
 * Padlock for something locked during a match (design I2-D, S1). Decorative: the text beside it
 * says why.
 */
export function LockIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z" />
    </Outline>
  );
}

/**
 * Warning triangle of the error screen (design K-5, S1). Decorative: the heading says it.
 */
export function WarningIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M12 3L2 20h20zM12 10v4M12 17v.5" />
    </Outline>
  );
}

/**
 * Shield of the protected storage (design I4-C, hint on data loss). Decorative: the text beside it
 * says it.
 */
export function ShieldIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z" />
    </Outline>
  );
}

/**
 * Circular arrow for "Neu laden" (design K-5). Decorative: the button around it carries the label.
 */
export function ReloadIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5" />
    </Outline>
  );
}

/**
 * Arrow turning back for "Vorige Version starten" (design I4-D). Decorative: the button around it
 * carries the label.
 */
export function UndoIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M9 14l-5-5 5-5M4 9h11a5 5 0 0 1 0 10h-3" />
    </Outline>
  );
}

/**
 * Two sheets for "Details kopieren" (design K-5). Decorative: the button around it carries the
 * label.
 */
export function CopyIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M11 9h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zM5 15a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2" />
    </Outline>
  );
}

/**
 * Box with an arrow out of it for "Bericht teilen" (K-9). Decorative: the button around it
 * carries the label.
 */
export function ShareIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
    </Outline>
  );
}

/**
 * Rounded square with a plus, like "Zum Home-Bildschirm" in the share menu of iOS, for installing
 * the app (I4-G). Decorative.
 */
export function AddToHomeIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <rect x="4" y="4" width="16" height="16" rx="4" />
      <path d="M12 8.5v7M8.5 12h7" />
    </Outline>
  );
}

/**
 * Trophy for the winner and for "Ergebnis eintragen" (design I3-B). Decorative.
 */
export function TrophyIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 21h7M10 17h4" />
    </Outline>
  );
}

/**
 * The game list sorted A–Z: A above Z with an arrow down (design I3-B SO3). Decorative.
 */
export function SortAzIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M3.5 10.5 6 4l2.5 6.5M4.4 8.3h3.2M3.5 14h5l-5 6h5M17 4v16M13.5 16.5 17 20l3.5-3.5" />
    </Outline>
  );
}

/**
 * The game list sorted by the last match: a clock turning back (design I3-B SO3). Decorative.
 */
export function SortRecentIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M3.6 12a8.4 8.4 0 1 0 2.5-6M3.6 4v4.2h4.2M12 7.5V12l3 2" />
    </Outline>
  );
}

/**
 * Two bars for "Anhalten" (US-AB-07 AK-2). Decorative.
 */
export function PauseIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M8 5v14M16 5v14" />
    </Outline>
  );
}

/**
 * Bin for removing the time of a result (design I3-B D1). Decorative.
 */
export function TrashIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5" />
    </Outline>
  );
}

/**
 * Score pad with rings and lines (design I3-C2 FB6), e.g. on the button of the result form.
 * Decorative: the button around it carries the label.
 */
export function PadIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M6.5 5h11a1.5 1.5 0 0 1 1.5 1.5v13a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19.5v-13A1.5 1.5 0 0 1 6.5 5zM8.5 3v4M12 3v4M15.5 3v4M8.5 11h7M8.5 14.5h7M8.5 18h4" />
    </Outline>
  );
}

/**
 * Horizontal sliders for the settings of the score pad (design I3-C2 GE2). Decorative.
 */
export function SlidersIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4" />
    </Outline>
  );
}

/**
 * Cog for the area "Einstellungen" (design D-3). Decorative: the card carries the label.
 */
export function CogIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M12.2 2h-.4a2 2 0 0 0-2 2v.2a2 2 0 0 1-1 1.7l-.4.3a2 2 0 0 1-2 0l-.2-.1a2 2 0 0 0-2.7.7l-.2.4a2 2 0 0 0 .7 2.7l.2.1a2 2 0 0 1 1 1.7v.5a2 2 0 0 1-1 1.7l-.2.1a2 2 0 0 0-.7 2.7l.2.4a2 2 0 0 0 2.7.7l.2-.1a2 2 0 0 1 2 0l.4.3a2 2 0 0 1 1 1.7v.2a2 2 0 0 0 2 2h.4a2 2 0 0 0 2-2v-.2a2 2 0 0 1 1-1.7l.4-.3a2 2 0 0 1 2 0l.2.1a2 2 0 0 0 2.7-.7l.2-.4a2 2 0 0 0-.7-2.7l-.2-.1a2 2 0 0 1-1-1.7v-.5a2 2 0 0 1 1-1.7l.2-.1a2 2 0 0 0 .7-2.7l-.2-.4a2 2 0 0 0-2.7-.7l-.2.1a2 2 0 0 1-2 0l-.4-.3a2 2 0 0 1-1-1.7V4a2 2 0 0 0-2-2zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" />
    </Outline>
  );
}

/**
 * Pulse line for the diagnostics (design I6-B G1). Decorative.
 */
export function PulseIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </Outline>
  );
}

/**
 * Heart for "Feedback" in the settings (US-RM-01, PO 29.12.2026). Decorative.
 */
export function HeartIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M12 20.2 4.2 12.4a5 5 0 0 1 7.1-7.1l.7.7.7-.7a5 5 0 0 1 7.1 7.1z" />
    </Outline>
  );
}

/**
 * Envelope for feedback by mail (US-RM-01). Decorative: the text beside it says what it is.
 */
export function MailIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3.6 7.4l7.2 5.2a2 2 0 0 0 2.4 0l7.2-5.2" />
    </Outline>
  );
}

/**
 * Arrow to a finishing line for the target of the score pad (design I3-C2 ZY5). Decorative: the
 * text beside it says the target.
 */
export function TargetIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M3 12h13M12 7.5l4.5 4.5-4.5 4.5M20.5 5v14" />
    </Outline>
  );
}

/**
 * Crown of the leader on the podium (design I3-D). Filled. Decorative.
 */
export function CrownIcon({ size }: IconProps): React.JSX.Element {
  return (
    <svg
      width={size ?? ICON_SIZE}
      height={size ?? ICON_SIZE}
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3.5 8l4.3 4.2L12 5l4.2 7.2L20.5 8l-1.8 10.5H5.3z" />
    </svg>
  );
}

/**
 * Flame of a winning streak (design I3-D). Filled. Decorative.
 */
export function FlameIcon({ size }: IconProps): React.JSX.Element {
  return (
    <svg
      width={size ?? ICON_SIZE}
      height={size ?? ICON_SIZE}
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3c.5 3.5 5 5.5 5 10.5a5 5 0 0 1-10 0c0-2.3 1.2-3.8 2.3-4.8.1 2 .9 3.1 2 3.3-.3-3.2-.4-5.8.7-9z" />
    </svg>
  );
}

/**
 * Cactus for the drought (design I3-D DI1). Decorative.
 */
export function CactusIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M10 21V6a2 2 0 0 1 4 0v15M10 14H8a2 2 0 0 1-2-2V9M14 11.5h2a2 2 0 0 0 2-2V7M7 21h10" />
    </Outline>
  );
}

/**
 * Clock for the duration of a match (design I3-D). Decorative.
 */
export function ClockIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </Outline>
  );
}

/**
 * Lightning for the shortest match (design I3-D). Decorative.
 */
export function BoltIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M13 3L5 14h6l-1 7 8-11h-6z" />
    </Outline>
  );
}

/**
 * Medal for the best score (design I3-D). Decorative.
 */
export function MedalIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M8 3l2.5 6M16 3l-2.5 6M12 21a6 6 0 1 0 0-12 6 6 0 0 0 0 12z" />
    </Outline>
  );
}

/**
 * Calendar for the period of the statistics (design I3-D). Decorative.
 */
export function CalendarIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" />
    </Outline>
  );
}

/**
 * Chevron pointing down, e.g. a choice that opens a sheet or details that unfold (design I3-D).
 * Decorative.
 */
export function ChevronDownIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M6 9l6 6 6-6" />
    </Outline>
  );
}

/**
 * Arrow into a tray for "Speichern" of an export file (design I4-B S5). Decorative.
 */
export function DownloadIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M12 3v12M7.5 10.5 12 15l4.5-4.5M5 19h14" />
    </Outline>
  );
}

/**
 * Sheet with an arrow up for choosing a file to import (design I4-B). Decorative.
 */
export function FileIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M6 3h8l4 4v14H6zM14 3v4h4M12 11v6M9.5 13.5 12 11l2.5 2.5" />
    </Outline>
  );
}

/**
 * Palette for the designs in "Was ist neu?" (US-UP-03). Decorative.
 */
export function PaletteIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.9-.8 1.9-1.8 0-1.2-.9-1.6-.9-2.7 0-1 .8-1.7 1.8-1.7H17a4 4 0 0 0 4-4C21 6.4 17 3 12 3zM7.3 12.5v.01M9 8v.01M13.5 6.8v.01M17.2 9.7v.01" />
    </Outline>
  );
}

/**
 * Crossed-out hexagon for "Ich hasse Catan!" in "Was ist neu?" (US-UP-03). Decorative.
 */
export function HexagonOffIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9zM3.5 3.5l17 17" />
    </Outline>
  );
}

/**
 * Sun for the screen that stays on in "Was ist neu?" (US-UP-03). Decorative.
 */
export function SunIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </Outline>
  );
}

/**
 * Smiling face for the friendly statistics in "Was ist neu?" (US-UP-03). Decorative.
 */
export function SmileIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.3 14.2c.9 1.4 2.2 2.1 3.7 2.1s2.8-.7 3.7-2.1M9 9.5v.01M15 9.5v.01" />
    </Outline>
  );
}

/**
 * Sparkle for the small improvements of a version in "Was ist neu?" (US-UP-03). Decorative.
 */
export function SparkleIcon({ size }: IconProps): React.JSX.Element {
  return (
    <Outline size={size}>
      <path d="M10.5 3.5l1.9 5.1 5.1 1.9-5.1 1.9-1.9 5.1-1.9-5.1-5.1-1.9 5.1-1.9zM18.5 15.5v5M16 18h5" />
    </Outline>
  );
}

// The card of the fan, 9 × 12.4 like the playing cards; the cards behind turn around a point far
// below, so only their tops peek out (design I4-B R1).
const FAN_CARD = { x: 7.5, y: 7.2, width: 9, height: 12.4, rx: 2 } as const;
// Everything but the front card grown by 2.5 on each side: the cards behind stop short of it.
const FAN_GAP =
  'M-4 0h32v24h-32z M9.5 4.7h5a4.5 4.5 0 0 1 4.5 4.5v8.4a4.5 4.5 0 0 1-4.5 4.5h-5a4.5 4.5 0 0 1-4.5-4.5v-8.4a4.5 4.5 0 0 1 4.5-4.5z';

/**
 * Three cards fanned out for single matches (design I4-B R1). Decorative.
 */
export function CardsFanIcon({ size }: IconProps): React.JSX.Element {
  // One clip per icon on the page; the id of React holds signs an address of SVG cannot.
  const clipId = `fan${useId().replace(/[^\w-]/g, '')}`;
  return (
    <Outline size={size}>
      <defs>
        <clipPath id={clipId}>
          <path clipRule="evenodd" d={FAN_GAP} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect {...FAN_CARD} transform="rotate(-18 12 30)" />
        <rect {...FAN_CARD} transform="rotate(18 12 30)" />
      </g>
      <rect {...FAN_CARD} />
    </Outline>
  );
}

/** Symbols of a floating message, drawn for its circle (design I4-D K1, W2). */
const SYMBOL_SIZE = 18;

export type SymbolKind =
  'check' | 'alert' | 'lock' | 'reload' | 'back' | 'archive' | 'trash' | 'crystal';

// Measured for the circle on 05.12.2026 (previews/tools/i4d/warn-r3.mjs): the centre of the ink
// lies within 0.6 px of the middle. The lock is smaller than LockIcon and raised, the warning is
// an exclamation mark, since a triangle in a circle looks low and crowded.
const SYMBOLS: Readonly<Record<SymbolKind, { readonly path: string; readonly width: number }>> = {
  check: { path: 'M5 12.5l4.5 4.5L19 7', width: 2.4 },
  alert: { path: 'M12 6.5v6.5M12 17.3v.2', width: 3 },
  lock: { path: 'M8.75 10.25V8a3.25 3.25 0 0 1 6.5 0v2.25M6.75 10.25h10.5v7.5H6.75z', width: 2.4 },
  reload: { path: 'M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5', width: 2.4 },
  back: { path: 'M9 14l-5-5 5-5M4 9h11a5 5 0 0 1 0 10h-3', width: 2.4 },
  // Design I5-B: archived, deleted.
  archive: { path: 'M6.5 4.5h11v15h-11zM6.5 12h11M10.5 8.2h3M10.5 15.8h3', width: 2.2 },
  trash: { path: 'M5.5 7.5h13M9.5 7.5V5.5h5v2M7.5 7.5l.8 11h7.4l.8-11', width: 2.2 },
  // Design I6-C: the hidden design "Glas" was found.
  crystal: { path: CRYSTAL_PATH, width: 1.8 },
};

/**
 * The symbol in the circle of a floating message (design I4-D K1): done, a warning, a lock during
 * a match or score pad (W2), an update, the way back, archived or deleted (I5-B). Decorative: the
 * text beside it says it.
 */
export function SymbolIcon({
  kind,
  size = SYMBOL_SIZE,
}: IconProps & { readonly kind: SymbolKind }): React.JSX.Element {
  const { path, width } = SYMBOLS[kind];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  );
}
