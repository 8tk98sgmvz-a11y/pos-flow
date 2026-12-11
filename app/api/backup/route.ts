import { NextResponse } from 'next/server';
import { exigirCuentaId } from '@/lib/cuenta';
import { dumpDatabase } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const cuentaId = await exigirCuentaId();
    if (cuentaId instanceof NextResponse) return cuentaId;
    const data = await dumpDatabase(cuentaId);
    return new NextResponse(JSON.stringify(data), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': 'attachment; filename="retailos-backup.json"',
      },
    });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
