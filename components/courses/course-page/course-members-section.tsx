"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeftIcon,
  CheckIcon,
  GraduationCapIcon,
  SlidersHorizontalIcon,
  UsersIcon,
} from "lucide-react";
import { cn } from "cn";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PersonAvatar } from "@/components/ui/person-avatar";
import { MessageStudentButton } from "@/components/messages/message-student-button";
import { filterPeople } from "@/lib/ui/people";
import type { MemberSort } from "@/lib/courses/member-sort";

export interface CourseMemberItem {
  id: string;
  name: string;
  avatarPath: string | null;
  institution: string | null;
  /** "מדעי המחשב · שנה א׳" */
  field: string | null;
  matchPct: number | null;
  online: boolean;
  sharedCourses: number;
}

const PAGE_SIZE = 12; // 3 columns × 4 rows, as drawn

const SORTS: { id: MemberSort; label: string; icon: React.ReactNode }[] = [
  { id: "alpha_asc", label: "סדר א-ת", icon: "א↓" },
  { id: "alpha_desc", label: "סדר ת-א", icon: "ת↓" },
  { id: "match", label: "מיין לפי אחוזי התאמה", icon: "%" },
  {
    id: "shared_courses",
    label: "מיין לפי קורסים משותפים",
    icon: <UsersIcon className="size-3" strokeWidth={2.2} aria-hidden />,
  },
];

function sortMembers(list: CourseMemberItem[], sort: MemberSort): CourseMemberItem[] {
  const byName = (a: CourseMemberItem, b: CourseMemberItem) => a.name.localeCompare(b.name, "he");
  const sorted = [...list];
  switch (sort) {
    case "alpha_asc":
      return sorted.sort(byName);
    case "alpha_desc":
      return sorted.sort((a, b) => byName(b, a));
    case "match":
      return sorted.sort((a, b) => (b.matchPct ?? -1) - (a.matchPct ?? -1) || byName(a, b));
    case "shared_courses":
      return sorted.sort((a, b) => b.sharedCourses - a.sharedCourses || byName(a, b));
  }
}

