import type { Metadata } from "next";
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
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className={`bg-background ${inter.variable} ${jetbrains.variable}`} suppressHydrationWarning>
      <head>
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
