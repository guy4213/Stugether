import Image from "next/image";
import { cn } from "cn";

// "כל מה שצריך - בחדר אחד" (Figma "Frame 9"): the room on a tablet, with four
// spotlights on its features and dashed lines into the screen.
//
// From xl the section is the design's composition, absolutely positioned on a
// 1680×1336 stage (design x 120–1800; the left offsets are written as end-*),
// zoomed down in steps to fit. Below xl it stacks: title, tablet, then the four
// spotlights in a grid, without the connector lines.
export function RoomSection() {
  return (
    <section id="room" className="relative overflow-hidden bg-white">
      <div className="hidden xl:block">
        <div className="relative mx-auto h-[1336px] w-[1680px] [zoom:0.75] 2xl:[zoom:0.9] min-[106.25rem]:[zoom:1]">
          <Decor src="/landing/room-ring-big.svg" w={1857} h={1852} x={-89} y={-235} />
          <Decor src="/landing/room-ring-outer.svg" w={913} h={911} x={378} y={203} />
          <Decor src="/landing/room-glow.svg" w={746} h={746} x={461} y={286} />
          <Image
            src="/landing/room-tablet-mockup.png"
            alt="חדר לימוד של StuGether על טאבלט: צ׳אט, תרגיל ולוח משותף ומשתתפי השיחה"
            width={3815}
            height={2740}
            sizes="1141px"
            className="absolute end-[269px] top-[315px] h-[819px] w-[1141px] max-w-none"
          />

          <Connector
            src="/landing/room-line-video.svg"
            box={[247, 765, 240, 110]}
            rotate={-24.62}
            inner={[264.008, 0.895283]}
            art={[264.008, 0.895283, 0, 0]}
          />
          <Connector
            src="/landing/room-line-focus.svg"
            box={[293, 276.52, 261.833, 182.385]}
            rotate={75}
            inner={[125.173, 237.53]}
            art={[132.734, 241.315, -0.4, -3.59]}
          />
          <Connector
            src="/landing/room-line-ai.svg"
            box={[1144, 687.1, 268, 373.992]}
            rotate={-118.82}
            inner={[370.834, 101.84]}
            art={[378.111, 105.854, 0, -3.585]}
          />
          <Connector
            src="/landing/room-line-board.svg"
            box={[421.63, 270, 1028.315, 552.028]}
            rotate={164.84}
            inner={[982.558, 305.725]}
            art={[989.93, 309.701, 0, -3.577]}
          />

          <FocusSpot className="absolute end-[141px] top-[170px]" />
          <BoardSpot className="absolute end-[1322px] top-[163px]" />
          <AiSpot className="absolute end-[1388.3px] top-[918.26px]" />
          <VideoSpot className="absolute end-[63.34px] top-[796.87px]" />

          <FeatureText
            className="absolute end-[145px] top-[391px] w-[196.962px]"
            {...FEATURES.focus}
          />
          <FeatureText
            className="absolute end-[62px] top-[1032px] w-[196.962px]"
            {...FEATURES.video}
          />
          <FeatureText
            className="absolute end-[1325px] top-[380px] w-[206px]"
            {...FEATURES.board}
          />
          <FeatureText
            className="absolute end-[1342px] top-[1139.4px] w-[297px]"
            {...FEATURES.ai}
          />

          <RoomTitle className="absolute inset-x-0 top-[115px]" />
        </div>
      </div>

      <div className="px-4 py-20 xl:hidden">
        <RoomTitle />
        <div className="relative mx-auto mt-12 max-w-[1141px]">
          <Image
            src="/landing/room-tablet-mockup.png"
            alt="חדר לימוד של StuGether על טאבלט: צ׳אט, תרגיל ולוח משותף ומשתתפי השיחה"
            width={3815}
            height={2740}
            sizes="(min-width: 1141px) 1141px, 100vw"
            className="h-auto w-full"
          />
        </div>
        <ul className="mx-auto mt-16 grid max-w-[880px] gap-x-10 gap-y-16 sm:grid-cols-2">
          <MobileFeature spot={<FocusSpot />} {...FEATURES.focus} />
          <MobileFeature spot={<BoardSpot />} {...FEATURES.board} />
          <MobileFeature spot={<VideoSpot />} {...FEATURES.video} />
          <MobileFeature spot={<AiSpot />} {...FEATURES.ai} />
        </ul>
      </div>
    </section>
  );
}

