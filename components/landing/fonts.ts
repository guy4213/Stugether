import { Assistant, Google_Sans, Heebo, Playfair_Display } from "next/font/google";

// Typefaces of the Figma landing page ("דף נחיתה לפיתוח", 11.2026), scoped to
// the landing page through their CSS variables (see the font-lp-* tokens in
// globals.css). The display face "FUP Galil" is not on Google Fonts; headings
// fall back to Rubik until its webfont is added.
export const googleSans = Google_Sans({
  variable: "--font-google-sans",
  subsets: ["hebrew", "latin"],
  display: "swap",
  // next/font has no metrics for Google Sans to size a fallback face.
  adjustFontFallback: false,
  fallback: ["system-ui", "sans-serif"],
});

// Buttons in the hero and the people section.
export const assistant = Assistant({
  variable: "--font-assistant",
  subsets: ["hebrew", "latin"],
  display: "swap",
});

// The small product mockups (cards, toolbars, chat bubbles).
export const heebo = Heebo({
  variable: "--font-heebo",
  subsets: ["hebrew", "latin"],
  display: "swap",
  preload: false,
});

// The handwritten math on the shared-board spotlight.
export const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  style: "italic",
  display: "swap",
  preload: false,
});

export const landingFontVariables = [googleSans, assistant, heebo, playfair]
  .map((font) => font.variable)
  .join(" ");
