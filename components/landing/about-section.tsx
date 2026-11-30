import Image from "next/image";

// "מה זה StuGether?" (Figma "V2 · אודות"). The group sits 44.5px left of center
// in the design, hence the extra start padding on lg+.
export function AboutSection() {
  return (
    <section
      id="about"
      className="relative overflow-hidden bg-primary px-4 py-16 text-white lg:pt-[178px] lg:pb-[194px]"
    >
      {/* The arc art is exported lying down; rotated and mirrored it becomes
          the design's ")" ring that fades into the blue at the bottom. */}
      <Image
        src="/landing/about-ring.svg"
        alt=""
        width={374}
        height={179}
        aria-hidden
        className="pointer-events-none absolute -end-[119.5px] top-[125.5px] max-w-none -scale-x-100 rotate-90 max-[87.5rem]:hidden"
      />

      <div className="xl:ps-[89px]">
        <div className="mx-auto flex max-w-[967px] flex-col gap-6 xl:flex-row xl:items-start xl:gap-[67px]">
          <h2 className="shrink-0 font-lp-display text-[40px] leading-normal font-extrabold tracking-[-1.5px] lg:text-[48px] xl:w-[420px]">
            מה זה StuGether?
          </h2>
          <p className="max-w-[480px] text-[19px] leading-[1.25] lg:text-[21px] xl:mt-1.5">
            <strong className="font-bold">StuGether</strong> היא פלטפורמת למידה שיתופית חדשנית
            <br className="max-xl:hidden" /> שמחברת בין סטודנטים שלומדים את אותם הקורסים
            <br className="max-xl:hidden" /> והופכת את הלמידה לחוויה משותפת.
          </p>
        </div>
      </div>
    </section>
  );
}
