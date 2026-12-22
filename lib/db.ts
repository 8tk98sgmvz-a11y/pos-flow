import { neonConfig, Pool, type PoolClient } from '@neondatabase/serverless';
import ws from 'ws';
import { hashClave } from '@/lib/clave';

neonConfig.webSocketConstructor = ws;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS ventas (
    id TEXT PRIMARY KEY,
    "createdAt" TEXT NOT NULL,
    "montoTotal" DOUBLE PRECISION NOT NULL,
    "costoTotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    canal TEXT NOT NULL,
    descripcion TEXT,
    estado TEXT NOT NULL DEFAULT 'PENDING',
    "idempotencyKey" TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS gastos (
    id TEXT PRIMARY KEY,
    descripcion TEXT NOT NULL,
    monto DOUBLE PRECISION NOT NULL,
    canal TEXT NOT NULL DEFAULT 'EFECTIVO',
    "createdAt" TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS ingresos (
    id TEXT PRIMARY KEY,
    descripcion TEXT NOT NULL,
    monto DOUBLE PRECISION NOT NULL,
    canal TEXT NOT NULL DEFAULT 'EFECTIVO',
    "createdAt" TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS productos (
    id TEXT PRIMARY KEY,
    nombre TEXT NOT NULL,
    precio DOUBLE PRECISION NOT NULL,
    costo DOUBLE PRECISION NOT NULL DEFAULT 0,
    stock DOUBLE PRECISION NOT NULL DEFAULT 0,
    sku TEXT,
    imagen TEXT,
    "createdAt" TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS cuentas_por_cobrar (
    id TEXT PRIMARY KEY,
    "createdAt" TEXT NOT NULL,
    cliente TEXT NOT NULL,
    descripcion TEXT,
    monto DOUBLE PRECISION NOT NULL,
    estado TEXT NOT NULL DEFAULT 'ABIERTA',
    "ventaId" TEXT,
    telefono TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS cuentas_por_pagar (
    id TEXT PRIMARY KEY,
    "createdAt" TEXT NOT NULL,
    proveedor TEXT NOT NULL,
    descripcion TEXT,
    monto DOUBLE PRECISION NOT NULL,
    estado TEXT NOT NULL DEFAULT 'ABIERTA',
    "fechaVencimiento" TEXT,
    categoria TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS arqueos (
    id TEXT PRIMARY KEY,
    "createdAt" TEXT,
    declarado DOUBLE PRECISION,
    sistema DOUBLE PRECISION,
    diferencia DOUBLE PRECISION
  )`,
  `CREATE TABLE IF NOT EXISTS venta_items (
    id TEXT PRIMARY KEY,
    "ventaId" TEXT NOT NULL,
    "productoId" TEXT,
    nombre TEXT NOT NULL,
    sku TEXT,
    quantity DOUBLE PRECISION NOT NULL,
    precio DOUBLE PRECISION NOT NULL,
    costo DOUBLE PRECISION NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS unidades (
    id TEXT PRIMARY KEY,
    sku TEXT NOT NULL,
    codigo TEXT NOT NULL,
    estado TEXT NOT NULL DEFAULT 'EN_TIENDA',
    "createdAt" TEXT NOT NULL,
    "vendidaAt" TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS garantias (
    id TEXT PRIMARY KEY,
    codigo TEXT NOT NULL,
    sku TEXT,
    producto TEXT,
    dias INTEGER NOT NULL DEFAULT 30,
    "createdAt" TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS pedidos (
    id TEXT PRIMARY KEY,
    "createdAt" TEXT NOT NULL,
    producto TEXT NOT NULL,
    sku TEXT,
    precio DOUBLE PRECISION NOT NULL DEFAULT 0,
    estado TEXT NOT NULL DEFAULT 'PENDIENTE'
  )`,
  `CREATE TABLE IF NOT EXISTS negocio (
    id INTEGER PRIMARY KEY,
    nombre TEXT DEFAULT '',
    ruc TEXT DEFAULT '',
    whatsapp TEXT DEFAULT '',
    yape TEXT DEFAULT '',
    CONSTRAINT negocio_singleton CHECK (id = 1)
  )`,
  `CREATE TABLE IF NOT EXISTS conciliacion_ids (
    "ventaId" TEXT PRIMARY KEY
  )`,
  `CREATE TABLE IF NOT EXISTS conciliacion_matches (
    "bancoRef" TEXT PRIMARY KEY,
    "ventaId" TEXT NOT NULL,
    monto DOUBLE PRECISION NOT NULL
  )`,
  `INSERT INTO negocio (id, nombre, ruc, whatsapp, yape)
   VALUES (1, '', '', '', '')
   ON CONFLICT (id) DO NOTHING`,
  `CREATE TABLE IF NOT EXISTS cuentas (
    id TEXT PRIMARY KEY,
    correo TEXT NOT NULL UNIQUE,
    clave TEXT NOT NULL,
    nombre TEXT NOT NULL DEFAULT '',
    ruc TEXT NOT NULL DEFAULT '',
    whatsapp TEXT NOT NULL DEFAULT '',
    yape TEXT NOT NULL DEFAULT '',
    "createdAt" TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sesiones (
    token TEXT PRIMARY KEY,
    "cuentaId" TEXT NOT NULL,
    "createdAt" TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS transferencias (
    id TEXT PRIMARY KEY,
    "createdAt" TEXT NOT NULL,
    origen TEXT NOT NULL,
    destino TEXT NOT NULL,
    sku TEXT NOT NULL DEFAULT '',
    codigo TEXT NOT NULL DEFAULT '',
    cantidad DOUBLE PRECISION NOT NULL DEFAULT 1,
    nota TEXT NOT NULL DEFAULT '',
    estado TEXT NOT NULL DEFAULT 'COMPLETADA'
  )`,
  `CREATE TABLE IF NOT EXISTS descuentos (
    id TEXT PRIMARY KEY,
    "createdAt" TEXT NOT NULL,
    nombre TEXT NOT NULL,
    tipo TEXT NOT NULL DEFAULT 'PCT',
    valor DOUBLE PRECISION NOT NULL DEFAULT 0,
    activo INTEGER NOT NULL DEFAULT 1,
    nota TEXT NOT NULL DEFAULT ''
  )`,
  `CREATE TABLE IF NOT EXISTS tarjetas_regalo (
    id TEXT PRIMARY KEY,
    "createdAt" TEXT NOT NULL,
    codigo TEXT NOT NULL,
    saldo DOUBLE PRECISION NOT NULL DEFAULT 0,
    estado TEXT NOT NULL DEFAULT 'ACTIVA',
    nota TEXT NOT NULL DEFAULT ''
  )`,
  `CREATE TABLE IF NOT EXISTS etiquetas (
    id TEXT PRIMARY KEY,
    "createdAt" TEXT NOT NULL,
    nombre TEXT NOT NULL,
    usos INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS movimientos_inventario (
    id TEXT PRIMARY KEY,
    "createdAt" TEXT NOT NULL,
    tipo TEXT NOT NULL,
    sku TEXT NOT NULL DEFAULT '',
    codigo TEXT NOT NULL DEFAULT '',
    cantidad DOUBLE PRECISION NOT NULL DEFAULT 0,
    origen TEXT NOT NULL DEFAULT '',
    destino TEXT NOT NULL DEFAULT '',
    "refId" TEXT NOT NULL DEFAULT '',
    nota TEXT NOT NULL DEFAULT ''
  )`,
  `CREATE TABLE IF NOT EXISTS auditoria (
    id TEXT PRIMARY KEY,
    "createdAt" TEXT NOT NULL,
    usuario TEXT NOT NULL DEFAULT '',
    accion TEXT NOT NULL,
    entidad TEXT NOT NULL,
    "entidadId" TEXT NOT NULL DEFAULT '',
    detalle TEXT NOT NULL DEFAULT ''
  )`,
  `CREATE TABLE IF NOT EXISTS pasarelas (
    id TEXT PRIMARY KEY,
    "cuentaId" TEXT NOT NULL DEFAULT '',
    proveedor TEXT NOT NULL,
    modo TEXT NOT NULL DEFAULT 'manual',
    activo INTEGER NOT NULL DEFAULT 0,
    "shopId" TEXT NOT NULL DEFAULT '',
    "publicKey" TEXT NOT NULL DEFAULT '',
    "secretCipher" TEXT NOT NULL DEFAULT '',
    "comisionPct" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "cuentaBanco" TEXT NOT NULL DEFAULT '',
    "webhookToken" TEXT NOT NULL DEFAULT '',
    "llaveRsa" TEXT NOT NULL DEFAULT ''
  )`,
  `CREATE TABLE IF NOT EXISTS pagos (
    id TEXT PRIMARY KEY,
    "cuentaId" TEXT NOT NULL DEFAULT '',
    "ventaId" TEXT NOT NULL DEFAULT '',
    proveedor TEXT NOT NULL,
    "referenciaExterna" TEXT NOT NULL,
    estado TEXT NOT NULL DEFAULT 'pending',
    "montoBruto" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "comisionPct" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "comisionMonto" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "montoNeto" DOUBLE PRECISION NOT NULL DEFAULT 0,
    modo TEXT NOT NULL DEFAULT 'manual',
    "createdAt" TEXT NOT NULL,
    "updatedAt" TEXT NOT NULL DEFAULT '',
    "urlPago" TEXT NOT NULL DEFAULT '',
    "cobroToken" TEXT NOT NULL DEFAULT '',
    "checkoutJson" TEXT NOT NULL DEFAULT ''
  )`,
  `CREATE TABLE IF NOT EXISTS claves_supervisor (
    "cuentaId" TEXT PRIMARY KEY,
    hash TEXT NOT NULL,
    "updatedAt" TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS devoluciones (
    id TEXT PRIMARY KEY,
    "createdAt" TEXT NOT NULL,
    "ventaId" TEXT NOT NULL,
    canal TEXT NOT NULL,
    monto DOUBLE PRECISION NOT NULL DEFAULT 0,
    nota TEXT NOT NULL DEFAULT ''
  )`,
  `CREATE TABLE IF NOT EXISTS devolucion_items (
    id TEXT PRIMARY KEY,
    "devolucionId" TEXT NOT NULL,
    "productoId" TEXT,
    nombre TEXT NOT NULL DEFAULT '',
    sku TEXT NOT NULL DEFAULT '',
    quantity DOUBLE PRECISION NOT NULL DEFAULT 0,
    precio DOUBLE PRECISION NOT NULL DEFAULT 0,
    costo DOUBLE PRECISION NOT NULL DEFAULT 0,
    destino TEXT NOT NULL DEFAULT 'stock'
  )`,
  `CREATE TABLE IF NOT EXISTS pagos_eventos (
    id TEXT PRIMARY KEY,
    "cuentaId" TEXT NOT NULL DEFAULT '',
    proveedor TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "pagoId" TEXT NOT NULL DEFAULT '',
    estado TEXT NOT NULL DEFAULT '',
    "createdAt" TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS journal_entries (
    id TEXT PRIMARY KEY,
    fecha TEXT NOT NULL,
    descripcion TEXT NOT NULL DEFAULT '',
    referencia TEXT NOT NULL,
    usuario TEXT NOT NULL DEFAULT '',
    "createdAt" TEXT NOT NULL,
    ambito TEXT NOT NULL DEFAULT 'NEGOCIO',
    "cuentaId" TEXT,
    "idempotencyKey" TEXT NOT NULL DEFAULT '',
    "transferGroupId" TEXT NOT NULL DEFAULT '',
    "rawTranscript" TEXT NOT NULL DEFAULT ''
  )`,
  `CREATE TABLE IF NOT EXISTS journal_lines (
    id TEXT PRIMARY KEY,
    entry_id TEXT NOT NULL,
    cuenta TEXT NOT NULL,
    debe DOUBLE PRECISION NOT NULL DEFAULT 0,
    haber DOUBLE PRECISION NOT NULL DEFAULT 0,
    "cuentaId" TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS ledger_meta (
    "cuentaId" TEXT PRIMARY KEY,
    version INTEGER NOT NULL DEFAULT 1
  )`,
];

const TENANT_TABLES = [
  'ventas',
  'gastos',
  'ingresos',
  'productos',
  'cuentas_por_cobrar',
  'cuentas_por_pagar',
  'arqueos',
  'venta_items',
  'unidades',
  'garantias',
  'pedidos',
  'conciliacion_ids',
  'conciliacion_matches',
  'transferencias',
  'descuentos',
  'tarjetas_regalo',
  'etiquetas',
  'movimientos_inventario',
  'auditoria',
  'pasarelas',
  'pagos',
  'pagos_eventos',
  'claves_supervisor',
  'devoluciones',
  'devolucion_items',
  'journal_entries',
  'journal_lines',
] as const;

let pool: Pool | null = null;
let schemaReady: Promise<void> | null = null;

const VARS_DB = ['DATABASE_URL', 'POSTGRES_URL', 'NEON_DATABASE_URL'] as const;

export function leerUrlBaseDatos() {
  for (const nombre of VARS_DB) {
    const valor = String(process.env[nombre] || '').trim();
    if (valor) return { url: valor, fuente: nombre };
  }
  return { url: '', fuente: '' };
}

export function mensajeFaltaBaseDatos(ruta = 'lib/db.ts') {
  return (
    'Falta DATABASE_URL. El proyecto lee DATABASE_URL y, si no está, POSTGRES_URL o NEON_DATABASE_URL. ' +
    'En local va en .env.local; en Vercel hay que cargarla en Production y Preview. ' +
    `No hay conexión a Neon. Falló ${ruta}.`
  );
}

export function mensajeErrorApi(error: unknown, ruta: string) {
  const crudo = error instanceof Error ? error.message : String(error || '');
  const texto = crudo.replace(/^Error:\s*/i, '').trim() || 'Error interno';
  if (/Falta DATABASE_URL|POSTGRES_URL|NEON_DATABASE_URL/i.test(texto)) {
    return texto.includes(ruta) ? texto : `${texto} Ruta: ${ruta}.`;
  }
  return texto;
}

function getPool() {
  const { url: connectionString } = leerUrlBaseDatos();
  if (!connectionString) {
    throw new Error(mensajeFaltaBaseDatos('lib/db.ts'));
  }
  if (!pool) {
    pool = new Pool({ connectionString, max: 5 });
  }
  return pool;
}

function toPg(sql: string) {
  let n = 0;
  return sql.replace(/\?/g, () => `$${++n}`);
}

async function query(client: Pool | PoolClient, sql: string, params: unknown[] = []) {
  return client.query(toPg(sql), params as never[]);
}

export async function ensureSchema() {
  if (!schemaReady) {
    schemaReady = (async () => {
      const client = await getPool().connect();
      try {
        for (const statement of SCHEMA) {
          await client.query(statement);
        }
        for (const table of TENANT_TABLES) {
          await client.query(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS "cuentaId" TEXT`);
        }
        await client.query(`ALTER TABLE ventas ADD COLUMN IF NOT EXISTS cliente TEXT`);
        await client.query(`ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS contacto TEXT`);
        await client.query(`ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS descuento DOUBLE PRECISION DEFAULT 0`);
        await client.query(`ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS envio DOUBLE PRECISION DEFAULT 0`);
        await client.query(`ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS impuesto DOUBLE PRECISION DEFAULT 0`);
        await client.query(`ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS notas TEXT`);
        await client.query(`ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS etiquetas TEXT`);
        await client.query(`ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS mercado TEXT`);
        await client.query(
          `CREATE UNIQUE INDEX IF NOT EXISTS etiquetas_cuenta_nombre ON etiquetas ("cuentaId", lower(nombre))`
        );
        await client.query(
          `ALTER TABLE unidades ADD COLUMN IF NOT EXISTS ubicacion TEXT NOT NULL DEFAULT 'Tienda'`
        );
        await client.query(
          `ALTER TABLE productos ADD COLUMN IF NOT EXISTS "stockAlmacen" DOUBLE PRECISION NOT NULL DEFAULT 0`
        );
        await client.query(
          `ALTER TABLE productos ADD COLUMN IF NOT EXISTS barcode TEXT NOT NULL DEFAULT ''`
        );
        await client.query(
          `ALTER TABLE productos ADD COLUMN IF NOT EXISTS "stockMinimo" DOUBLE PRECISION NOT NULL DEFAULT 0`
        );
        await client.query(
          `ALTER TABLE ventas ADD COLUMN IF NOT EXISTS ubicacion TEXT NOT NULL DEFAULT 'Tienda'`
        );
        await client.query(`ALTER TABLE ventas ADD COLUMN IF NOT EXISTS partes TEXT NOT NULL DEFAULT ''`);
        await client.query(`ALTER TABLE arqueos ADD COLUMN IF NOT EXISTS motivo TEXT NOT NULL DEFAULT ''`);
        await client.query(
          `ALTER TABLE journal_entries ADD COLUMN IF NOT EXISTS "idempotencyKey" TEXT NOT NULL DEFAULT ''`
        );
        await client.query(
          `ALTER TABLE journal_entries ADD COLUMN IF NOT EXISTS "transferGroupId" TEXT NOT NULL DEFAULT ''`
        );
        await client.query(
          `ALTER TABLE journal_entries ADD COLUMN IF NOT EXISTS "rawTranscript" TEXT NOT NULL DEFAULT ''`
        );
        await client.query(
          `CREATE UNIQUE INDEX IF NOT EXISTS journal_entries_cuenta_ref ON journal_entries ("cuentaId", referencia)`
        );
        await client.query(
          `CREATE UNIQUE INDEX IF NOT EXISTS journal_entries_idempotency
           ON journal_entries ("cuentaId", "idempotencyKey") WHERE "idempotencyKey" <> ''`
        );
        await client.query(
          `CREATE INDEX IF NOT EXISTS journal_entries_transfer_group
           ON journal_entries ("cuentaId", "transferGroupId")`
        );
        await client.query(
          `CREATE INDEX IF NOT EXISTS journal_lines_entry ON journal_lines (entry_id)`
        );
        await client.query(
          `CREATE INDEX IF NOT EXISTS journal_lines_cuenta ON journal_lines ("cuentaId", cuenta)`
        );
        await client.query(
          `CREATE INDEX IF NOT EXISTS journal_entries_cuenta_fecha ON journal_entries ("cuentaId", fecha)`
        );
        await client.query(
          `CREATE INDEX IF NOT EXISTS mov_inv_cuenta_created ON movimientos_inventario ("cuentaId", "createdAt")`
        );
        await client.query(
          `CREATE INDEX IF NOT EXISTS auditoria_cuenta_created ON auditoria ("cuentaId", "createdAt")`
        );
        await client.query(
          `ALTER TABLE pasarelas ADD COLUMN IF NOT EXISTS "webhookToken" TEXT NOT NULL DEFAULT ''`
        );
        await client.query(
          `ALTER TABLE pasarelas ADD COLUMN IF NOT EXISTS "llaveRsa" TEXT NOT NULL DEFAULT ''`
        );
        await client.query(`ALTER TABLE pagos ADD COLUMN IF NOT EXISTS "urlPago" TEXT NOT NULL DEFAULT ''`);
        await client.query(`ALTER TABLE pagos ADD COLUMN IF NOT EXISTS "cobroToken" TEXT NOT NULL DEFAULT ''`);
        await client.query(`ALTER TABLE pagos ADD COLUMN IF NOT EXISTS "checkoutJson" TEXT NOT NULL DEFAULT ''`);
        await client.query(
          `CREATE UNIQUE INDEX IF NOT EXISTS pagos_cobro_token ON pagos ("cobroToken") WHERE "cobroToken" <> ''`
        );
        await client.query(
          `CREATE UNIQUE INDEX IF NOT EXISTS pasarelas_webhook_token ON pasarelas ("webhookToken") WHERE "webhookToken" <> ''`
        );
        await client.query(
          `CREATE UNIQUE INDEX IF NOT EXISTS pagos_cuenta_ref ON pagos ("cuentaId", proveedor, "referenciaExterna")`
        );
        await client.query(
          `CREATE INDEX IF NOT EXISTS pagos_cuenta_created ON pagos ("cuentaId", "createdAt")`
        );
        await client.query(
          `INSERT INTO cuentas (id, correo, clave, nombre, ruc, whatsapp, yape, "createdAt")
           SELECT 'cuenta-inicial', 'tienda', $1,
                  COALESCE(n.nombre, ''),
                  COALESCE(n.ruc, ''),
                  COALESCE(n.whatsapp, ''),
                  COALESCE(n.yape, ''),
                  $2
           FROM (SELECT 1) AS seed
           LEFT JOIN negocio n ON n.id = 1
           ON CONFLICT (id) DO NOTHING`,
          [hashClave('retailos'), new Date().toISOString()]
        );
        for (const table of TENANT_TABLES) {
          await client.query(
            `UPDATE ${table} SET "cuentaId" = 'cuenta-inicial' WHERE "cuentaId" IS NULL`
          );
        }
      } finally {
        client.release();
      }
    })().catch((error) => {
      schemaReady = null;
      throw error;
    });
  }
  await schemaReady;
}

export async function all<T extends Record<string, unknown> = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  await ensureSchema();
  const result = await query(getPool(), sql, params);
  return result.rows as T[];
}

export async function get<T extends Record<string, unknown> = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T | undefined> {
  const rows = await all<T>(sql, params);
  return rows[0];
}

export async function run(sql: string, params: unknown[] = []): Promise<void> {
  await ensureSchema();
  await query(getPool(), sql, params);
}

export type DbTx = {
  all: <T extends Record<string, unknown> = Record<string, unknown>>(
    sql: string,
    params?: unknown[]
  ) => Promise<T[]>;
  get: <T extends Record<string, unknown> = Record<string, unknown>>(
    sql: string,
    params?: unknown[]
  ) => Promise<T | undefined>;
  run: (sql: string, params?: unknown[]) => Promise<void>;
};

export async function transaction<T>(fn: (tx: DbTx) => Promise<T>): Promise<T> {
  await ensureSchema();
  const client = await getPool().connect();
  const tx: DbTx = {
    all: async <T extends Record<string, unknown> = Record<string, unknown>>(sql: string, params: unknown[] = []) => {
      const result = await query(client, sql, params);
      return result.rows as T[];
    },
    get: async <T extends Record<string, unknown> = Record<string, unknown>>(sql: string, params: unknown[] = []) => {
      const result = await query(client, sql, params);
      return result.rows[0] as T | undefined;
    },
    run: async (sql, params = []) => {
      await query(client, sql, params);
    },
  };

  try {
    await client.query('BEGIN');
    const value = await fn(tx);
    await client.query('COMMIT');
    return value;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

function quoteIdent(name: string) {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) {
    throw new Error('Columna inválida');
  }
  return `"${name}"`;
}

export async function dumpDatabase(cuentaId: string) {
  await ensureSchema();
  const data: Record<string, Record<string, unknown>[]> = {};
  for (const table of TENANT_TABLES) {
    data[table] = await all(`SELECT * FROM ${table} WHERE "cuentaId" = ?`, [cuentaId]);
  }
  const perfil = await get<Record<string, unknown>>(
    'SELECT nombre, ruc, whatsapp, yape FROM cuentas WHERE id = ?',
    [cuentaId]
  );
  data.negocio = perfil ? [perfil] : [];
  return data;
}

export async function restoreDatabase(input: unknown, cuentaId: string) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('El backup tiene que ser un objeto JSON');
  }
  const data = input as Record<string, unknown>;
  await transaction(async (tx) => {
    for (const table of [...TENANT_TABLES].reverse()) {
      await tx.run(`DELETE FROM ${table} WHERE "cuentaId" = ?`, [cuentaId]);
    }
    for (const table of TENANT_TABLES) {
      const rows = data[table];
      if (!Array.isArray(rows)) continue;
      for (const row of rows) {
        if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
        const record: Record<string, unknown> = { ...(row as Record<string, unknown>), cuentaId };
        const keys = Object.keys(record);
        if (keys.length === 0) continue;
        const cols = keys.map(quoteIdent).join(', ');
        const placeholders = keys.map(() => '?').join(', ');
        await tx.run(
          `INSERT INTO ${table} (${cols}) VALUES (${placeholders})`,
          keys.map((key) => record[key] ?? null)
        );
      }
    }
    const perfil = Array.isArray(data.negocio) ? data.negocio[0] : null;
    if (perfil && typeof perfil === 'object' && !Array.isArray(perfil)) {
      const row = perfil as Record<string, unknown>;
      await tx.run(
        `UPDATE cuentas SET nombre = ?, ruc = ?, whatsapp = ?, yape = ? WHERE id = ?`,
        [
          String(row.nombre || ''),
          String(row.ruc || ''),
          String(row.whatsapp || ''),
          String(row.yape || ''),
          cuentaId,
        ]
      );
    }
  });
}
