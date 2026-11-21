"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { updateTopicStatus } from "@/lib/topics/actions";
import type { TopicStatus } from "@/lib/repositories/topics";
import type { TopicWithState } from "@/lib/courses/topic-state";

// "המסלול שלי בקורס" (Figma "עמוד קורס פנימי"): a gradient strip, the current
// topic as a white pill, the others as line → circle → label (✓ when
// mastered, dashed when upcoming). Scrolls sideways — by touch/trackpad, by a
// plain mouse wheel (mapped to horizontal) and by edge arrows — and starts
// with the current topic centered. Each step opens a small menu to update the
// topic (enrolled students only).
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
  const listRef = useRef<HTMLOListElement>(null);
  // Physical sides: in RTL the strip starts at the right and continues left.
  const [more, setMore] = useState({ left: false, right: false });

  const updateEdges = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    // RTL scrollLeft runs from 0 (start, right edge) down to -max.
    const fromStart = Math.abs(el.scrollLeft);
    setMore({ right: fromStart > 1, left: max - fromStart > 1 });
  }, []);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;

    // Center the current topic without moving the page vertically.
    const current = el.querySelector<HTMLElement>("[data-current]");
    if (current) {
      const box = el.getBoundingClientRect();
      const item = current.getBoundingClientRect();
      el.scrollLeft += item.left + item.width / 2 - (box.left + box.width / 2);
    }
    updateEdges();

    // A plain mouse wheel scrolls the strip sideways; at either end the page
    // keeps scrolling as usual.
    function onWheel(e: WheelEvent) {
      if (!el || Math.abs(e.deltaX) >= Math.abs(e.deltaY) || e.shiftKey) return;
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 0) return;
      const fromStart = Math.abs(el.scrollLeft);
      const forward = e.deltaY > 0;
      if ((forward && fromStart >= max - 1) || (!forward && fromStart <= 1)) return;
      e.preventDefault();
      el.scrollLeft -= e.deltaY; // forward in RTL = toward negative scrollLeft
    }

    const resize = new ResizeObserver(updateEdges);
    resize.observe(el);
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      resize.disconnect();
      el.removeEventListener("wheel", onWheel);
    };
  }, [updateEdges, topics.length]);

  function scrollByPage(direction: "left" | "right") {
    const el = listRef.current;
    if (!el) return;
    const step = el.clientWidth * 0.7;
    el.scrollBy({ left: direction === "left" ? -step : step, behavior: "smooth" });
  }

  function setStatus(topicId: string, status: TopicStatus | null) {
    startTransition(async () => {
      const result = await updateTopicStatus(courseId, topicId, status);
      if (!result.ok) toast.error(result.error);
    });
  }

  if (topics.length === 0) return null;

  return (
    <div className="relative overflow-hidden rounded-[14px] bg-cp-stepper">
      <ol
        ref={listRef}
        onScroll={updateEdges}
        aria-label="נושאי הקורס"
        aria-busy={pending}
        className="relative scrollbar-none flex h-16 items-center gap-3 overflow-x-auto overscroll-x-contain ps-[35px] pe-6 whitespace-nowrap"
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
            <li
              key={topic.id}
              data-current={current || undefined}
              className="flex shrink-0 items-center"
            >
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
      {more.right && (
        <EdgeArrow side="right" label="נושאים קודמים" onClick={() => scrollByPage("right")} />
      )}
      {more.left && (
        <EdgeArrow side="left" label="נושאים הבאים" onClick={() => scrollByPage("left")} />
      )}
    </div>
  );
}

// Physical sides on purpose: they follow the scroll direction, which the
// gradient's colors (blue right, green left) also follow.
function EdgeArrow({
  side,
  label,
  onClick,
}: {
  side: "left" | "right";
  label: string;
  onClick: () => void;
}) {
  const Icon = side === "left" ? ChevronLeftIcon : ChevronRightIcon;
  return (
    <div
      dir="ltr"
      className={cn(
        "pointer-events-none absolute inset-y-0 flex w-16 items-center",
        side === "left"
          ? "left-0 justify-start bg-linear-to-r from-[#3cc39a] to-transparent ps-2"
          : "right-0 justify-end bg-linear-to-l from-[#2f6ff0] to-transparent pe-2",
      )}
    >
      <button
        type="button"
        aria-label={label}
        onClick={onClick}
        className="pointer-events-auto flex size-8 items-center justify-center rounded-full bg-white text-cp-step-ink shadow-[0_6px_14px_-6px_rgba(15,27,51,.5)] outline-none hover:bg-white/90 focus-visible:ring-3 focus-visible:ring-white/70"
      >
        <Icon className="size-4" strokeWidth={2.6} aria-hidden />
      </button>
    </div>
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
