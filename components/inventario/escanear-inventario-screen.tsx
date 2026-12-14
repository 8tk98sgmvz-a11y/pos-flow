'use client';

import { useRouter } from 'next/navigation';
import { EscanerPantalla } from '@/components/inventario/escaner-pantalla';

export function EscanearInventarioScreen() {
  const router = useRouter();
  return <EscanerPantalla onCerrar={() => router.push('/productos')} />;
}
