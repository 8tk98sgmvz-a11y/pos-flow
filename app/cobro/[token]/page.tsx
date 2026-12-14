import { notFound, redirect } from 'next/navigation';
import { CobroIzipay } from '@/components/pos/cobro-izipay';
import { leerCobroPublico } from '@/lib/services/server/cobro';

export const dynamic = 'force-dynamic';

export default async function CobroPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const cobro = await leerCobroPublico(token);
  if (!cobro) notFound();
  if (cobro.proveedor === 'culqi' && cobro.url && cobro.estado === 'pending') redirect(cobro.url);
  return (
    <CobroIzipay
      token={token}
      nombre={cobro.nombre}
      monto={cobro.montoBruto}
      estadoInicial={cobro.estado}
      checkout={cobro.checkout}
      urlExterna={cobro.url}
    />
  );
}
