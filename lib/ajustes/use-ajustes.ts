'use client';

import { useEffect, useState } from 'react';
import { guardarNegocio, leerNegocio } from '@/lib/negocio';

export function useAjustes() {
  const [nombre, setNombre] = useState('');
  const [ruc, setRuc] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [yape, setYape] = useState('');
  const [aviso, setAviso] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    void leerNegocio().then((n) => {
      setNombre(n.nombre);
      setRuc(n.ruc);
      setWhatsapp(n.whatsapp);
      setYape(n.yape);
    });
  }, []);

  const guardar = async () => {
    if (!nombre.trim()) {
      setAviso('El nombre del negocio es obligatorio');
      return;
    }
    setGuardando(true);
    setAviso('');
    try {
      await guardarNegocio({ nombre, ruc, whatsapp, yape });
      setAviso('Guardado');
    } catch {
      setAviso('No se pudo guardar');
    } finally {
      setGuardando(false);
    }
  };

  return { nombre, setNombre, ruc, setRuc, whatsapp, setWhatsapp, yape, setYape, aviso, guardando, guardar };
}
