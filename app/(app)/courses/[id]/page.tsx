import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowRightIcon } from "lucide-react";
import { EnrollButton } from "@/components/courses/enroll-button";
import { SyllabusList } from "@/components/courses/syllabus-list";
import { TopicStepper } from "@/components/courses/topic-stepper";
import { CourseHeroCard } from "@/components/courses/course-page/course-hero-card";
import { CourseSideNav, type CourseTab } from "@/components/courses/course-page/course-side-nav";
import { SmartMatchCard } from "@/components/courses/course-page/smart-match-card";
import { CourseRoomsSection } from "@/components/courses/course-page/course-rooms-section";
import {
  CourseMembersSection,
  type CourseMemberItem,
} from "@/components/courses/course-page/course-members-section";
import { getCurrentUser } from "@/lib/auth/session";
import { getCourseDetailData, type CourseDetailData } from "@/lib/courses/detail-queries";
import { parseMemberSort } from "@/lib/courses/member-sort";
import { getRoomsPageData } from "@/lib/rooms/directory-queries";
import { semesterLabel, yearLabel } from "@/lib/ui/labels";

const TABS: CourseTab[] = ["overview", "syllabus", "rooms", "partners"];

// Course page per Figma "עמוד קורס פנימי" (DFNpkOFVXinbU93skd5eN5, 2057:836;
// menus open: 2057:267): sidebar (course card, sections, smart match) on the
// start side; the main column shows the section picked in the sidebar.
// One fetch per request, shared by the page and its <title>.
const loadCourse = cache(getCourseDetailData);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const user = await getCurrentUser();
  if (!user) return { title: "קורס" };
  const { id } = await params;
  const data = await loadCourse(user.id, id);
  return { title: data.course ? `${data.course.name} · קורסים` : "קורס לא נמצא" };
}

export default async function CourseDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string; sort?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [{ id: courseId }, { tab, sort }] = await Promise.all([params, searchParams]);
  const data = await loadCourse(user.id, courseId);
  if (!data.course) notFound();

  const roomsData = data.isEnrolled ? await getRoomsPageData(user.id, { courseId }) : null;

  const activeTab: CourseTab = TABS.includes(tab as CourseTab) ? (tab as CourseTab) : "overview";
  const course = data.course;
  const meta = [
    course.code,
    data.departmentName,
    yearLabel(course.year_level),
    course.year_level ? semesterLabel(course.semester) : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const rooms = roomsData ? [...roomsData.liveRooms, ...roomsData.otherRooms] : [];
  const matchById = Object.fromEntries(data.classmates.map((c) => [c.profile.id, c.match.percent]));
  const members: CourseMemberItem[] = data.classmates.map((c) => ({
    id: c.profile.id,
    name: c.profile.full_name,
    avatarPath: c.profile.avatar_url,
    institution: c.institutionName,
    field: [c.departmentName, yearLabel(c.profile.study_year)].filter(Boolean).join(" · ") || null,
    matchPct: c.match.percent,
    online: c.online,
    sharedCourses: c.sharedCourseCount,
  }));
  const roomTopics = {
    topics: data.topics.topics.map((t) => ({ id: t.id, title: t.title })),
    defaultTopicIds: data.topics.current ? [data.topics.current.id] : [],
  };
  const tabHref = (t: CourseTab) => `/courses/${course.id}?tab=${t}`;

  return (
    <main id="main-content" className="flex flex-1 flex-col bg-cp-bg">
      <div className="flex h-[71px] items-center bg-cp-crumbs px-4 sm:px-8 xl:px-12">
        <Link
          href="/courses"
          className="flex items-center gap-2 text-base font-medium text-cp-text hover:text-primary"
        >
          <ArrowRightIcon className="size-[18px]" aria-hidden />
          חזרה לקורסים
        </Link>
      </div>

      <div className="mx-auto grid w-full max-w-[1594px] grid-cols-[minmax(0,1fr)] gap-7 px-4 pt-[19px] pb-[67px] sm:px-8 xl:grid-cols-[383px_minmax(0,1183px)] xl:items-start min-[104rem]:px-0">
        <aside className="flex flex-col gap-5 rounded-[24px] bg-primary/7 ps-[11px] pe-3 pt-6 pb-[23px] xl:mt-[5px] xl:min-h-[762px]">
          <CourseHeroCard
            courseId={course.id}
            title={course.name}
            meta={meta}
            progressPercent={data.progressPercent}
            onlineCount={data.availableNow.length}
            studentCount={data.studentCount}
            onlinePeople={data.availableNow.map((a) => ({
              id: a.profile.id,
              name: a.profile.full_name,
              avatarPath: a.profile.avatar_url,
            }))}
            isFavorite={data.isFavorite}
            isEnrolled={data.isEnrolled}
            isCompleted={data.isCompleted}
            {...roomTopics}
          />
          <CourseSideNav
            courseId={course.id}
            active={activeTab}
            roomCount={data.activeRoomCount}
            memberCount={data.studentCount}
          />
          {data.isEnrolled && (
            <SmartMatchCard
              courseId={course.id}
              people={data.classmates.slice(0, 3).map((c) => ({
                id: c.profile.id,
                name: c.profile.full_name,
                avatarPath: c.profile.avatar_url,
              }))}
              {...roomTopics}
            />
          )}
        </aside>

        {/* id: CourseSideNav scrolls here after a section is picked below xl;
            scroll-mt clears the sticky 72px header. */}
        <div id="course-section" className="flex min-w-0 scroll-mt-[88px] flex-col">
          {/* The syllabus is public: it is how a student decides to enroll. */}
          {activeTab === "syllabus" ? (
            <SyllabusList topics={data.topics.topics} />
          ) : !data.isEnrolled ? (
            <>
              <NotEnrolled courseId={course.id} />
              {activeTab === "overview" && (
                <div className="mt-6">
                  <SyllabusList topics={data.topics.topics} />
                </div>
              )}
            </>
          ) : activeTab === "rooms" ? (
            <CourseRoomsSection
              courseId={course.id}
              rooms={rooms}
              matchById={matchById}
              {...roomTopics}
            />
          ) : activeTab === "partners" ? (
            <CourseMembersSection
              members={members}
              initialSort={parseMemberSort(sort)}
              meId={user.id}
            />
          ) : (
            <Overview
              data={data}
              rooms={rooms}
              members={members}
              matchById={matchById}
              sort={sort}
              meId={user.id}
              roomTopics={roomTopics}
              tabHref={tabHref}
            />
          )}
        </div>
      </div>
    </main>
  );
}

