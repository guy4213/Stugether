import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import type { LegalBlock } from "@/lib/legal/document";
import { PRIVACY_PATH } from "@/lib/legal/privacy";

const EMAIL_RE = /([\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g;

// Email addresses become mailto links; everything else stays plain text.
function withEmails(text: string): ReactNode[] {
  return text.split(EMAIL_RE).map((part, i) =>
    i % 2 === 1 ? (
      <a key={i} href={`mailto:${part}`} dir="ltr">
        {part}
      </a>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

function body(block: { lead?: string; text: string; privacyLink?: boolean }): ReactNode {
  let text: ReactNode = withEmails(block.text);
  const phrase = "מדיניות הפרטיות";
  if (block.privacyLink && block.text.includes(phrase)) {
    const at = block.text.indexOf(phrase);
    text = (
      <>
        {withEmails(block.text.slice(0, at))}
        <Link href={PRIVACY_PATH}>{phrase}</Link>
        {withEmails(block.text.slice(at + phrase.length))}
      </>
    );
  }
  return (
    <>
      {block.lead && <strong>{block.lead}</strong>}
      {text}
    </>
  );
}

// Renders the lawyer's document in order: chapter headings, numbered
// sections (the Word numbering, so cross-references match), sub-sections,
// bullets and plain paragraphs.
export function LegalDocument({ blocks }: { blocks: LegalBlock[] }) {
  return (
    <div className="space-y-3">
      {blocks.map((block, i) => {
        switch (block.kind) {
          case "h":
            return (
              <h2 key={i} className="pt-5 text-xl font-bold">
                {block.text}
              </h2>
            );
          case "bullet":
            return (
              <p key={i} className="flex gap-2 ps-2">
                <span aria-hidden>•</span>
                <span>{body(block)}</span>
              </p>
            );
          case "item":
            return (
              <p key={i} className={`flex gap-2 ${block.level > 0 ? "ps-8" : ""}`}>
                <span className="shrink-0 font-medium tabular-nums" dir="ltr">
                  {block.n}
                </span>
                <span>{body(block)}</span>
              </p>
            );
          default:
            return <p key={i}>{body(block)}</p>;
        }
      })}
    </div>
  );
}
