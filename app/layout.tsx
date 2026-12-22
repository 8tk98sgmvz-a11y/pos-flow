import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { FeedbackBoot } from "@/components/feedback-boot";
import GuardarServidor from "@/components/GuardarServidor";
import { RouteBoundary } from "@/components/route-boundary";
import { StoreProvider } from "@/lib/store";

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
    <html lang="es" className={`bg-background ${inter.variable} ${jetbrains.variable}`}>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <StoreProvider>
          <FeedbackBoot />
          <GuardarServidor />
          <RouteBoundary>{children}</RouteBoundary>
        </StoreProvider>
      </body>
    </html>
  );
}
