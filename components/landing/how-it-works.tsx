const STEPS = [
  {
    n: "1",
    title: "מוצאים קורס",
    text: "בוחרים מוסד ומחלקה ונרשמים לקורסים שלכם מהקטלוג.",
  },
  {
    n: "2",
    title: "מכירים שותפים",
    text: "רואים מי עוד בקורס ואת אחוז ההתאמה שלכם אליו.",
  },
  {
    n: "3",
    title: "לומדים ביחד",
    text: "פותחים חדר, מזמינים חברים ושואלים את עוזר ה-AI.",
  },
];

export function HowItWorks() {
  return (
    <section
      id="how"
      aria-labelledby="how-title"
      className="mx-auto flex w-full max-w-[1440px] scroll-mt-6 flex-col items-center gap-14 px-4 pt-24 md:px-10 xl:px-[120px] xl:pt-32"
    >
      <div className="flex flex-col items-center gap-2.5 text-center">
        <span className="bg-[linear-gradient(270deg,#2563eb,#1f8f68)] bg-clip-text text-sm font-bold tracking-[.4px] text-transparent">
          3 צעדים · 3 דקות
        </span>
        <h2 id="how-title" className="text-[34px] font-extrabold tracking-[-1px] md:text-5xl">
          איך זה עובד?
        </h2>
      </div>
      <ol className="relative grid w-full grid-cols-1 gap-12 md:grid-cols-3 md:gap-8">
        <span
          aria-hidden
          className="absolute inset-x-[16%] top-10 hidden border-t-[3px] border-dashed border-[#9dbdf7] md:block"
        />
        {STEPS.map((s) => (
          <li key={s.n} className="relative flex flex-col items-center gap-4 text-center">
            {/* The 8-point star from the design kit, drawn as SVG so the step
                number sits on it crisply. */}
            <span aria-hidden className="relative flex size-20 items-center justify-center">
              <svg
                viewBox="0 0 48 48"
                className="absolute inset-0 size-full drop-shadow-[0_14px_20px_rgba(37,99,235,.45)]"
              >
                <path
                  fill="#2563eb"
                  d="M24 2l5.2 5.4 7.4-.9 1 7.4 6.6 3.6-3.4 6.5 3.4 6.5-6.6 3.6-1 7.4-7.4-.9L24 46l-5.2-5.4-7.4.9-1-7.4-6.6-3.6 3.4-6.5-3.4-6.5 6.6-3.6 1-7.4 7.4.9z"
                />
              </svg>
              <span className="relative text-2xl font-black text-white">{s.n}</span>
            </span>
            <h3 className="text-[22px] font-bold">{s.title}</h3>
            <p className="max-w-[300px] text-base leading-[1.6] text-muted-foreground">{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
