import { isolateAsync } from '@/lib/isolate';
import type { TicketSnap } from './tipos';

export async function imprimirTicket(snap: TicketSnap) {
  const negocio = await isolateAsync(
    { nombre: 'Ticket', ruc: '', whatsapp: '', yape: '' },
    async () => {
      const { leerNegocio } = await import('@/lib/negocio');
      return leerNegocio();
    }
  );
  const w = window.open('', 'ticket', 'width=360,height=640');
  if (!w) return;
  const rows = snap.items
    .map(
      (i) =>
        `<tr><td>${i.nombre} x${i.quantity}</td><td style="text-align:right">S/ ${(i.precio * i.quantity).toFixed(2)}</td></tr>`
    )
    .join('');
  w.document.write(`<!doctype html><html><head><title>Ticket</title>
      <style>body{font-family:ui-monospace,monospace;padding:16px} h1{font-size:16px} table{width:100%}</style>
      </head><body>
      <h1>${negocio.nombre || 'Ticket'}</h1>
      <p>${new Date().toLocaleString('es-PE')}</p>
      <table>${rows}</table>
      <p><b>Total S/ ${snap.total.toFixed(2)}</b></p>
      <p>${snap.canal}${snap.recibido ? ` · Recibido S/ ${snap.recibido.toFixed(2)} · Vuelto S/ ${snap.vuelto.toFixed(2)}` : ''}</p>
      </body></html>`);
  w.document.close();
  w.focus();
  w.print();
}
