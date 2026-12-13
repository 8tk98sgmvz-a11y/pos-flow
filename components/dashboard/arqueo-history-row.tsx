export function ArqueoHistoryRow({
  fecha,
  declarado,
  sistema,
  diferencia,
  ok,
}: {
  fecha: string;
  declarado: string;
  sistema: string;
  diferencia: string;
  ok: boolean;
}) {
  return (
    <div className="grid grid-cols-2 gap-1 border-t border-[#E4E7EC] py-2.5 text-[13px] sm:grid-cols-4">
      <span className="text-[#616161]">{fecha}</span>
      <span className="tabular-nums text-[#1A1A1A]">Contado {declarado}</span>
      <span className="tabular-nums text-[#1A1A1A]">Sistema {sistema}</span>
      <span className={`tabular-nums font-semibold ${ok ? 'text-[#008060]' : 'text-[#D92D20]'}`}>{diferencia}</span>
    </div>
  );
}
