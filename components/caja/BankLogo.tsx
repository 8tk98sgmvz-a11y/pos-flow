const LOGOS = {
  EFECTIVO: '/banks/efectivo.svg',
  BCP: '/banks/bcp.svg',
  BBVA: '/banks/bbva.svg',
  INTERBANK: '/banks/interbank.svg',
  YAPE: '/banks/yape.svg',
  PLIN: '/banks/plin.svg',
} as const;

export type BancoLogoId = keyof typeof LOGOS;

export function BankLogo({ banco, alt }: { banco: BancoLogoId; alt?: string }) {
  return (
    <img
      src={LOGOS[banco]}
      alt={alt || banco}
      className="h-6 w-6 shrink-0 object-contain select-none"
      draggable={false}
    />
  );
}
