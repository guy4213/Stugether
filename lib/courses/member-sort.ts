// "מיון לפי" of the course members (Figma "עמוד קורס פנימי מצב אופציות
// פתוחות"), kept in ?sort=. "match" is the default and stays out of the URL.
export type MemberSort = "alpha_asc" | "alpha_desc" | "match" | "shared_courses";

export const MEMBER_SORTS: readonly MemberSort[] = [
  "alpha_asc",
  "alpha_desc",
  "match",
  "shared_courses",
];

export function parseMemberSort(value: string | undefined): MemberSort {
  return MEMBER_SORTS.includes(value as MemberSort) ? (value as MemberSort) : "match";
}
