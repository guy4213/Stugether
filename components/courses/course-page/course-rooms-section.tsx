"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { cn } from "cn";
import { RoomCard } from "@/components/rooms/room-card";
import { CreateRoomForm } from "@/components/courses/create-room-form";
import type { RoomCardData } from "@/lib/rooms/directory-queries";

type View = "active" | "all";

// "חדרים" on the course page (Figma "עמוד קורס פנימי"): active ("פעיל") rooms
// or all of them, "+ לפתיחת חדר" and "לכל החדרים". The room I'm in is the
// selected (blue) card. `limit` = the overview shows one row.
export function CourseRoomsSection({
  courseId,
  rooms,
  matchById,
  topics,
  defaultTopicIds,
  limit,
  allHref,
}: {
  courseId: string;
  rooms: RoomCardData[];
  matchById: Record<string, number>;
  topics: { id: string; title: string }[];
  defaultTopicIds: string[];
  limit?: number;
  allHref?: string;
}) {
  const liveCount = rooms.filter((r) => r.status === "live").length;
  // "חדרים פעילים" first, as drawn — unless nothing is active right now.
  const [view, setView] = useState<View>(liveCount > 0 ? "active" : "all");
  const [createOpen, setCreateOpen] = useState(false);

  const filtered = view === "active" ? rooms.filter((r) => r.status === "live") : rooms;
  const shown = limit ? filtered.slice(0, limit) : filtered;
  const selectedId = shown.find((r) => r.isMember)?.id ?? null;

  return (
    <section aria-labelledby="rooms-title" className="flex flex-col gap-[11px]">
      <div className="flex min-h-10 flex-wrap items-center gap-3.5">
        <h2 id="rooms-title" className="text-[22px] leading-8 font-bold text-cp-text">
          חדרים
        </h2>
        <div
          role="group"
          aria-label="סינון חדרים"
          className="flex gap-1 rounded-[22px] bg-white p-1"
        >
          {(
            [
              ["active", "חדרים פעילים"],
              ["all", "כל החדרים"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={view === id}
              onClick={() => setView(id)}
              className={cn(
                "h-8 rounded-[18px] px-[18px] text-base whitespace-nowrap transition-colors",
                view === id
                  ? "bg-primary font-bold text-white"
                  : "text-cp-text hover:bg-cp-surface",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="ms-auto flex items-center gap-[22px]">
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="min-w-32 rounded-[9.75px] bg-primary px-[12.2px] py-[7.85px] text-[17px] font-semibold whitespace-nowrap text-white transition-colors hover:bg-primary-strong"
          >
            + לפתיחת חדר
          </button>
          {allHref && (
            <Link
              href={allHref}
              scroll={false}
              className="flex items-center gap-2.5 text-base font-bold whitespace-nowrap text-primary hover:underline"
            >
              לכל החדרים
              <ArrowLeftIcon className="size-3" strokeWidth={2.4} aria-hidden />
            </Link>
          )}
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="flex min-h-[160px] flex-col items-center justify-center gap-1 rounded-[23.7px] bg-white p-6 text-center shadow-cp-card">
          <p className="text-base font-bold text-cp-text">
            {view === "active" ? "אין כרגע חדרים פעילים בקורס" : "אין עדיין חדרים בקורס"}
          </p>
          <p className="text-sm text-cp-muted">פתחו חדר וחברי הקורס יקבלו התראה.</p>
        </div>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(340px,100%),1fr))] items-center gap-x-[23.95px] gap-y-5">
          {shown.map((room) => (
            <RoomCard
              key={room.id}
              room={room}
              variant="course"
              selected={room.id === selectedId}
              matchById={matchById}
            />
          ))}
        </div>
      )}

      <CreateRoomForm
        courseId={courseId}
        trigger="none"
        open={createOpen}
        onOpenChange={setCreateOpen}
        topics={topics}
        defaultTopicIds={defaultTopicIds}
      />
    </section>
  );
}
