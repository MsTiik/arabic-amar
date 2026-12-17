/**
 * The page background of each theme as a hex colour (from `--background` in
 * globals.css). Used for `<meta name="theme-color">` and the web manifest,
 * which iOS and Android paint behind the status bar, so the bar blends into
 * the app instead of showing a stripe of a different colour.
 *
 * A plain module (no "use client") so server files like the layout and the
 * manifest can read the values. Keep in sync with globals.css.
 */
export const THEME_COLORS = {
  light: "#fdf9f0",
  dark: "#132331",
} as const;
