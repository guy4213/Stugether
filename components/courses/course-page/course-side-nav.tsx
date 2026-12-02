"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDownIcon, ListIcon, SmartphoneIcon, UsersIcon } from "lucide-react";
import { cn } from "cn";

export type CourseTab = "overview" | "syllabus" | "rooms" | "partners";

// The main column of app/(app)/courses/[id]/page.tsx, scrolled into view after
// picking a section below xl. Not exported: a value exported from a client
// module reaches a Server Component as a client reference, not as a string.
const COURSE_SECTION_ID = "course-section";

function OverviewIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden
    >
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="3.2" fill="currentColor" />
    </svg>
  );
}

interface NavItem {
  id: CourseTab;
  label: string;
  icon: React.ReactNode;
  box: string;
  counter?: { value: number; tone: string };
}

const ROW = "flex w-full items-center gap-3 rounded-[14px] px-3.5 py-[11px] text-lg font-semibold";

// The course sections in the sidebar (Figma "עמוד קורס פנימי"): an icon box,
// the label, and a counter on rooms / members. Same ?tab= as before.
// From xl the list is always open beside the content. Below xl the sidebar
// stacks above the content, so the list is a dropdown: the button shows the
// open section, the other sections slide open under it, and picking one
// scrolls to its content.
export function CourseSideNav({
  courseId,
  active,
  roomCount,
  memberCount,
}: {
  courseId: string;
  active: CourseTab;
  roomCount: number;
  memberCount: number;
}) {
  const [open, setOpen] = useState(false);
  const scrollOnChange = useRef(false);
  const listId = useId();

  useEffect(() => {
    if (!scrollOnChange.current) return;
    scrollOnChange.current = false;
    if (window.matchMedia("(min-width: 80rem)").matches) return;
    document
      .getElementById(COURSE_SECTION_ID)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [active]);

  const items: NavItem[] = [
    { id: "overview", label: "סקירה", icon: <OverviewIcon />, box: "bg-primary text-white" },
    {
      id: "syllabus",
      label: "סילבוס ונושאים",
      icon: <ListIcon className="size-4" aria-hidden />,
      box: "bg-cp-surface text-cp-slate",
    },
    {
      id: "rooms",
      label: "חדרי לימוד",
      icon: <SmartphoneIcon className="size-4" aria-hidden />,
      box: "bg-cp-teal-soft text-cp-teal",
      counter: { value: roomCount, tone: "bg-cp-teal-soft text-cp-teal" },
    },
    {
      id: "partners",
      label: "חברי הקורס",
      icon: <UsersIcon className="size-4" aria-hidden />,
      box: "bg-cp-pink-soft text-cp-pink",
      counter: { value: memberCount, tone: "bg-cp-surface text-cp-slate" },
    },
  ];
  const current = items.find((item) => item.id === active) ?? items[0];

  return (
    <nav
      aria-label="אזורי הקורס"
      className="flex flex-col rounded-[26px] bg-white p-2.5 drop-shadow-[0_8px_14px_rgba(16,24,64,.06)]"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((o) => !o)}
        className={cn(ROW, "bg-cp-tint text-start text-primary xl:hidden")}
      >
        <RowContent item={current} />
        <ChevronDownIcon
          className={cn("size-5 shrink-0 transition-transform", open && "rotate-180")}
          strokeWidth={2.2}
          aria-hidden
        />
      </button>

      {/* grid-rows 0fr → 1fr animates the height; `invisible` keeps the
          closed links out of the tab order. Always open from xl. */}
      <div
        id={listId}
        className={cn(
          "grid transition-[grid-template-rows,visibility] duration-200 xl:visible xl:grid-rows-[1fr]",
          open ? "grid-rows-[1fr]" : "invisible grid-rows-[0fr]",
        )}
      >
        <div className="flex min-h-0 flex-col gap-0.5 overflow-hidden max-xl:pt-0.5">
          {items.map((item) => {
            const isActive = item.id === active;
            return (
              <Link
                key={item.id}
                href={
                  item.id === "overview"
                    ? `/courses/${courseId}`
                    : `/courses/${courseId}?tab=${item.id}`
                }
                scroll={false}
                aria-current={isActive ? "page" : undefined}
                onClick={() => {
                  setOpen(false);
                  if (!isActive) scrollOnChange.current = true;
                }}
                className={cn(
                  ROW,
                  "transition-colors",
                  // Below xl the open section is the button above.
                  isActive
                    ? "bg-cp-tint text-primary max-xl:hidden"
                    : "text-cp-ink hover:bg-cp-surface",
                )}
              >
                <RowContent item={item} />
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

function RowContent({ item }: { item: NavItem }) {
  return (
    <>
      <span
        className={cn(
          "flex size-[30px] shrink-0 items-center justify-center rounded-[10px]",
          item.box,
        )}
      >
        {item.icon}
      </span>
      <span className="grow">{item.label}</span>
      {item.counter && (
        <span
          className={cn("rounded-full px-2.5 py-[3px] text-[11px] font-bold", item.counter.tone)}
        >
          {item.counter.value}
        </span>
      )}
    </>
  );
}