type Feature = { title: string; titleDisplay?: boolean; body: React.ReactNode; bodyWidth: number };

const FEATURES = {
  focus: {
    title: "מצב רגיל / ריכוז",
    titleDisplay: true,
    body: "בלחיצה אחת עוברים מלמידה משותפת לשקט מלא",
    bodyWidth: 253,
  },
  board: {
    title: "לוח תרגיל משותף",
    body: (
      <>
        כולם כותבים ומסמנים
        <br />
        על אותו לוח בזמן אמת
      </>
    ),
    bodyWidth: 206,
  },
  video: {
    title: "שיחת וידיאו",
    body: "לומדים פנים מול פנים: מצלמה, מיקרופון ושיתוף מסך, הכל בתוך חדר הלימוד",
    bodyWidth: 278,
  },
  ai: {
    title: "StudMate",
    body: "תקועים? המורה AI של החדר נותן רמז שמכוון לפתרון ועוד פיצ’רים מגניבים",
    bodyWidth: 297,
  },
} satisfies Record<string, Feature>;

function RoomTitle({ className }: { className?: string }) {
  return (
    <h2
      className={cn(
        "text-center font-lp-display text-[36px] leading-normal font-extrabold tracking-[-0.5px] text-lp-ink sm:text-[48px]",
        className,
      )}
    >
      כל מה שצריך -{" "}
      <span className="bg-linear-to-r from-[#0055ff] to-[#25b0eb] bg-clip-text text-transparent">
        בחדר אחד
      </span>
    </h2>
  );
}

function FeatureText({
  title,
  titleDisplay = false,
  body,
  bodyWidth,
  className,
}: Feature & { className?: string }) {
  return (
    <div className={cn("flex flex-col items-center gap-[6.267px] text-center", className)}>
      <h3
        className={cn(
          "text-[24px] leading-normal whitespace-nowrap text-lp-ink",
          titleDisplay ? "font-lp-display font-extrabold" : "font-bold",
        )}
      >
        {title}
      </h3>
      <p
        className="max-w-[calc(100vw-2rem)] shrink-0 text-[18px] leading-[1.3] text-lp-ink"
        style={{ width: bodyWidth }}
      >
        {body}
      </p>
    </div>
  );
}

function MobileFeature({ spot, ...feature }: Feature & { spot: React.ReactNode }) {
  return (
    <li className="flex flex-col items-center gap-8">
      {spot}
      <FeatureText {...feature} />
    </li>
  );
}

// A decorative ring or glow at its exported size.
function Decor({ src, w, h, x, y }: { src: string; w: number; h: number; x: number; y: number }) {
  return (
    <Image
      src={src}
      alt=""
      width={w}
      height={h}
      aria-hidden
      className="pointer-events-none absolute max-w-none"
      style={{ insetInlineEnd: x, top: y }}
    />
  );
}

// A dashed line from a spotlight into the screen. Figma exports it unrotated:
// `box` is the rotated bounding box (left, top, width, height), `inner` the
// unrotated frame, and `art` the SVG's size and offset inside that frame.
function Connector({
  src,
  box: [x, y, w, h],
  rotate,
  inner: [iw, ih],
  art: [aw, ah, ax, ay],
}: {
  src: string;
  box: [number, number, number, number];
  rotate: number;
  inner: [number, number];
  art: [number, number, number, number];
}) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute flex items-center justify-center"
      style={{ insetInlineEnd: x, top: y, width: w, height: h }}
    >
      <div
        className="relative flex-none"
        style={{ width: iw, height: ih, transform: `rotate(${rotate}deg)` }}
      >
        <Image
          src={src}
          alt=""
          width={aw}
          height={ah}
          className="absolute max-w-none"
          style={{ insetInlineEnd: ax, top: ay }}
        />
      </div>
    </div>
  );
}

