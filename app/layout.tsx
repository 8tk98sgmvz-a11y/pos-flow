import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { FeedbackBoot } from "@/components/feedback-boot";
import GuardarServidor from "@/components/GuardarServidor";
import { RouteBoundary } from "@/components/route-boundary";
import { RedBoot } from "@/components/red-boot";
import { TemaBoot } from "@/components/tema-boot";
import { StoreProvider } from "@/lib/store";

const TEMA_BOOT = `(function(){try{var p=JSON.parse(localStorage.getItem('pos-ajustes')||'{}');if(p.modoOscuro){var r=document.documentElement;r.classList.add('dark');r.dataset.theme='dark';r.style.colorScheme='dark';}}catch(e){}})();`;

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
});

export const metadata: Metadata = {
  title: "POS Flow",
  description:
    "Punto de venta profesional con catálogo, inteligencia comercial y garantías digitales.",
  applicationName: "POS Flow",
  appleWebApp: {
    capable: true,
    title: "POS Flow",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#1A1A1A",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className={`bg-background ${inter.variable} ${jetbrains.variable}`} suppressHydrationWarning>
      <head>
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="POS Flow" />
        <meta name="mobile-web-app-capable" content="yes" />
        <script dangerouslySetInnerHTML={{ __html: TEMA_BOOT }} />
      </head>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <StoreProvider>
          <TemaBoot />
          <RedBoot />
          <FeedbackBoot />
          <GuardarServidor />
          <RouteBoundary>{children}</RouteBoundary>
        </StoreProvider>
      </body>
    </html>
  );
}
