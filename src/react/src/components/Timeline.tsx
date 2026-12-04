import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../utils";
import { StatusBadge } from "./Badge";
import type { StatusKey } from "./Badge";

const TIMELINE_CLASS: Record<StatusKey, string> = {
  succeeded: "au-timeline__item--succeeded",
  running: "au-timeline__item--running",
  waiting: "au-timeline__item--waiting",
  failed: "au-timeline__item--failed",
  cancelled: "au-timeline__item--cancelled",
  queued: "au-timeline__item--queued",
};

export interface TimelineEvent {
  id: string;
  /** A timestamp or "pending". */
  time?: ReactNode;
  title: ReactNode;
  body?: ReactNode;
  status?: StatusKey;
  /** Extra tags next to the status badge. */
  meta?: ReactNode;
  /** Longer detail (payloads) shown under the event. */
  detail?: ReactNode;
}

export interface TimelineProps extends HTMLAttributes<HTMLOListElement> {
  events: TimelineEvent[];
  compact?: boolean;
  /** Show the status badge in each event (default true). */
  showStatus?: boolean;
}

/** A vertical list of run events with square status markers. */
export function Timeline({ events, compact, showStatus = true, className, ...rest }: TimelineProps) {
  return (
    <ol {...rest} className={cx("au-timeline", compact && "au-timeline--compact", className)}>
      {events.map((event) => (
        <li key={event.id} className={cx("au-timeline__item", event.status && TIMELINE_CLASS[event.status])}>
          <span className="au-timeline__marker" />
          <div className="au-timeline__head">
            {event.time ? <span className="au-timeline__time">{event.time}</span> : null}
            <span className="au-timeline__title">{event.title}</span>
          </div>
          {event.body ? <p className="au-timeline__body">{event.body}</p> : null}
          {(showStatus && event.status) || event.meta ? (
            <div className="au-timeline__meta">
              {showStatus && event.status ? <StatusBadge status={event.status} size="sm" /> : null}
              {event.meta}
            </div>
          ) : null}
          {event.detail ? <div className="au-timeline__detail">{event.detail}</div> : null}
        </li>
      ))}
    </ol>
  );
}
