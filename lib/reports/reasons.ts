// The client's list of report reasons (CR 24.12.2026), in the client's order.
// The codes match the CHECK constraint of public.reports.reason.
export const REPORT_REASONS = [
  ["harassment", "הטרדה או התנהגות פוגענית"],
  ["abuse", "קללות, איומים או השפלה"],
  ["fake_profile", "פרופיל מזויף או התחזות"],
  ["personal_data", "שימוש בפרטים אישיים של אדם אחר"],
  ["spam", "ספאם או פרסום לא רצוי"],
  ["inappropriate", "תוכן בלתי הולם"],
  ["sexual_harassment", "הטרדה מינית"],
  ["discrimination", "אפליה או גזענות"],
  ["scam", "הונאה או ניסיון לעקוץ משתמשים"],
  ["room_behavior", "התנהגות לא ראויה בחדר למידה"],
  ["harassing_messages", "שליחת הודעות מטרידות"],
  ["service_abuse", "שימוש לרעה בשירותי הפלטפורמה"],
  ["duplicate_account", "חשבון כפול או פעילות חשודה"],
  ["privacy", "הפרת פרטיות או שיתוף מידע אישי ללא הסכמה"],
  ["copyright", "הפרת זכויות יוצרים"],
  ["bug", "תקלה טכנית או באג"],
  ["misleading", "דיווח על תוכן מטעה"],
  ["other", "סיבה אחרת"],
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number][0];

export const REASON_CODES = REPORT_REASONS.map(([code]) => code) as [
  ReportReason,
  ...ReportReason[],
];

export const reasonLabel = (code: string) => REPORT_REASONS.find(([c]) => c === code)?.[1] ?? code;

export const TARGET_TYPES = ["user", "room", "room_message", "direct_message", "general"] as const;
export type ReportTargetType = (typeof TARGET_TYPES)[number];

export const TARGET_LABEL: Record<ReportTargetType, string> = {
  user: "משתמש/ת",
  room: "חדר",
  room_message: "הודעה בחדר",
  direct_message: "הודעה פרטית",
  general: "כללי",
};

export const REPORT_STATUSES = ["open", "handled", "dismissed"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];
export const STATUS_LABEL: Record<ReportStatus, string> = {
  open: "פתוח",
  handled: "טופל",
  dismissed: "נדחה",
};
