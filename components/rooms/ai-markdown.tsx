import { Fragment, type ReactNode } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

// Minimal markdown for AI answers (SPEC §4.6: AI messages in a distinct style).
// Covers what Gemini actually sends in a short chat reply: paragraphs, "-"/"*"
// and numbered lists, "#" headings, ``` code blocks, **bold**, *italic*,
// `code`, and math: $inline$, \(inline\), $$display$$ and \[display\].
// Text is built as React nodes; the only HTML string is KaTeX's own output,
// rendered with trust: false (no \href, \url, \html* or raw HTML), so model
// output can't inject markup.

// Math is cut out first, so "_" and "*" inside a formula are never read as
// italic markers.
const MATH_RE = /(\$\$[^$]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$[^$\n]+?\$)/g;
const INLINE_RE = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*|_[^_\s][^_]*_)/g;

function Formula({ tex, display }: { tex: string; display: boolean }) {
  const html = katex.renderToString(tex, {
    displayMode: display,
    throwOnError: false,
    trust: false,
    strict: "ignore",
    output: "htmlAndMathml",
  });
  // LTR inside the RTL bubble, so the formula's parts keep their order.
  // A <span> even for display math: it can sit inside a <p> or <li>.
  return display ? (
    <span
      dir="ltr"
      className="block overflow-x-auto overflow-y-hidden py-1 text-center"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  ) : (
    <span
      dir="ltr"
      className="inline-block max-w-full"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function mathOf(part: string): { tex: string; display: boolean } | null {
  if (part.length > 4 && part.startsWith("$$") && part.endsWith("$$")) {
    return { tex: part.slice(2, -2), display: true };
  }
  if (part.length > 4 && part.startsWith("\\[") && part.endsWith("\\]")) {
    return { tex: part.slice(2, -2), display: true };
  }
  if (part.length > 4 && part.startsWith("\\(") && part.endsWith("\\)")) {
    return { tex: part.slice(2, -2), display: false };
  }
  if (part.length > 2 && part.startsWith("$") && part.endsWith("$")) {
    return { tex: part.slice(1, -1), display: false };
  }
  return null;
}

function renderInline(text: string): ReactNode[] {
  return text.split(MATH_RE).flatMap((chunk, c) => {
    const math = mathOf(chunk);
    if (math) return [<Formula key={`m${c}`} tex={math.tex} display={math.display} />];
    return renderText(chunk).map((node, i) => <Fragment key={`${c}-${i}`}>{node}</Fragment>);
  });
}

function renderText(text: string): ReactNode[] {
  return text.split(INLINE_RE).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code key={i} className="rounded bg-white/70 px-1 py-0.5 font-mono text-[0.9em]" dir="ltr">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (
      part.length > 2 &&
      ((part.startsWith("*") && part.endsWith("*")) || (part.startsWith("_") && part.endsWith("_")))
    ) {
      return <em key={i}>{part.slice(1, -1)}</em>;
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

type Block =
  | { kind: "p"; lines: string[] }
  | { kind: "ul" | "ol"; items: string[] }
  | { kind: "h"; text: string }
  | { kind: "code"; text: string }
  | { kind: "math"; text: string };

function parseBlocks(source: string): Block[] {
  const blocks: Block[] = [];
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim().startsWith("```")) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) body.push(lines[i++]);
      i++; // closing fence (or end of text)
      blocks.push({ kind: "code", text: body.join("\n") });
      continue;
    }
    // A display formula over several lines: "$$" or "\[" opens it, the
    // matching "$$" or "\]" closes it.
    const open = line.trim().startsWith("$$") ? "$$" : line.trim().startsWith("\\[") ? "\\[" : null;
    if (open) {
      const close = open === "$$" ? "$$" : "\\]";
      const first = line.trim().slice(2);
      if (!first.includes(close)) {
        const body: string[] = [first];
        i++;
        while (i < lines.length && !lines[i].includes(close)) body.push(lines[i++]);
        if (i < lines.length) body.push(lines[i].slice(0, lines[i].indexOf(close)));
        i++;
        blocks.push({ kind: "math", text: body.join("\n") });
        continue;
      }
    }
    if (line.trim() === "") {
      i++;
      continue;
    }
    const heading = line.match(/^\s*#{1,6}\s+(.*)$/);
    if (heading) {
      blocks.push({ kind: "h", text: heading[1] });
      i++;
      continue;
    }
    const listKind = /^\s*[-*•]\s+/.test(line) ? "ul" : /^\s*\d+[.)]\s+/.test(line) ? "ol" : null;
    if (listKind) {
      const re = listKind === "ul" ? /^\s*[-*•]\s+/ : /^\s*\d+[.)]\s+/;
      const items: string[] = [];
      while (i < lines.length && re.test(lines[i])) items.push(lines[i++].replace(re, ""));
      blocks.push({ kind: listKind, items });
      continue;
    }
    // The first line always belongs to the paragraph (a one-line "$$...$$"
    // lands here), so the loop below always moves on.
    const para: string[] = [lines[i++]];
    while (
      i < lines.length &&
      !/^\s*(\$\$|\\\[)/.test(lines[i]) &&
      lines[i].trim() !== "" &&
      !/^\s*([-*•]|\d+[.)]|#{1,6})\s+/.test(lines[i]) &&
      !lines[i].trim().startsWith("```")
    ) {
      para.push(lines[i++]);
    }
    blocks.push({ kind: "p", lines: para });
  }
  return blocks;
}

export function AiMarkdown({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-2">
      {parseBlocks(text).map((block, i) => {
        switch (block.kind) {
          case "h":
            return (
              <p key={i} className="font-bold">
                {renderInline(block.text)}
              </p>
            );
          case "math":
            return <Formula key={i} tex={block.text} display />;
          case "code":
            return (
              <pre
                key={i}
                dir="ltr"
                className="overflow-x-auto rounded-lg bg-white/70 p-2.5 text-start font-mono text-xs"
              >
                {block.text}
              </pre>
            );
          case "ul":
          case "ol": {
            const List = block.kind;
            return (
              <List
                key={i}
                className={
                  block.kind === "ul" ? "list-disc space-y-1 ps-5" : "list-decimal space-y-1 ps-5"
                }
              >
                {block.items.map((item, j) => (
                  <li key={j}>{renderInline(item)}</li>
                ))}
              </List>
            );
          }
          default:
            return (
              <p key={i}>
                {block.lines.map((l, j) => (
                  <Fragment key={j}>
                    {j > 0 && <br />}
                    {renderInline(l)}
                  </Fragment>
                ))}
              </p>
            );
        }
      })}
    </div>
  );
}
