'use client';

import { ArqueoShell } from '@/components/dashboard/arqueo-shell';
import { Badge, Button, Card, Input, Text } from '@/components/ui';
import { soles } from '@/lib/arqueo/formato';
import { useArqueo } from '@/lib/arqueo/use-arqueo';

export default function ArqueoPage() {
  const { sistema, ultimo, mostrar, setMostrar, contado, setContado, guardar } = useArqueo();

  return (
    <ArqueoShell>
      <Card className="p-ds-5 max-w-md">
        <Input
          value={contado}
          onChange={(e) => setContado(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && guardar()}
          type="number"
          placeholder="¿Cuánto hay en el cajón?"
          className="h-12 font-mono text-lg"
          autoFocus
        />
        <Button variant="primary" className="mt-3 w-full h-11" onClick={guardar}>
          Cerrar arqueo
        </Button>
        <Button variant="ghost" className="mt-3 w-full h-9 text-xs" onClick={() => setMostrar((v) => !v)}>
          {mostrar ? `Sistema ${soles(sistema)}` : 'Mostrar sistema'}
        </Button>
        {ultimo ? (
          <div className="mt-4 pt-3 border-t border-[rgb(var(--ds-color-border)_/_var(--ds-border-opacity))] flex items-center justify-between">
            <Text as="span" variant="caption">
              Último {soles(ultimo.declarado)}
            </Text>
            <Badge variant={ultimo.diferencia === 0 ? 'success' : 'danger'}>
              {ultimo.diferencia >= 0 ? '+' : ''}
              {soles(ultimo.diferencia)}
            </Badge>
          </div>
        ) : null}
      </Card>
    </ArqueoShell>
  );
}
