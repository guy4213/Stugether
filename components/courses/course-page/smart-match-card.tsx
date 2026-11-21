"use client";

import { useState } from "react";
import { AvatarStack, type StackPerson } from "@/components/ui/avatar-stack";
import { CreateRoomForm } from "@/components/courses/create-room-form";

// "התאמה חכמה" (Figma "עמוד קורס פנימי"): the best-matched classmates and a
// shortcut to open a room in this course.
export function SmartMatchCard({
  courseId,
  people,
  topics,
  defaultTopicIds,
}: {
  courseId: string;
  people: StackPerson[];
  topics: { id: string; title: string }[];
  defaultTopicIds: string[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <section className="rounded-[26px] border border-cp-violet-line bg-cp-light p-5">
      <p className="text-xs font-extrabold text-primary">התאמה חכמה</p>
      <p className="mb-3.5 text-[17px] font-extrabold text-cp-ink">
        רוצה ללמוד עם חברים את אותו הקורס?
      </p>
      <div className="flex items-center justify-between gap-3">
        <AvatarStack people={people} size="match" />
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="ms-auto rounded-[14px] bg-primary px-3.5 py-[9px] text-sm font-bold whitespace-nowrap text-white drop-shadow-[0_6px_8px_rgba(124,77,219,.28)] transition-colors hover:bg-primary-strong"
        >
          לפתיחת חדר לימוד ←
        </button>
      </div>
      <CreateRoomForm
        courseId={courseId}
        trigger="none"
        open={open}
        onOpenChange={setOpen}
        topics={topics}
        defaultTopicIds={defaultTopicIds}
      />
    </section>
  );
}
