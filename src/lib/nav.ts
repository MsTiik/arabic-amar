/** Which pages belong to each main section, so both nav bars agree on where you are. */
export const NAV_SECTIONS = {
  home: ["/"],
  lessons: ["/topics", "/levels"],
  foundations: ["/read"],
  vocabulary: ["/vocabulary"],
  grammar: ["/grammar"],
  practice: ["/practice", "/start"],
} as const;

export type NavSection = keyof typeof NAV_SECTIONS;

export function navSectionOf(pathname: string): NavSection | null {
  for (const [section, paths] of Object.entries(NAV_SECTIONS) as [NavSection, readonly string[]][]) {
    if (paths.some((path) => pathname === path || (path !== "/" && pathname.startsWith(`${path}/`)))) {
      return section;
    }
  }
  return null;
}
