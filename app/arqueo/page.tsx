'use client';

import { ArqueoShell } from '@/components/dashboard/arqueo-shell';
import { Badge, Button, Card, Input, Text } from '@/components/ui';
import { soles } from '@/lib/arqueo/formato';
import { useArqueo } from '@/lib/arqueo/use-arqueo';

export default function ArqueoPage() {
  const { sistema, ultimo, mostrar, setMostrar, contado, setContado, guardar } = useArqueo();

  return (
    <ArqueoShell>
      <div className="grid max-w-3xl grid-cols-1 gap-3 sm:grid-cols-2">
        <Card className="border-l-4 border-l-[#1A1A1A] p-4">
          <Text variant="caption">Efectivo que el sistema espera</Text>
          <p className="mt-1 text-[32px] font-semibold tabular-nums tracking-[-0.03em] text-[#1A1A1A]">
            {mostrar ? soles(sistema) : '••••••'}
          </p>
          <Button variant="ghost" className="mt-3 h-9 px-0 text-[13px]" onClick={() => setMostrar((v) => !v)}>
            {mostrar ? 'Ocultar' : 'Mostrar sistema'}
          </Button>
        </Card>
        <Card className="p-4">
          <Text variant="caption">Contado en el cajón</Text>
          <Input
            value={contado}
            onChange={(e) => setContado(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && guardar()}
            type="number"
            placeholder="0.00"
            className="mt-2 h-12 text-[22px] font-semibold tabular-nums"
            autoFocus
          />
          <Button variant="primary" className="mt-3 h-12 w-full text-[15px] font-semibold" onClick={guardar}>
            Cerrar arqueo
          </Button>
        </Card>
      </div>
      {ultimo ? (
        <Card className="mt-3 flex max-w-3xl items-center justify-between p-4">
          <Text as="span" variant="caption">
            Último cierre {soles(ultimo.declarado)}
          </Text>
          <Badge variant={ultimo.diferencia === 0 ? 'success' : 'danger'}>
            <span className="tabular-nums">
              {ultimo.diferencia >= 0 ? '+' : ''}
              {soles(ultimo.diferencia)}
            </span>
          </Badge>
        </Card>
      ) : null}
    </ArqueoShell>
  );
}
