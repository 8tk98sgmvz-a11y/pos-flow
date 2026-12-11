'use client';

import { useState } from 'react';
import { AjusteApariencia } from './ajuste-apariencia';
import { AjusteCuadre } from './ajuste-cuadre';
import { AjusteNav } from './ajuste-nav';
import { AjusteNegocio } from './ajuste-negocio';
import { AjustePasarela } from './ajuste-pasarela';
import type { SeccionId } from './ajuste-secciones';

export function AjustesPantalla() {
  const [seccion, setSeccion] = useState<SeccionId>('negocio');

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 md:flex-row md:items-start">
      <AjusteNav seccion={seccion} onSeccion={setSeccion} />
      <div className="min-w-0 flex-1">
        {seccion === 'negocio' && <AjusteNegocio />}
        {seccion === 'pasarelas' && <AjustePasarela />}
        {seccion === 'cuadre' && <AjusteCuadre />}
        {seccion === 'apariencia' && <AjusteApariencia />}
      </div>
    </div>
  );
}
