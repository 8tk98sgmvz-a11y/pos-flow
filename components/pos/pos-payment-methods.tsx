import { Button } from '@/components/ui';

const METODOS = ['Efectivo', 'Yape', 'Plin', 'Tarjeta'] as const;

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
      <Button variant="secondary" className="h-9 w-full text-[12px]" onClick={onFiado}>
        Fiado
      </Button>
    </div>
  );
}