// "חברי הקורס" (Figma "עמוד קורס פנימי" + "מצב אופציות פתוחות"): search
// (client side, 250ms debounce), sort menu (kept in ?sort=), a 3-column grid of
// member cards and pages of 12.
export function CourseMembersSection({
  members,
  initialSort,
  allHref,
  meId,
}: {
  members: CourseMemberItem[];
  initialSort: MemberSort;
  allHref?: string;
  meId: string;
}) {
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<MemberSort>(initialSort);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(input);
      setPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [input]);

  function changeSort(next: MemberSort) {
    setSort(next);
    setPage(1);
    // Keep it in the URL without a server round trip.
    const url = new URL(window.location.href);
    if (next === "match") url.searchParams.delete("sort");
    else url.searchParams.set("sort", next);
    window.history.replaceState(null, "", url);
  }

  const visible = useMemo(
    () =>
      sortMembers(
        filterPeople(members, query, (m) => [m.name, m.institution, m.field]),
        sort,
      ),
    [members, query, sort],
  );
  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const shown = visible.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  return (
    <section aria-labelledby="members-title" className="flex flex-col gap-3.5">
      <div className="flex h-8 items-center justify-between">
        <h2 id="members-title" className="text-[22px] leading-8 font-bold text-cp-text">
          חברי הקורס
        </h2>
        {allHref && (
          <Link
            href={allHref}
            scroll={false}
            className="flex items-center gap-2.5 text-base font-bold text-primary hover:underline"
          >
            לכל הסטודנטים
            <ArrowLeftIcon className="size-3" strokeWidth={2.4} aria-hidden />
          </Link>
        )}
      </div>

      <div className="flex flex-col rounded-[24px] bg-white px-[15px] pt-[23px] pb-[15px] xl:min-h-[464px]">
        <div className="flex flex-wrap items-center gap-[9px] ps-0.5">
          <label className="me-[3px] flex h-[38px] w-full max-w-[363px] items-center rounded-xl border border-cp-gray bg-cp-surface px-3.5 focus-within:ring-2 focus-within:ring-primary-line">
            <input
              type="search"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="חיפוש סטודנט..."
              aria-label="חיפוש סטודנט"
              className="min-w-0 grow bg-transparent text-[13px] text-cp-text outline-none placeholder:text-cp-muted"
            />
          </label>
          <DropdownMenu dir="rtl">
            <DropdownMenuTrigger className="group flex items-center gap-[9px] rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary-line">
              <span className="flex size-[35px] items-center justify-center rounded-lg border border-cp-sort-line bg-white text-primary shadow-cp-sort">
                <SlidersHorizontalIcon className="size-[18px]" strokeWidth={1.8} aria-hidden />
              </span>
              <span className="text-[15.7px] font-bold text-primary">מיון לפי</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              sideOffset={6}
              className="flex w-[208px] flex-col gap-[1.6px] rounded-[12.6px] border-[0.79px] border-cp-menu-line p-[6.3px] shadow-none drop-shadow-[0_9.455px_11.818px_rgba(20,40,90,.16)]"
            >
              <DropdownMenuLabel className="px-2 py-[4.7px] text-[9.46px] font-bold text-cp-muted">
                מיון לפי
              </DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={sort}
                onValueChange={(v) => changeSort(v as MemberSort)}
              >
                {SORTS.map((opt, i) => (
                  <SortOption key={opt.id} opt={opt} selected={sort === opt.id} divider={i === 2} />
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {shown.length === 0 ? (
          <p className="flex grow items-center justify-center py-12 text-sm text-cp-muted">
            {query ? `לא נמצאו סטודנטים עבור "${query}"` : "אין עדיין חברים נוספים בקורס"}
          </p>
        ) : (
          <ul className="mt-[21px] grid grid-cols-[repeat(auto-fill,minmax(min(360px,100%),1fr))] content-start gap-x-2 gap-y-2.5">
            {shown.map((m) => (
              <li key={m.id} className="@container">
                <MemberCard member={m} isMe={m.id === meId} />
              </li>
            ))}
          </ul>
        )}

        {pageCount > 1 && (
          <MembersPagination page={current} pageCount={pageCount} onChange={setPage} />
        )}
      </div>
    </section>
  );
}

function SortOption({
  opt,
  selected,
  divider,
}: {
  opt: (typeof SORTS)[number];
  selected: boolean;
  divider: boolean;
}) {
  return (
    <>
      {divider && <DropdownMenuSeparator className="mx-[6.3px] my-[3.15px] bg-cp-menu-line" />}
      <DropdownMenuRadioItem
        value={opt.id}
        className={cn(
          // The built-in indicator is hidden: the ✓ is drawn in the row, as in Figma.
          "gap-[7.9px] rounded-[7.9px] p-[7.9px] [&>[data-slot=dropdown-menu-radio-item-indicator]]:hidden",
          selected ? "bg-cp-tint focus:bg-cp-tint" : "focus:bg-cp-surface",
        )}
      >
        <span
          aria-hidden
          className={cn(
            "flex size-[22px] shrink-0 items-center justify-center rounded-[6.3px] text-[9.46px] font-extrabold",
            selected ? "bg-white text-primary" : "bg-cp-surface text-cp-slate",
          )}
        >
          {opt.icon}
        </span>
        <span
          className={cn(
            "grow text-xs",
            selected ? "font-bold text-primary" : "font-medium text-cp-ink",
          )}
        >
          {opt.label}
        </span>
        {selected && (
          <CheckIcon className="size-[11px] text-primary" strokeWidth={2.6} aria-hidden />
        )}
      </DropdownMenuRadioItem>
    </>
  );
}

// In a narrow card (a phone, or 3 columns at 1280) the field and year move
// to their own line instead of being cut to "מ...".
function MemberCard({ member, isMe }: { member: CourseMemberItem; isMe: boolean }) {
  return (
    <article className="flex h-[71.35px] items-center gap-[11px] rounded-2xl border-[0.73px] border-cp-card-line bg-white px-4 py-[11.65px] drop-shadow-[0_1.456px_3.641px_rgba(161,161,161,.18)] sm:px-[28.4px] @max-md:h-auto @max-md:min-h-[71.35px] @max-xs:gap-2">
      <Link href={`/students/${member.id}`} className="shrink-0 rounded-full" tabIndex={-1}>
        <PersonAvatar
          id={member.id}
          name={member.name}
          avatarPath={member.avatarPath}
          online={member.online}
          className="size-[46.6px] text-[14.56px]"
        />
      </Link>
      <div className="flex min-w-0 grow flex-col gap-[2.2px]">
        <Link
          href={`/students/${member.id}`}
          className="truncate text-[14.56px] font-black text-cp-ink hover:text-primary"
        >
          {member.name}
        </Link>
        <span className="flex min-w-0 items-center gap-x-[4.4px] gap-y-0.5 text-[11.65px] whitespace-nowrap text-cp-slate @max-md:flex-wrap">
          {/* The cap stays beside the institution even when the line wraps. */}
          <span className="flex min-w-0 items-center gap-[4.4px]">
            <GraduationCapIcon className="size-2.5 shrink-0" strokeWidth={2.2} aria-hidden />
            {member.institution && (
              <b className="truncate font-bold text-cp-ink">{member.institution}</b>
            )}
          </span>
          {member.institution && member.field && (
            <i className="text-[10.2px] text-cp-sep not-italic @max-md:hidden" aria-hidden>
              |
            </i>
          )}
          {member.field && <span className="truncate @max-md:basis-full">{member.field}</span>}
        </span>
      </div>
      {member.matchPct !== null && (
        <div className="flex shrink-0 flex-col items-center leading-normal">
          <b dir="ltr" className="text-[17.48px] font-bold text-primary">
            {member.matchPct}%
          </b>
          <span className="text-[10.2px] text-cp-muted">התאמה</span>
        </div>
      )}
      {/* "שליחת הודעה" replaced "הוספת חבר/ה" here (Change Request 30.11.2026);
          the friend button stays on the profile and the student cards. */}
      {!isMe && (
        <MessageStudentButton
          compact
          studentId={member.id}
          studentName={member.name}
          className="size-[39.3px] rounded-[11.65px] border-[1.09px] border-primary bg-white text-primary"
          iconClassName="size-5 [stroke-width:1.8]"
        />
      )}
    </article>
  );
}

// Page numbers as drawn: LTR, current page a blue square. 1 2 3 4 … then the
// last page when there are more.
function MembersPagination({
  page,
  pageCount,
  onChange,
}: {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
}) {
  const pages: (number | "gap")[] = [];
  for (let p = 1; p <= pageCount; p++) {
    if (p <= 4 || p === pageCount || Math.abs(p - page) <= 1) pages.push(p);
    else if (pages.at(-1) !== "gap") pages.push("gap");
  }

  return (
    <nav
      aria-label="עמודים"
      dir="ltr"
      className="mt-auto flex items-center justify-center gap-[17px] pt-5 text-lg text-cp-page-ink"
    >
      {pages.map((p, i) =>
        p === "gap" ? (
          <span key={`gap-${i}`} aria-hidden>
            ...
          </span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            aria-current={p === page ? "page" : undefined}
            aria-label={`עמוד ${p}`}
            className={cn(
              "flex h-[31px] min-w-[31px] items-center justify-center rounded-lg px-1",
              p === page ? "bg-primary font-bold text-white" : "hover:text-primary",
            )}
          >
            {p}
          </button>
        ),
      )}
    </nav>
  );
}
