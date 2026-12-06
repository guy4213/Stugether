"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftIcon, BellIcon, ClockIcon, TargetIcon } from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import { PersonAvatar } from "@/components/ui/person-avatar";
import { JoinRoomButton } from "@/components/rooms/join-room-button";
import { watchRoomSeatAction } from "@/lib/rooms/actions";
import { rsvpSessionAction } from "@/lib/rooms/session-actions";
import { relativeTimeHe, timeHe } from "@/lib/ui/format";
import type { RoomCardData } from "@/lib/rooms/directory-queries";

const BASE_BTN =
  "inline-flex h-[42px] items-center justify-center shrink-0 gap-2 rounded-full px-5 text-[15px] whitespace-nowrap font-bold transition-colors disabled:opacity-60";
// The course page card (Figma "עמוד קורס פנימי").
const COURSE_BTN =
  "inline-flex items-center justify-center shrink-0 gap-[8.72px] rounded-full px-[19.6px] py-[9.8px] text-[16.36px] leading-tight whitespace-nowrap font-bold transition-colors disabled:opacity-60 [&_.lucide-arrow-left]:size-3 [&_.lucide-bell]:size-3.5 [&.bg-white]:font-semibold";

function StatusPill({ room }: { room: RoomCardData }) {
  const base = "inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-semibold";
  switch (room.status) {
    case "live":
      return (
        <span className={cn(base, "bg-success-soft text-success-ink")}>
          <span className="size-1.5 rounded-full bg-success" aria-hidden />
          פעיל
        </span>
      );
    case "full":
      return (
        <span className={cn(base, "bg-surface-2 text-muted-foreground")}>
          <span className="size-1.5 rounded-full bg-muted-foreground" aria-hidden />
          החדר מלא
        </span>
      );
    case "upcoming":
      return (
        <span className={cn(base, "px-0 text-primary")}>
          <span className="size-1.5 rounded-full bg-primary" aria-hidden />
          מתחיל ב-{timeHe(room.session!.startsAt)}
        </span>
      );
    case "waiting":
      return (
        <span className={cn(base, "bg-primary-tint text-primary-strong")}>
          <span className="size-1.5 rounded-full bg-primary" aria-hidden />
          {room.isMember ? "לומד/ת לבד · אפשר להזמין" : "לומד/ת לבד · אפשר להצטרף"}
        </span>
      );
    default:
      return null;
  }
}

function RoomAction({ room, course = false }: { room: RoomCardData; course?: boolean }) {
  const PRIMARY_BTN = course ? COURSE_BTN : BASE_BTN;
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [watching, setWatching] = useState(room.watching);
  const [rsvp, setRsvp] = useState(room.session?.myRsvp ?? null);

  if (!room.isMember) {
    if (room.status === "full") {
      return (
        <button
          type="button"
          disabled={pending}
          aria-pressed={watching}
          onClick={() =>
            startTransition(async () => {
              const result = await watchRoomSeatAction(room.id, !watching);
              if (!result.ok) {
                toast.error(result.error ?? "משהו השתבש");
                return;
              }
              setWatching(!watching);
              toast.success(watching ? "לא נעדכן עוד על החדר הזה" : "נעדכן אותך כשיתפנה מקום");
            })
          }
          className={cn(
            PRIMARY_BTN,
            watching
              ? "border-[1.5px] border-success bg-success-soft text-success-ink"
              : "border-[1.5px] border-primary bg-white text-primary hover:bg-primary-soft",
          )}
        >
          <BellIcon className="size-4" aria-hidden />
          {watching ? "נעדכן כשמתפנה" : "עדכנו כשמתפנה"}
        </button>
      );
    }
    return (
      <JoinRoomButton
        roomId={room.id}
        live={room.live}
        requested={room.requested}
        className={cn(PRIMARY_BTN, "bg-primary text-white hover:bg-primary-strong")}
      >
        כניסה לחדר
        <ArrowLeftIcon className="size-4" aria-hidden />
      </JoinRoomButton>
    );
  }

  // My room with a session coming up (not in session yet): "רישום תזכורת".
  if (room.session && !room.live) {
    const coming = rsvp === "accepted";
    return (
      <button
        type="button"
        disabled={pending}
        aria-pressed={coming}
        onClick={() =>
          startTransition(async () => {
            const next = coming ? "declined" : "accepted";
            const result = await rsvpSessionAction(room.id, room.session!.id, next);
            if (!result.ok) {
              toast.error(result.error ?? "משהו השתבש");
              return;
            }
            setRsvp(next);
            toast.success(coming ? "ביטלת את ההרשמה למפגש" : "נרשמת למפגש");
            router.refresh();
          })
        }
        className={cn(
          PRIMARY_BTN,
          coming
            ? "border-[1.5px] border-success bg-success-soft text-success-ink"
            : "border-[1.5px] border-primary bg-white text-primary hover:bg-primary-soft",
        )}
      >
        <BellIcon className="size-4" aria-hidden />
        {coming ? "נרשמת+תזכורת" : "רישום תזכורת"}
      </button>
    );
  }

  return (
    <Link
      prefetch={false}
      href={`/rooms/${room.id}`}
      className={cn(PRIMARY_BTN, "bg-primary text-white hover:bg-primary-strong")}
    >
      כניסה לחדר
      <ArrowLeftIcon className="size-4" aria-hidden />
    </Link>
  );
}