const SPOT =
  "relative size-[188.009px] shrink-0 overflow-clip rounded-full font-lp-ui shadow-lp-spot";

// "מצב רגיל / ריכוז": the room's mode switch.
function FocusSpot({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn(SPOT, "flex items-center justify-center bg-white", className)}>
      <span className="flex rounded-full bg-[#f0f0f2] p-[4.795px] text-[16.781px] font-extrabold">
        <span className="rounded-full bg-primary px-[16.781px] py-[7.192px] text-white">רגיל</span>
        <span className="px-[16.781px] py-[7.192px] text-lp-gray">ריכוז</span>
      </span>
    </div>
  );
}

// "לוח תרגיל משותף": handwritten math, two members' pointers and the toolbar.
// The board is left-to-right (math), so start-* inside it is the design's
// left. dir sits on an inner layer: on the root it would flip the root's own
// end-* placement on the stage.
function BoardSpot({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn(SPOT, "bg-white", className)}>
      <div dir="ltr" className="absolute inset-0">
        <BoardContent />
      </div>
    </div>
  );
}

function BoardContent() {
  return (
    <>
      <span className="absolute start-[85.05px] top-[35.81px] font-lp-serif text-[23.277px] whitespace-nowrap text-lp-ink italic">
        A·x = b
      </span>
      <span className="absolute start-[51.93px] top-[91.32px] font-lp-serif text-[15.22px] whitespace-nowrap text-primary italic">
        det(A) ≠ 0 ✓
      </span>
      <Pointer
        className="start-[35.81px] top-[51.93px]"
        arrow="/landing/room-cursor-blue.svg"
        tag="bg-primary"
      >
        יואב
      </Pointer>
      <Pointer
        className="start-[127.13px] top-[91.32px]"
        arrow="/landing/room-cursor-orange.svg"
        tag="bg-[#b45309]"
      >
        מאיה
      </Pointer>
      <span className="absolute start-[40.29px] top-[128.03px] flex items-center gap-[3.581px] rounded-[10.743px] bg-white p-[3.581px] drop-shadow-[0px_5.372px_7.162px_rgba(16,24,64,0.12)]">
        <Image src="/landing/room-tool-dot.svg" alt="" width={23.2774} height={23.2774} />
        <span className="flex size-[23.277px] items-center justify-center font-lp-serif text-[12.534px] text-lp-ink italic">
          T
        </span>
        <span className="flex size-[23.277px] items-center justify-center">
          <Image src="/landing/room-tool-eraser.svg" alt="" width={11.6387} height={11.6387} />
        </span>
        <span className="flex size-[23.277px] items-center justify-center rounded-[6.267px] bg-primary">
          <Image src="/landing/room-tool-pen.svg" alt="" width={11.6387} height={11.6387} />
        </span>
      </span>
    </>
  );
}

function Pointer({
  className,
  arrow,
  tag,
  children,
}: {
  className: string;
  arrow: string;
  tag: string;
  children: React.ReactNode;
}) {
  return (
    <span className={cn("absolute h-[30.44px] w-[53.717px]", className)}>
      <Image
        src={arrow}
        alt=""
        width={14.3245}
        height={16.1151}
        className="absolute start-0 top-0"
      />
      <span
        className={cn(
          "absolute start-[8.95px] top-[12.53px] rounded-[5.372px] px-[5.372px] py-[0.895px] text-[8.953px] font-extrabold text-white",
          tag,
        )}
      >
        {children}
      </span>
    </span>
  );
}

