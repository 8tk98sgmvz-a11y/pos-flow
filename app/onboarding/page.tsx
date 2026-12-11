'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Card, Input, Text } from '@/components/ui';
import { sesionActiva } from '@/lib/centro/sesion';
import { guardarNegocio, leerNegocio, negocioConfigurado } from '@/lib/negocio';

export default function OnboardingPage() {
  const router = useRouter();
  const [nombre, setNombre] = useState('');
  const [ruc, setRuc] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [yape, setYape] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    void (async () => {
      if (!(await sesionActiva())) {
        router.replace('/login');
        return;
      }
      const listo = await negocioConfigurado();
      if (listo) router.replace('/');
    })();
  }, [router]);

  const guardar = async () => {
    if (!nombre.trim()) {
      setError('El nombre del negocio es obligatorio');
      return;
    }
    setGuardando(true);
    setError('');
    try {
      await guardarNegocio({ nombre, ruc, whatsapp, yape });
      const guardado = await leerNegocio();
      if (!guardado.nombre.trim()) {
        setError('No se pudo guardar. Inténtalo de nuevo.');
        return;
      }
      router.replace('/');
    } catch {
      setError('No se pudo guardar. Inténtalo de nuevo.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-ds-5">
      <Card className="w-full max-w-md p-ds-6">
        <Text as="p" variant="caption">
          RETAIL OS
        </Text>
        <Text as="h1" variant="title" className="mt-ds-1">
          Tu negocio
        </Text>
        <Text variant="caption" className="mt-ds-1 mb-ds-5">
          Estos datos salen en cada ticket. Solo se piden la primera vez.
        </Text>
        <form
          className="space-y-ds-3"
          onSubmit={(e) => {
            e.preventDefault();
            void guardar();
          }}
        >
          <Input label="Nombre del negocio" value={nombre} onChange={(e) => setNombre(e.target.value)} autoFocus />
          <Input label="RUC" value={ruc} onChange={(e) => setRuc(e.target.value)} placeholder="Opcional" />
          <Input label="WhatsApp" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="Opcional" />
          <Input label="Yape" value={yape} onChange={(e) => setYape(e.target.value)} placeholder="Opcional" />
          {error ? (
            <Text variant="caption" className="text-danger">
              {error}
            </Text>
          ) : null}
          <Button variant="primary" type="submit" className="w-full h-11 mt-ds-2" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Entrar al inicio'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
