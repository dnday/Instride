import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { MotionProvider } from "@/components/Motion";
import { PwaManager } from "@/components/PwaManager";
import { Toaster } from "@/components/Toast";
import { THEME_INIT_SCRIPT } from "@/lib/theme";

// Satu keluarga font saja. Nunito: sans membulat yang hangat dan ramah, cocok untuk aplikasi wellbeing
const nunito = Nunito({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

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
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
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
        className={`${nunito.variable} antialiased`}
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
