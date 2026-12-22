const METODOS = ['Efectivo', 'Yape', 'Plin', 'Tarjeta', 'Transferencia'] as const;

export function PosPaymentMethods({
  metodoPago,
  onMetodoPago,
  onFiado,
}: {
  metodoPago: string;
  onMetodoPago: (m: string) => void;
  onFiado: () => void;
}) {
  return (
    <div className="mt-3 space-y-2">
      <div className="grid grid-cols-2 gap-2">
        {METODOS.map((id) => {
          const activo = metodoPago === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onMetodoPago(id)}
              className={`h-9 rounded-[10px] border text-[13px] font-medium ${
                activo
                  ? 'border-[#1A1A1A] bg-[#1A1A1A] text-white'
                  : 'border-[#E3E3E3] bg-white text-[#1A1A1A] hover:bg-[#F1F2F4]'
              }`}
            >
              {id}
            </button>
          );
        })}
      </div>
      <button
        type="button"
        onClick={onFiado}
        className="h-11 w-full rounded-xl border border-[#C4A35A] bg-[#FFF8E8] text-[13px] font-semibold text-[#7A5B00]"
      >
        Fiado · no entra a caja
      </button>
    </div>
  );
}
