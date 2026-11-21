import { ProgressRing } from "@/components/ui/progress-ring";
import { AvatarStack, type StackPerson } from "@/components/ui/avatar-stack";
import { FavoriteButton } from "@/components/courses/favorite-button";
import { EnrollButton } from "@/components/courses/enroll-button";
import { CourseActionsMenu } from "@/components/courses/course-page/course-actions-menu";

// The course card at the top of the course page sidebar (Figma "עמוד קורס
// פנימי"): blue cover with math glyphs, ⋯ menu, favorite, progress ring
// crossing the cover, title, meta and who is connected right now.
export function CourseHeroCard({
  courseId,
  title,
  meta,
  progressPercent,
  onlineCount,
  studentCount,
  onlinePeople,
  isFavorite,
  isEnrolled,
  isCompleted,
  topics,
  defaultTopicIds,
}: {
  courseId: string;
  title: string;
  meta: string;
  progressPercent: number;
  onlineCount: number;
  studentCount: number;
  onlinePeople: StackPerson[];
  isFavorite: boolean;
  isEnrolled: boolean;
  isCompleted: boolean;
  topics: { id: string; title: string }[];
  defaultTopicIds: string[];
}) {
  return (
    <section className="relative rounded-[26px] bg-white shadow-cp-soft">
      <div className="relative h-[120px] overflow-hidden rounded-t-[26px] bg-primary">
        {/* Decorative, positioned as drawn (physical, LTR). */}
        <div
          aria-hidden
          dir="ltr"
          className="leading-normal whitespace-nowrap"
          style={{ fontFamily: "Inter, system-ui, sans-serif" }}
        >
          <span className="absolute top-[-34px] left-[254px] text-[150px] text-cp-glyph">λ</span>
          <span className="absolute top-[18px] left-[60px] text-[64px] text-cp-glyph-2">[ A ]</span>
          <span className="absolute top-[62px] left-[150px] text-[46px] text-cp-glyph-2">∑</span>
        </div>
      </div>

      {/* Over the cover: favorite at the start (right), ⋯ at the end (left). */}
      <div className="absolute start-[18px] top-[10.8px]">
        <FavoriteButton courseId={courseId} initialIsFavorite={isFavorite} variant="tile" />
      </div>
      {isEnrolled && (
        <div className="absolute end-[9px] top-[10.8px] z-[2]">
          <CourseActionsMenu
            courseId={courseId}
            courseName={title}
            isCompleted={isCompleted}
            topics={topics}
            defaultTopicIds={defaultTopicIds}
          />
        </div>
      )}

      {isEnrolled && (
        <div className="absolute start-[22px] top-[76px] flex size-[88px] items-center justify-center rounded-full bg-white shadow-cp-ring">
          <ProgressRing
            value={progressPercent}
            size={80}
            stroke={8}
            from="#2563eb"
            to="#2563eb"
            track="#e8eefc"
            label={`התקדמות ${progressPercent}%`}
          >
            <span dir="ltr" className="text-xl leading-none font-extrabold text-cp-ink">
              {progressPercent}%
            </span>
          </ProgressRing>
        </div>
      )}

      <div className="flex flex-col items-start px-[22px] pt-14 pb-[22px]">
        <h1 className="text-[28px] leading-normal font-black text-cp-ink">{title}</h1>
        {meta && <p className="text-[13px] text-cp-muted">{meta}</p>}
        {isEnrolled ? (
          <div className="mt-0 flex w-full items-center gap-2.5 border-t border-cp-line-soft pt-3.5">
            <span className="flex items-center gap-1.5 text-[13px] font-bold text-cp-ink">
              <span
                aria-hidden
                className="size-2 rounded-full bg-cp-online shadow-[0_0_0_2px_rgba(34,197,94,.18)]"
              />
              {onlineCount} מחוברים · {studentCount} בקורס
            </span>
            <AvatarStack people={onlinePeople} size="card" />
          </div>
        ) : (
          <div className="mt-4 w-full border-t border-cp-line-soft pt-4">
            <EnrollButton courseId={courseId} isEnrolled={false} variant="brand" />
          </div>
        )}
      </div>
    </section>
  );
}
