import Link from 'next/link';
import { ADMIN_NAV } from '@/lib/shell/admin-nav';

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6 py-16">
      <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#1A1A1A]">Página no encontrada</h1>
      <p className="mt-2 text-[14px] text-[#616161]">Esa ruta no existe en POS Flow.</p>
      <ul className="mt-6 space-y-2">
        {ADMIN_NAV.map((item) => (
          <li key={item.id}>
            <Link href={item.href} className="text-[14px] font-medium text-[#1A1A1A] underline">
              {item.name}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
