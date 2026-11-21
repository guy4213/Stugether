import Link from "next/link";
import { ListIcon, SmartphoneIcon, UsersIcon } from "lucide-react";
import { cn } from "cn";

export type CourseTab = "overview" | "syllabus" | "rooms" | "partners";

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

// The course sections in the sidebar (Figma "עמוד קורס פנימי"): an icon box,
// the label, and a counter on rooms / members. Same ?tab= as before.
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
  const items: {
    id: CourseTab;
    label: string;
    icon: React.ReactNode;
    box: string;
    counter?: { value: number; tone: string };
  }[] = [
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

  return (
    <nav
      aria-label="אזורי הקורס"
      className="flex flex-col gap-0.5 rounded-[26px] bg-white p-2.5 drop-shadow-[0_8px_14px_rgba(16,24,64,.06)]"
    >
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
            className={cn(
              "flex items-center gap-3 rounded-[14px] px-3.5 py-[11px] text-lg font-semibold transition-colors",
              isActive ? "bg-cp-tint text-primary" : "text-cp-ink hover:bg-cp-surface",
            )}
          >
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
                className={cn(
                  "rounded-full px-2.5 py-[3px] text-[11px] font-bold",
                  item.counter.tone,
                )}
              >
                {item.counter.value}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
