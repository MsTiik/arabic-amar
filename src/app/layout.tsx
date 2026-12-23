import Link from "next/link";
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import localFont from "next/font/local";
import { Analytics } from "@vercel/analytics/next";

import { ProgressSyncProvider } from "@/components/progress-sync-provider";
import { PwaSetup } from "@/components/pwa-setup";
import { TabBar } from "@/components/tab-bar";
import { Topbar } from "@/components/topbar";
import { WhatsNewDialog } from "@/components/whats-new-dialog";
import { learnerBootstrapScript } from "@/lib/learner-status";
import { SALAHFLOW_URL, SITE_CONTACT_EMAIL, SITE_URL } from "@/lib/site";
import { themeBootstrapScript } from "@/lib/theme";
import { THEME_COLORS } from "@/lib/theme-colors";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// Self-hosted Noto Naskh Arabic (Medium). Naskh is the traditional book/Quran
// hand and has full coverage of tashkeel (fathatan, dammatan, kasratan, fatha,
// damma, kasra, shadda, sukun, dagger alif, etc.) — preserving every diacritic
// from the source doc end-to-end.
const notoArabic = localFont({
  variable: "--font-noto-arabic",
  src: [
    { path: "./fonts/NotoNaskhArabic-Medium.ttf", weight: "500", style: "normal" },
  ],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Arabic Amar — Quranic Arabic learning",
    template: "%s · Arabic Amar",
  },
  description:
    "Learn Quranic Arabic a few words at a time. Short practice sessions from the AMAR Arabic Programme. Free, no sign-up needed.",
  // No title or description here: each page's own are used in its preview.
  // The picture is src/app/opengraph-image.png.
  openGraph: { type: "website", siteName: "Arabic Amar", locale: "en_GB" },
  twitter: { card: "summary_large_image" },
  applicationName: "Arabic Amar",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Arabic Amar",
  },
  icons: {
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Match the page background so the status bar blends into the app.
  // `applyTheme` repoints these at the in-app light/dark choice at runtime.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.dark },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${notoArabic.variable} h-full antialiased`}
      // Bootstrap script and `applyTheme` mutate the className/style here at
      // runtime, which would otherwise trigger a hydration mismatch warning.
      suppressHydrationWarning
    >
      <head>
        {/* Inline bootstrap so the saved theme class is applied to <html>
            before paint, preventing a flash of the wrong theme. Must run
            synchronously before the body renders. */}
        <script dangerouslySetInnerHTML={{ __html: themeBootstrapScript }} />
        <script dangerouslySetInnerHTML={{ __html: learnerBootstrapScript }} />
      </head>
      <body className="min-h-full bg-background text-foreground flex flex-col">
        <ProgressSyncProvider>
          <Topbar />
          <main id="content" tabIndex={-1} className="site-main flex-1 flex flex-col scroll-mt-16 outline-none">{children}</main>
          <footer className="site-footer border-t border-hairline px-4 py-8 text-center text-xs text-muted-foreground">
            <div className="mx-auto mb-5 flex max-w-6xl flex-col items-center gap-3 sm:flex-row sm:justify-between">
              <Link
                href="/"
                className="inline-flex items-center gap-2 text-sm font-semibold tracking-tight text-foreground"
              >
                <span
                  className="brand-panel flex h-7 w-7 items-center justify-center rounded-[8px] font-arabic-display text-base leading-none text-accent-gold"
                  aria-hidden
                >
                  ع
                </span>
                Arabic <span className="text-primary">AMAR</span>
              </Link>
              <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs font-medium">
                <Link className="hover:text-foreground" href="/topics">Lessons</Link>
                <Link className="hover:text-foreground" href="/read">Foundations</Link>
                <Link className="hover:text-foreground" href="/vocabulary">Vocabulary</Link>
                <Link className="hover:text-foreground" href="/grammar">Grammar</Link>
                <Link className="hover:text-foreground" href="/practice">Practice</Link>
                <Link className="hover:text-foreground" href="/about">About</Link>
              </nav>
            </div>
            <p>
              Built from the{" "}
              <a className="underline hover:text-foreground" href="/about">
                AMAR Arabic Programme study notes
              </a>
              . Tashkeel preserved end-to-end.
            </p>
            <p className="mt-1.5 text-muted-foreground">
              Pronunciations from{" "}
              <a
                className="underline hover:text-foreground"
                href="https://lingualibre.org/wiki/LinguaLibre:Main_Page"
                target="_blank"
                rel="noreferrer"
              >
                Lingua Libre
              </a>{" "}
              and{" "}
              <a
                className="underline hover:text-foreground"
                href="https://commons.wikimedia.org/"
                target="_blank"
                rel="noreferrer"
              >
                Wikimedia Commons
              </a>{" "}
              (CC-BY-SA). Qur&apos;ān recitation by Mishary Al-Afasy via{" "}
              <a
                className="underline hover:text-foreground"
                href="https://quran.com/"
                target="_blank"
                rel="noreferrer"
              >
                Quran.com
              </a>
              .
            </p>
            <p className="mt-1.5 text-muted-foreground">
              Feedback?{" "}
              <a className="underline hover:text-foreground" href={`mailto:${SITE_CONTACT_EMAIL}`}>
                Get in touch
              </a>
              {" · Also try "}
              <a
                className="underline hover:text-foreground"
                href={SALAHFLOW_URL}
                target="_blank"
                rel="noreferrer"
              >
                SalahFlow
              </a>
              {" for your daily salah."}
            </p>
          </footer>
          <TabBar />
          <PwaSetup />
          <WhatsNewDialog />
        </ProgressSyncProvider>
        <Analytics />
      </body>
    </html>
  );
}
