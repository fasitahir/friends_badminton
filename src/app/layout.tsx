import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Space_Grotesk, Plus_Jakarta_Sans, Lora } from "next/font/google";
import { Sidebar, MobileNav } from "@/components/layout/sidebar";
import { MobileHeader } from "@/components/layout/mobile-header";
import { MobileHeaderSlot, SidebarSlot } from "@/components/layout/app-nav-shell";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { PaletteProvider, PALETTE_SCRIPT } from "@/components/layout/palette-context";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-heading",
  subsets: ["latin"],
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Shuttle Stats — Badminton Club Match Centre",
    template: "%s — Shuttle Stats",
  },
  description:
    "Track badminton matches, analyze player performance, and discover winning partnerships with detailed Elo statistics.",
  openGraph: {
    title: "Shuttle Stats — Badminton Analytics",
    description:
      "Track badminton matches, Elo power rankings, monthly win rates, and winning partnerships.",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f4f1" },
    { media: "(prefers-color-scheme: dark)", color: "#141212" },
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
      className={`${geistSans.variable} ${geistMono.variable} ${spaceGrotesk.variable} ${plusJakartaSans.variable} ${lora.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Palette flash-prevention — runs synchronously before first paint */}
        <script
          id="hm-palette-script"
          dangerouslySetInnerHTML={{ __html: PALETTE_SCRIPT }}
          suppressHydrationWarning
        />
      </head>
      <body className="min-h-full flex flex-col md:flex-row relative font-sans" suppressHydrationWarning>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <PaletteProvider>
            <TooltipProvider>
              <Suspense fallback={<Sidebar isAdmin={false} />}>
                <SidebarSlot />
              </Suspense>
              <Suspense fallback={<MobileHeader isAdmin={false} />}>
                <MobileHeaderSlot />
              </Suspense>
              <main className="flex-1 min-w-0 min-h-screen pb-20 md:pb-0">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
                  {children}
                </div>
              </main>
              <MobileNav />
            </TooltipProvider>
          </PaletteProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
