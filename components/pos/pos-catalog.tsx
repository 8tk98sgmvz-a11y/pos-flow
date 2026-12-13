import type { KeyboardEvent, RefObject } from 'react';
import { PosProductCard } from './pos-product-card';
import { PosProductGrid } from './pos-product-grid';
import { PosSearch } from './pos-search';

type CatalogProduct = {
  id: string;
  nombre: string;
  precio: number;
  costo: number;
  stock: number;
  sku: string;
};

export function PosCatalog<T extends CatalogProduct>({
  lugar = 'Tienda',
  searchRef,
  searchTerm,
  onSearchChange,
  onSearchKeyDown,
  productos,
  onAdd,
  onRestock,
}: {
  lugar?: string;
  searchRef: RefObject<HTMLInputElement | null>;
  searchTerm: string;
  onSearchChange: (v: string) => void;
  onSearchKeyDown: (e: KeyboardEvent<HTMLInputElement>) => void;
  productos: readonly T[];
  onAdd: (prod: T) => void;
  onRestock: (prod: T) => void;
}) {
  return (
    <div className="min-w-0 lg:col-span-2">
      <PosSearch ref={searchRef} value={searchTerm} onChange={onSearchChange} onKeyDown={onSearchKeyDown} />
      <p className="mb-2 mt-2 text-[12px] font-medium text-[#616161]">Vendiendo en {lugar}</p>
      {productos.length === 0 ? (
        <p className="py-8 text-center text-[13px] text-muted">Sin productos. Usa + Producto.</p>
      ) : (
        <PosProductGrid>
          {productos.map((prod) => (
            <PosProductCard
              key={prod.id}
              nombre={prod.nombre}
              precio={prod.precio}
              lugar={lugar}
              stock={prod.stock}
              onAdd={() => onAdd(prod)}
              onRestock={() => onRestock(prod)}
            />
          ))}
        </PosProductGrid>
      )}
    </div>
  );
}
