export type CanalGasto = 'EFECTIVO' | 'YAPE' | 'PLIN' | 'TARJETA' | 'BANCO' | 'BCP' | 'BBVA' | 'INTERBANK';

export type Gasto = {
  id: string;
  descripcion: string;
  monto: number;
  createdAt: string;
  canal: CanalGasto;
};

export type Ingreso = {
  id: string;
  descripcion: string;
  monto: number;
  createdAt: string;
  canal?: CanalGasto;
};

type GastoInput = {
  descripcion: string;
  monto: number;
  canal?: CanalGasto;
  categoria?: string;
};

type IngresoInput = {
  descripcion: string;
  monto: number;
  origen?: string;
  canal?: CanalGasto;
};

async function fetchJson<T>(url: string): Promise<T[]> {
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function canalOf(raw?: string): CanalGasto {
  const canal = String(raw || 'EFECTIVO').toUpperCase();
  if (
    canal === 'YAPE' ||
    canal === 'PLIN' ||
    canal === 'TARJETA' ||
    canal === 'BANCO' ||
    canal === 'BCP' ||
    canal === 'BBVA' ||
    canal === 'INTERBANK'
  ) {
    return canal;
  }
  return 'EFECTIVO';
}

export async function listarGastos(): Promise<Gasto[]> {
  const rows = await fetchJson<Partial<Gasto>>('/api/caja?tipo=gastos');
  return rows
    .map((g) => ({
      id: String(g.id || ''),
      descripcion: String(g.descripcion || 'Gasto'),
      monto: Number(g.monto || 0),
      createdAt: String(g.createdAt || ''),
      canal: canalOf(g.canal),
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function registrarGasto(
  descripcionOrInput: string | GastoInput,
  monto?: number,
  canal: CanalGasto = 'EFECTIVO'
): Promise<Gasto> {
  const descripcion =
    typeof descripcionOrInput === 'string'
      ? descripcionOrInput
      : descripcionOrInput.descripcion;
  const valor =
    typeof descripcionOrInput === 'string' ? Number(monto || 0) : Number(descripcionOrInput.monto || 0);
  const via =
    typeof descripcionOrInput === 'string' ? canal : canalOf(descripcionOrInput.canal);

  const g: Gasto = {
    id: `g-${Date.now()}`,
    descripcion: String(descripcion || '').trim() || 'Gasto',
    monto: Math.round((valor || 0) * 100) / 100,
    createdAt: new Date().toISOString(),
    canal: via,
  };

  const { apiSend } = await import('@/lib/live');
  await apiSend('/api/caja', 'POST', { tipo: 'gasto', ...g });

  return g;
}

export type MovimientoCaja = {
  id: string;
  descripcion: string;
  monto: number;
  canal: string;
  createdAt: string;
  tipo: 'ingreso' | 'gasto';
};

export async function listarCaja(): Promise<MovimientoCaja[]> {
  const rows = await fetchJson<Partial<MovimientoCaja>>('/api/caja');
  return rows.map((r) => ({
    id: String(r.id || ''),
    descripcion: String(r.descripcion || (r.tipo === 'gasto' ? 'Gasto' : 'Ingreso')),
    monto: Number(r.monto || 0),
    canal: String(r.canal || 'EFECTIVO'),
    createdAt: String(r.createdAt || ''),
    tipo: r.tipo === 'gasto' ? 'gasto' : 'ingreso',
  }));
}

export async function listarIngresos(): Promise<Ingreso[]> {
  const rows = await fetchJson<Partial<Ingreso>>('/api/caja?tipo=ingresos');
  return rows
    .map((r) => ({
      id: String(r.id || ''),
      descripcion: String(r.descripcion || 'Ingreso'),
      monto: Number(r.monto || 0),
      createdAt: String(r.createdAt || ''),
      canal: canalOf(r.canal),
    }))
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}

export async function registrarIngreso(
  descripcionOrInput: string | IngresoInput,
  monto?: number
): Promise<Ingreso> {
  const descripcion =
    typeof descripcionOrInput === 'string'
      ? descripcionOrInput
      : descripcionOrInput.descripcion;
  const valor =
    typeof descripcionOrInput === 'string' ? Number(monto || 0) : Number(descripcionOrInput.monto || 0);

  const canal =
    typeof descripcionOrInput === 'string' ? 'EFECTIVO' : canalOf(descripcionOrInput.canal);
  const row: Ingreso = {
    id: `in-${Date.now()}`,
    descripcion: String(descripcion || '').trim() || 'Ingreso',
    monto: Math.round((valor || 0) * 100) / 100,
    createdAt: new Date().toISOString(),
  };

  const { apiSend } = await import('@/lib/live');
  await apiSend('/api/caja', 'POST', { tipo: 'ingreso', canal, ...row });

  return row;
}