// "StudMate": a hint bubble, quick actions and the ask box.
function AiSpot({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(SPOT, "bg-[linear-gradient(143.13deg,#f5f8ff_0%,#eef1ff_71.429%)]", className)}
    >
      <div className="absolute end-[19.7px] top-[30.44px] flex w-[148.617px] flex-col items-start gap-[7.162px]">
        <div className="flex items-start gap-[6.267px]">
          <span className="flex size-[23.277px] shrink-0 items-center justify-center rounded-[8.058px] bg-primary drop-shadow-[0px_3.581px_4.476px_rgba(124,77,219,0.35)]">
            <Image src="/landing/room-icon-sparkle.svg" alt="" width={11.6387} height={11.6387} />
          </span>
          <span className="w-[121.758px] rounded-[10.743px] rounded-ss-[3.581px] bg-white px-[8.058px] py-[6.267px] text-start text-[9.848px] leading-[1.45] text-lp-ink drop-shadow-[0px_3.581px_5.372px_rgba(37,99,235,0.1)]">
            <b className="font-bold text-[#7c4ddb]">רמז:</b> בדקו קודם אם הדטרמיננטה שונה מ־0 💡
          </span>
        </div>
        <div className="flex w-full flex-wrap justify-center gap-[3.581px]">
          {["סכם", "✦ רמז נוסף", "פתור והסבר"].map((label) => (
            <span
              key={label}
              className="rounded-full border-[0.895px] border-[#e3e1fb] bg-white px-[7.162px] py-[2.686px] text-[8.953px] font-bold text-[#5b3fc4]"
            >
              {label}
            </span>
          ))}
        </div>
        <div className="flex w-full items-center gap-[5.372px] rounded-full bg-white py-[3.581px] ps-[8.953px] pe-[3.581px] drop-shadow-[0px_1.791px_3.581px_rgba(16,24,64,0.06)]">
          <span className="flex-1 text-start text-[8.953px] text-lp-hint">
            שאלו את <b className="font-bold">StudMate</b>
          </span>
          <span className="flex size-[19.696px] -rotate-90 items-center justify-center rounded-full bg-linear-to-r from-[#7c4ddb] to-primary text-[9.848px] font-bold text-white">
            ↑
          </span>
        </div>
      </div>
    </div>
  );
}

// "שיחת וידיאו": two tilted video tiles of members from different schools.
function VideoSpot({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "relative size-[197.254px] shrink-0 rounded-full border-[0.789px] border-[#eef2f9] bg-[linear-gradient(135deg,#ffffff_0%,#f2f6fd_71.429%)] font-lp-ui drop-shadow-[0px_18.936px_18.936px_rgba(37,99,235,0.22)]",
        className,
      )}
    >
      <div className="absolute end-[62.85px] top-[24.46px] flex h-[73.63px] w-[94.003px] items-center justify-center">
        <VideoTile
          className="h-[63.512px] w-[86.911px] -rotate-7 gap-[5.014px] rounded-[11.7px] border-[0.836px] shadow-[0px_8.357px_16.714px_-8.357px_rgba(16,24,64,0.25)]"
          avatar="size-[25.07px] bg-[#dbeafe] text-[9.193px] text-[#1d4ed8]"
          tag="bg-primary px-[5.85px] py-[1.671px] text-[7.521px]"
          initials="יו"
        >
          יואב · H.I.T
        </VideoTile>
      </div>
      <div className="absolute end-[25.25px] top-[81.29px] flex h-[84.408px] w-[108.738px] items-center justify-center">
        <VideoTile
          className="h-[74.201px] w-[101.538px] rotate-6 gap-[5.858px] rounded-[13.669px] border-[0.976px] shadow-[0px_9.763px_19.527px_-9.763px_rgba(16,24,64,0.25)]"
          avatar="size-[29.29px] bg-[#fce7f3] text-[10.74px] text-[#9d174d]"
          tag="bg-[#0b1a4a] px-[6.834px] py-[1.953px] text-[8.787px]"
          initials="נו"
        >
          נועה · הטכניון
        </VideoTile>
      </div>
    </div>
  );
}

function VideoTile({
  className,
  avatar,
  tag,
  initials,
  children,
}: {
  className: string;
  avatar: string;
  tag: string;
  initials: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex flex-none flex-col items-center justify-center overflow-clip border-[#e6ebf3] bg-white",
        className,
      )}
    >
      <span className={cn("flex items-center justify-center rounded-full font-extrabold", avatar)}>
        {initials}
      </span>
      <span className={cn("rounded-full font-bold whitespace-nowrap text-white", tag)}>
        {children}
      </span>
    </div>
  );
}