// A room on the course page (Figma "עמוד קורס פנימי"): the course as a chip,
// "פעיל" / "החדר מלא" only, a blue border on the selected card and a gray one
// on hover, and a name + match tooltip on each participant.
function CourseRoomCard({
  room,
  selected,
  matchById,
}: {
  room: RoomCardData;
  selected: boolean;
  matchById: Record<string, number>;
}) {
  const title = room.topic ?? room.name;
  const goal = room.session?.note ?? (room.topic ? room.name : null);
  const time = room.session
    ? `${timeHe(room.session.startsAt)}-${timeHe(room.session.endsAt)}`
    : null;
  const extra = Math.max(0, room.memberCount - room.people.length);
  const badge =
    "inline-flex items-center gap-[6.5px] rounded-full px-[10.9px] py-[3.27px] text-[13.09px] leading-normal whitespace-nowrap";

  return (
    <article
      className={cn(
        "flex h-[294px] flex-col rounded-[23.7px] border-[1.56px] bg-white px-[31.6px] pt-[27.9px] pb-10 shadow-cp-card transition-colors",
        selected
          ? "border-primary"
          : "border-transparent focus-within:border-cp-hover hover:border-cp-hover",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        {room.courseName && (
          <span className={cn(badge, "min-w-0 truncate bg-cp-bg font-medium text-primary")}>
            {room.courseName}
          </span>
        )}
        {room.status === "live" && (
          <span className={cn(badge, "ms-auto bg-cp-green-tint font-bold text-cp-green-ink")}>
            <span className="size-[6.5px] rounded-full bg-current" aria-hidden />
            פעיל
          </span>
        )}
        {room.status === "full" && (
          <span className={cn(badge, "ms-auto bg-cp-full font-medium text-cp-muted-2")}>
            <span className="size-[6.5px] rounded-full bg-current" aria-hidden />
            החדר מלא
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-col items-start gap-[4.36px] pt-[19.6px] pb-6">
        <span className="text-[13.09px] font-medium text-cp-muted-2">נושא המפגש</span>
        <h3 className="max-w-full truncate text-[21.8px] font-bold text-cp-text">
          {room.isMember ? (
            <Link prefetch={false} href={`/rooms/${room.id}`} className="hover:text-primary">
              {title}
            </Link>
          ) : (
            title
          )}
        </h3>
        {goal && (
          <p className="flex max-w-full items-center gap-[6.5px] text-[14.18px] text-cp-text">
            <TargetIcon className="size-[15px] shrink-0 text-primary" aria-hidden />
            <span className="truncate">
              <span className="font-medium">מטרת המפגש:</span> {goal}
            </span>
          </p>
        )}
        {time && (
          <p className="flex items-center gap-[6.5px] text-[14.18px] text-cp-text">
            <ClockIcon className="size-[13px] shrink-0 text-primary" aria-hidden />
            <span dir="ltr">{time}</span>
          </p>
        )}
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t-[1.09px] border-cp-line pt-[17.45px]">
        <ul className="flex items-center" aria-label={`${room.memberCount} משתתפים`}>
          {room.people.slice(0, 4).map((p) => (
            <li
              key={p.id}
              className="group/p relative -ms-[8.72px] first:ms-0 focus-within:z-10 hover:z-10"
            >
              <span
                tabIndex={0}
                aria-describedby={`tip-${room.id}-${p.id}`}
                className="block rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                <PersonAvatar
                  id={p.id}
                  name={p.name}
                  avatarPath={p.avatarPath}
                  className="size-[34.9px] text-[11px] transition-all group-focus-within/p:size-[43.74px] group-focus-within/p:ring-2 group-focus-within/p:ring-primary group-hover/p:size-[43.74px] group-hover/p:ring-2 group-hover/p:ring-primary"
                />
              </span>
              <span
                id={`tip-${room.id}-${p.id}`}
                role="tooltip"
                className="pointer-events-none invisible absolute start-1/2 bottom-full z-20 flex flex-col items-center pb-1.5 opacity-0 transition-opacity group-focus-within/p:visible group-focus-within/p:opacity-100 group-hover/p:visible group-hover/p:opacity-100 ltr:-translate-x-1/2 rtl:translate-x-1/2"
              >
                <span className="flex items-center gap-2 rounded-[10px] bg-cp-tooltip py-[7px] ps-3 pe-2 shadow-cp-tooltip">
                  <span className="text-[13px] font-semibold whitespace-nowrap text-white">
                    {p.name}
                  </span>
                  {matchById[p.id] !== undefined && (
                    <span className="rounded-full bg-cp-match-soft px-[7px] py-px text-xs font-bold text-primary">
                      {matchById[p.id]}%
                    </span>
                  )}
                </span>
                <span
                  aria-hidden
                  className="h-1.5 w-3 bg-cp-tooltip [clip-path:polygon(0_0,100%_0,50%_100%)]"
                />
              </span>
            </li>
          ))}
          {extra > 0 && (
            <li className="-ms-[8.72px] flex size-[34.9px] items-center justify-center rounded-full border-2 border-white bg-violet-soft text-[11px] font-bold text-violet-ink">
              +{extra}
            </li>
          )}
        </ul>
        <RoomAction room={room} course />
      </div>
    </article>
  );
}

// A room card. "directory" = the rooms page (Figma "כרטיסיות טאב חדרי
// לימוד"); "course" = the course page (Figma "עמוד קורס פנימי").
export function RoomCard({
  room,
  variant = "directory",
  selected = false,
  matchById = {},
}: {
  room: RoomCardData;
  variant?: "directory" | "course";
  selected?: boolean;
  matchById?: Record<string, number>;
}) {
  if (variant === "course") {
    return <CourseRoomCard room={room} selected={selected} matchById={matchById} />;
  }
  return <DirectoryRoomCard room={room} />;
}

function DirectoryRoomCard({ room }: { room: RoomCardData }) {
  const title = room.topic ?? room.name;
  const goal = room.session?.note ?? (room.topic ? room.name : null);
  const time = room.session
    ? `${timeHe(room.session.startsAt)}–${timeHe(room.session.endsAt)}`
    : room.lastActivityAt
      ? `פעילות אחרונה ${relativeTimeHe(room.lastActivityAt)}`
      : null;
  const extra = Math.max(0, room.memberCount - room.people.length);

  return (
    <article
      className={cn(
        "flex h-full min-h-[300px] flex-col rounded-[24px] bg-card px-8 pt-8 pb-7 shadow-card",
        room.status === "live" && "border-[1.5px] border-primary",
        room.status === "full" && "border-[1.5px] border-muted-foreground/60",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        {room.courseName && (
          // The course is the first thing people scan for (client QA 11.2026).
          <p className="line-clamp-2 min-w-0 text-lg leading-snug font-extrabold text-primary-strong">
            {room.courseName}
          </p>
        )}
        <span className="ms-auto shrink-0">
          <StatusPill room={room} />
        </span>
      </div>

      <p className="mt-6 text-[11px] text-muted-foreground">נושא המפגש</p>
      <h3 className="truncate text-xl leading-tight font-bold">
        {room.isMember ? (
          <Link prefetch={false} href={`/rooms/${room.id}`} className="hover:text-primary">
            {title}
          </Link>
        ) : (
          title
        )}
      </h3>
      <ul className="mt-3 flex flex-col gap-2.5 pb-6 text-[13px] text-foreground">
        {goal && (
          <li className="flex items-center gap-1.5">
            <TargetIcon className="size-4 shrink-0 text-primary" aria-hidden />
            <span className="truncate">
              <span className="font-medium">מטרת המפגש:</span> {goal}
            </span>
          </li>
        )}
        {time && (
          <li className="flex items-center gap-1.5">
            <ClockIcon className="size-4 shrink-0 text-primary" aria-hidden />
            <span className="truncate">{time}</span>
          </li>
        )}
        {!room.isMember && room.creatorName && (
          <li className="truncate text-xs text-muted-foreground">
            נפתח ע״י {room.creatorName} · {room.memberCount}/4 משתתפים
          </li>
        )}
      </ul>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-divider pt-6">
        <span className="flex items-center" aria-label={`${room.memberCount} משתתפים`}>
          {room.people.slice(0, 4).map((p) => (
            <PersonAvatar
              key={p.id}
              id={p.id}
              name={p.name}
              avatarPath={p.avatarPath}
              className="-ms-2 size-9 border-2 border-white text-[11px] first:ms-0"
            />
          ))}
          {extra > 0 && (
            <span className="-ms-2 flex size-9 items-center justify-center rounded-full border-2 border-white bg-violet-soft text-[11px] font-bold text-violet-ink">
              +{extra}
            </span>
          )}
        </span>
        <RoomAction room={room} />
      </div>
    </article>
  );
}
