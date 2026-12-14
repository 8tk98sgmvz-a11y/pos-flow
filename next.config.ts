import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ['@neondatabase/serverless', 'ws'],
  /**
   * Documentos/rutas de app sin caché HTML viejo (evita ChunkLoadError tras build).
   * Los assets hashed en /_next/static siguen con caché por defecto de Next.
   */
  async headers() {
    return [
      {
        source: '/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'private, no-cache, no-store, max-age=0, must-revalidate',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
