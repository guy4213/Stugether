"use client";

import { useTransition } from "react";
import { CheckIcon } from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { updateTopicStatus } from "@/lib/topics/actions";
import type { TopicStatus } from "@/lib/repositories/topics";
import type { TopicWithState } from "@/lib/courses/topic-state";

// "המסלול שלי בקורס" (Figma "עמוד קורס פנימי"): a gradient strip, the current
// topic as a white pill, the others as line → circle → label (✓ when
// mastered, dashed when upcoming). Scrolls sideways. Each step opens a small
// menu to update the topic (enrolled students only).
export function TopicStepper({
  courseId,
  topics,
  editable,
}: {
  courseId: string;
  topics: TopicWithState[];
  editable: boolean;
}) {
  const [pending, startTransition] = useTransition();

  function setStatus(topicId: string, status: TopicStatus | null) {
    startTransition(async () => {
      const result = await updateTopicStatus(courseId, topicId, status);
      if (!result.ok) toast.error(result.error);
    });
  }

  if (topics.length === 0) return null;

  return (
    <ol
      aria-label="נושאי הקורס"
      aria-busy={pending}
      className="relative scrollbar-none flex h-16 items-center gap-3 overflow-x-auto rounded-[14px] bg-cp-stepper ps-[35px] pe-6 whitespace-nowrap"
    >
      {topics.map((topic, i) => {
        const current = topic.state === "current";
        const step = current ? (
          <span className="flex h-8 items-center gap-2 rounded-full bg-white ps-4 pe-3.5 text-sm font-extrabold text-cp-step-ink">
            <span className="size-2.5 rounded-full bg-primary shadow-[0_0_0_3px_var(--color-cp-step-ring)]" />
            {topic.title} • עכשיו
          </span>
        ) : (
          <span className="flex items-center gap-2.5 text-[13px] font-bold text-white">
            {i > 0 && <span aria-hidden className="h-0.5 w-[22px] rounded-sm bg-white/55" />}
            {topic.state === "mastered" ? (
              <span className="flex size-5 items-center justify-center rounded-full bg-white text-cp-teal">
                <CheckIcon className="size-3" strokeWidth={3} aria-hidden />
              </span>
            ) : (
              <span
                aria-hidden
                className={cn(
                  "size-5 rounded-full border-[1.6px] border-white/90",
                  topic.state === "started" ? "bg-white/25" : "border-dashed",
                )}
              />
            )}
            {topic.title}
          </span>
        );

        return (
          <li key={topic.id} className="flex shrink-0 items-center">
            <span className="sr-only">
              {topic.state === "mastered"
                ? "(נשלט)"
                : topic.state === "upcoming"
                  ? "(בהמשך)"
                  : "(בתהליך)"}
            </span>
            {editable ? (
              <Popover>
                <PopoverTrigger className="rounded-full outline-none focus-visible:ring-3 focus-visible:ring-white/60">
                  {step}
                </PopoverTrigger>
                <PopoverContent align="center" className="w-48 p-1.5">
                  <p className="px-2 py-1.5 text-sm font-semibold">{topic.title}</p>
                  <StepAction
                    disabled={topic.state === "mastered"}
                    onClick={() => setStatus(topic.id, "mastered")}
                  >
                    סימון כנשלט
                  </StepAction>
                  <StepAction
                    disabled={topic.state === "current" || topic.state === "started"}
                    onClick={() => setStatus(topic.id, "in_progress")}
                  >
                    התחלת הנושא
                  </StepAction>
                  <StepAction
                    disabled={topic.state === "upcoming"}
                    onClick={() => setStatus(topic.id, null)}
                  >
                    איפוס
                  </StepAction>
                </PopoverContent>
              </Popover>
            ) : (
              step
            )}
          </li>
        );
      })}
    </ol>
  );
}

function StepAction({
  children,
  disabled,
  onClick,
}: {
  children: React.ReactNode;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="flex w-full rounded-md px-2 py-1.5 text-start text-sm hover:bg-accent disabled:pointer-events-none disabled:opacity-40"
    >
      {children}
    </button>
  );
}
