'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Card, Input, Text } from '@/components/ui';
import { BotonInstalar } from '@/components/pwa/boton-instalar';
import { limpiarVistaLocal } from '@/lib/centro/sesion';
import { negocioConfigurado } from '@/lib/negocio';
import { fetchRed } from '@/lib/red';
import { guardarSesionLocal } from '@/lib/sesion-local';

export default function LoginPage() {
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [crear, setCrear] = useState(false);
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const router = useRouter();

  const enviar = async () => {
    setOcupado(true);
    setError('');
    try {
      limpiarVistaLocal();
      const res = await fetchRed(crear ? '/api/cuenta' : '/api/sesion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ correo, clave }),
        timeoutMs: 20000,
        reintentos: 1,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(String(data.error || (crear ? 'No se pudo crear la cuenta' : 'No se pudo entrar')));
        return;
      }
      guardarSesionLocal(String(data.nombre || ''));
      if (crear) {
        router.push('/onboarding');
        return;
      }
      const listo = await negocioConfigurado();
      router.push(listo === false ? '/onboarding' : '/');
    } catch (e) {
      setError('Internet lento. No se pudo entrar todavía. Inténtalo de nuevo.');
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div className="min-h-screen text-foreground flex items-center justify-center p-ds-5">
      <Card className="w-full max-w-md p-ds-6">
        <Text as="p" variant="caption">
          RETAIL OS
        </Text>
        <Text as="h1" variant="title" className="mt-ds-1">
          {crear ? 'Crear cuenta' : 'Entrar'}
        </Text>
        <Text variant="caption" className="mt-ds-1 mb-ds-5">
          {crear
            ? 'Tu pantalla empieza vacía. Después cargas el nombre de tu negocio.'
            : 'Cada cuenta ve solo su negocio, sus productos y su caja.'}
        </Text>
        <form
          className="space-y-ds-3"
          onSubmit={(e) => {
            e.preventDefault();
            void enviar();
          }}
        >
          <Input
            label="Correo o usuario"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            autoComplete="username"
            autoFocus
          />
          <Input
            label="Contraseña"
            type="password"
            value={clave}
            onChange={(e) => setClave(e.target.value)}
            autoComplete={crear ? 'new-password' : 'current-password'}
          />
          {error ? (
            <Text variant="caption" className="text-danger">
              {error}
            </Text>
          ) : null}
          <Button variant="primary" type="submit" className="w-full h-11" disabled={ocupado}>
            {ocupado ? 'Un momento…' : crear ? 'Crear y empezar' : 'Entrar'}
          </Button>
        </form>
        <button
          type="button"
          className="mt-ds-4 block text-caption text-muted"
          onClick={() => {
            setCrear((v) => !v);
            setError('');
          }}
        >
          {crear ? 'Ya tengo cuenta' : 'Crear cuenta nueva'}
        </button>
        <BotonInstalar discreto />
      </Card>
    </div>
  );
}
