// A legal document (terms, privacy policy) as data, rendered by
// components/legal/legal-document.tsx. Text only, never HTML.
export type LegalBlock =
  | { kind: "h"; text: string }
  | { kind: "p" | "bullet"; lead?: string; text: string }
  | {
      kind: "item";
      /** The Word numbering, e.g. "10." or "13.2." */
      n: string;
      level: number;
      lead?: string;
      text: string;
      /** The first "מדיניות הפרטיות" in the text links to /privacy. */
      privacyLink?: boolean;
    };
