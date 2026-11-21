import { cn } from "cn";

function Block({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-[24px] bg-white/80", className)} />;
}

// loading.tsx of the course page: the same frame as the page (breadcrumb,
// sidebar, stepper, 3 room cards, member cards) while the server fetches.
export function CoursePageSkeleton() {
  return (
    <main
      id="main-content"
      aria-busy="true"
      aria-label="טוען"
      className="flex flex-1 flex-col bg-cp-bg"
    >
      <div className="h-[71px] bg-cp-crumbs" />
      <div className="mx-auto grid w-full max-w-[1594px] grid-cols-[minmax(0,1fr)] gap-7 px-4 pt-[19px] pb-[67px] sm:px-8 xl:grid-cols-[383px_minmax(0,1183px)] min-[104rem]:px-0">
        <div className="flex flex-col gap-5 rounded-[24px] bg-primary/7 p-3 pt-6 xl:min-h-[762px]">
          <Block className="h-[330px] rounded-[26px]" />
          <Block className="h-[220px] rounded-[26px]" />
          <Block className="h-[140px] rounded-[26px]" />
        </div>
        <div className="flex flex-col">
          <Block className="h-8 w-52 rounded-xl" />
          <Block className="mt-2 h-16 rounded-[14px]" />
          <Block className="mt-8 h-10 w-96 max-w-full rounded-[22px]" />
          <div className="mt-[11px] grid grid-cols-[repeat(auto-fill,minmax(min(340px,100%),1fr))] gap-6">
            {[0, 1, 2].map((i) => (
              <Block key={i} className="h-[294px] rounded-[23.7px]" />
            ))}
          </div>
          <Block className="mt-[21px] h-8 w-40 rounded-xl" />
          <div className="mt-3.5 rounded-[24px] bg-white px-[15px] pt-[23px] pb-[15px]">
            <div className="h-[38px] w-[363px] max-w-full animate-pulse rounded-xl bg-cp-surface" />
            <div className="mt-[21px] grid grid-cols-[repeat(auto-fill,minmax(min(360px,100%),1fr))] gap-x-2 gap-y-2.5">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="h-[71px] animate-pulse rounded-2xl bg-cp-surface" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
