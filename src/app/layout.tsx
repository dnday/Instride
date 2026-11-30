import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Fraunces } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { MotionProvider } from "@/components/Motion";
import { PwaManager } from "@/components/PwaManager";
import { Toaster } from "@/components/Toast";
import { THEME_INIT_SCRIPT } from "@/lib/theme";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
// Serif humanis untuk judul: memberi kesan hangat & menenangkan
const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

const description = "Pantau wellbeing mahasiswa dengan mood tracker, jurnal, dan analisis sentimen AI.";
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const metadata: Metadata = {
  metadataBase: new URL("https://dnday.github.io"),
  title: "Instride",
  description,
  manifest: `${base}/manifest.webmanifest`,
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Instride",
  },
  icons: {
    icon: [
      { url: `${base}/icons/icon-192.png`, sizes: "192x192", type: "image/png" },
      { url: `${base}/icons/icon-512.png`, sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: `${base}/icons/icon-192.png`, sizes: "192x192", type: "image/png" }],
  },
  openGraph: { title: "Instride", description, type: "website", locale: "id_ID", images: [`${base}/share.jpg`] },
  twitter: { card: "summary_large_image", title: "Instride", description, images: [`${base}/share.jpg`] },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#2A7470" },
    { media: "(prefers-color-scheme: dark)", color: "#0F1616" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${fraunces.variable} antialiased`}
      >
        <Script id="theme-init" strategy="beforeInteractive">
          {THEME_INIT_SCRIPT}
        </Script>
        <MotionProvider>
          <PwaManager />
          {children}
          <Toaster />
        </MotionProvider>
      </body>
    </html>
  );
}
