"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CreateRoomForm } from "@/components/courses/create-room-form";
import { setCourseCompleted, unenrollFromCourse } from "@/lib/courses/actions";

const ITEM =
  "gap-2.5 rounded-lg px-2.5 py-2 text-sm text-cp-text focus:bg-cp-surface [&_svg]:size-3 [&_svg]:stroke-[2.2]";

// The "⋯" on the course card cover (Figma "עמוד קורס פנימי מצב אופציות
// פתוחות"): open a room, mark as completed (or undo), remove the course (with a
// confirmation). Radix closes it on Esc / click outside and returns focus.
export function CourseActionsMenu({
  courseId,
  courseName,
  isCompleted,
  topics,
  defaultTopicIds,
}: {
  courseId: string;
  courseName: string;
  isCompleted: boolean;
  topics: { id: string; title: string }[];
  defaultTopicIds: string[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [roomOpen, setRoomOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  function toggleCompleted() {
    startTransition(async () => {
      const result = await setCourseCompleted(courseId, !isCompleted);
      if (!result.ok) {
        toast.error(result.error ?? "משהו השתבש");
        return;
      }
      toast.success(isCompleted ? "הסימון בוטל" : "הקורס סומן כהושלם");
      router.refresh();
    });
  }

  function remove() {
    startTransition(async () => {
      const result = await unenrollFromCourse(courseId);
      if (!result.ok) {
        toast.error(result.error ?? "משהו השתבש");
        return;
      }
      setConfirmOpen(false);
      toast.success("הקורס הוסר מהקורסים שלך");
      router.refresh();
    });
  }

  return (
    <>
      <DropdownMenu dir="rtl">
        <DropdownMenuTrigger
          aria-label={`אפשרויות לקורס ${courseName}`}
          disabled={pending}
          className="flex size-[42px] items-center justify-center rounded-[14px] bg-white text-[21px] leading-none font-extrabold text-cp-ink outline-none focus-visible:ring-3 focus-visible:ring-white/60"
        >
          <span aria-hidden>⋯</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          sideOffset={6}
          className="flex w-[220px] flex-col gap-0.5 rounded-[14px] border-0 p-1.5 shadow-cp-menu"
        >
          <DropdownMenuItem className={ITEM} onSelect={() => setRoomOpen(true)}>
            <PlusIcon aria-hidden />
            פתיחת חדר לימוד
          </DropdownMenuItem>
          <DropdownMenuItem className={ITEM} onSelect={toggleCompleted}>
            <CheckIcon aria-hidden />
            {isCompleted ? "ביטול סימון כהושלם" : "סימון כהושלם"}
          </DropdownMenuItem>
          <DropdownMenuSeparator className="mx-0 my-0 bg-cp-line" />
          <DropdownMenuItem
            variant="destructive"
            className={cn(ITEM, "text-cp-danger focus:text-cp-danger")}
            onSelect={() => setConfirmOpen(true)}
          >
            <Trash2Icon aria-hidden />
            הסרת הקורס
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <CreateRoomForm
        courseId={courseId}
        trigger="none"
        open={roomOpen}
        onOpenChange={setRoomOpen}
        topics={topics}
        defaultTopicIds={defaultTopicIds}
      />

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent dir="rtl" className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>להסיר את הקורס?</DialogTitle>
            <DialogDescription>
              &quot;{courseName}&quot; יוסר מהקורסים שלך. אפשר להירשם אליו שוב בכל זמן.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:justify-start">
            <Button variant="destructive" disabled={pending} onClick={remove}>
              הסרת הקורס
            </Button>
            <Button variant="outline" disabled={pending} onClick={() => setConfirmOpen(false)}>
              ביטול
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