function Overview({
  data,
  rooms,
  members,
  matchById,
  sort,
  meId,
  roomTopics,
  tabHref,
}: {
  data: CourseDetailData;
  rooms: Parameters<typeof CourseRoomsSection>[0]["rooms"];
  members: CourseMemberItem[];
  matchById: Record<string, number>;
  sort: string | undefined;
  meId: string;
  roomTopics: { topics: { id: string; title: string }[]; defaultTopicIds: string[] };
  tabHref: (t: CourseTab) => string;
}) {
  const course = data.course!;
  return (
    <>
      {data.topics.topics.length > 0 && (
        <section aria-labelledby="path-title" className="mb-8 flex flex-col gap-2">
          <h2 id="path-title" className="text-[22px] leading-8 font-extrabold text-cp-ink">
            המסלול שלי בקורס
          </h2>
          <TopicStepper courseId={course.id} topics={data.topics.topics} editable />
        </section>
      )}
      <CourseRoomsSection
        courseId={course.id}
        rooms={rooms}
        matchById={matchById}
        limit={3}
        allHref={tabHref("rooms")}
        {...roomTopics}
      />
      <div className="mt-[21px]">
        <CourseMembersSection
          members={members}
          initialSort={parseMemberSort(sort)}
          allHref={tabHref("partners")}
          meId={meId}
        />
      </div>
    </>
  );
}

function NotEnrolled({ courseId }: { courseId: string }) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-[24px] bg-white p-6 sm:flex-row sm:items-center sm:px-7">
      <div className="grow">
        <h2 className="text-xl font-bold text-cp-ink">הצטרפו לקורס כדי ללמוד יחד</h2>
        <p className="text-sm text-cp-muted">
          אחרי ההרשמה תראו מי מחובר עכשיו, תוכלו לפתוח חדרים ולעקוב אחרי הנושאים.
        </p>
      </div>
      <EnrollButton courseId={courseId} isEnrolled={false} variant="brand" />
    </div>
  );
}
