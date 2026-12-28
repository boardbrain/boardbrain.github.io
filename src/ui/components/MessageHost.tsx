import { AnimatePresence } from 'motion/react';
import {
  createContext,
  Fragment,
  use,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from 'react';
import { FloatingBanner } from './FloatingBanner';
import type { SymbolKind } from './Icons';

/**
 * How long a message with a button stays, e.g. "Rückgängig" or "Wiederherstellen" (design I4-C U1,
 * I5-B): long enough to read it and decide.
 */
export const MESSAGE_MS = 10_000;

/** How long a message without a button stays, e.g. "Rückgängig gemacht" (design I4-C U1, I5-C). */
export const SHORT_MESSAGE_MS = 3000;

/**
 * How long the time of a message waits when the design changes with it (US-GB-01 AK-5, AK-6): the
 * browser stops the page for moments then, and a running line would jump.
 */
export const LOOK_HOLD_MS = 800;

/** A floating message of the whole app (Architecture 13.6, design I4-C U1, I5-B). */
export type AppMessage = {
  /** A line above the text. */
  readonly title?: string | undefined;
  readonly text: string;
  readonly symbol: SymbolKind;
  readonly tone?: 'ok' | 'warning' | undefined;
  /**
   * One button, e.g. "Rückgängig"; a tap on it closes the message first. It runs as a transition,
   * so an unexpected error reaches the error page (ADR-025).
   */
  readonly action?:
    { readonly label: string; readonly onClick: () => void | Promise<void> } | undefined;
  readonly durationMs: number;
  /** How long its time waits before it starts, `LOOK_HOLD_MS` or nothing. */
  readonly holdMs?: number | undefined;
};

/** Draws a sheet over the page; `close` takes it away again. */
export type SheetRender = (close: () => void) => ReactNode;

type Messages = {
  /** Shows a message; one at a time, the next comes once the last has gone. */
  readonly show: (message: AppMessage) => void;
  /** Opens a sheet that outlives the page it came from, e.g. restoring after deleting. */
  readonly openSheet: (render: SheetRender) => void;
};

const MessagesContext = createContext<Messages | null>(null);

/**
 * Holds the floating messages and sheets that must survive a change of page (design I5-B): after
 * deleting, the app goes back to the list and the message with "Wiederherstellen" floats there.
 * Part of the frame (AppLayout); the message floats over the page and moves nothing.
 */
export function MessageHost({
  isOverStart = false,
  children,
}: {
  /** Whether the start is shown, so the message lies over its hints (K-37 T2). */
  readonly isOverStart?: boolean;
  readonly children: ReactNode;
}): React.JSX.Element {
  const [message, setMessage] = useState<(AppMessage & { readonly key: number }) | null>(null);
  const [sheet, setSheet] = useState<{ readonly key: number; readonly render: SheetRender } | null>(
    null,
  );
  const count = useRef(0);
  const [, startTransition] = useTransition();
  const [messages] = useState<Messages>(() => ({
    show: (next) => {
      count.current += 1;
      setMessage({ ...next, key: count.current });
    },
    openSheet: (render) => {
      count.current += 1;
      setSheet({ key: count.current, render });
    },
  }));
  return (
    <MessagesContext value={messages}>
      {children}
      {sheet !== null && (
        <Fragment key={sheet.key}>
          {sheet.render(() => {
            setSheet((shown) => (shown?.key === sheet.key ? null : shown));
          })}
        </Fragment>
      )}
      <AnimatePresence mode="wait">
        {message !== null && (
          <FloatingBanner
            key={message.key}
            tone={message.tone}
            symbol={message.symbol}
            title={message.title}
            text={message.text}
            action={
              message.action === undefined
                ? undefined
                : {
                    label: message.action.label,
                    onClick: () => {
                      setMessage((shown) => (shown?.key === message.key ? null : shown));
                      const { action } = message;
                      if (action !== undefined) {
                        startTransition(async () => {
                          await action.onClick();
                        });
                      }
                    },
                  }
            }
            durationMs={message.durationMs}
            holdMs={message.holdMs}
            isOverStart={isOverStart}
            onClose={() => {
              setMessage((shown) => (shown?.key === message.key ? null : shown));
            }}
          />
        )}
      </AnimatePresence>
    </MessagesContext>
  );
}

/**
 * The floating messages of the app. Only inside `MessageHost`, which the frame provides.
 */
export function useMessages(): Messages {
  const messages = use(MessagesContext);
  if (messages === null) {
    throw new Error('useMessages needs a MessageHost');
  }
  return messages;
}
