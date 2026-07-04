// ==========================================
// Tipos del dominio — MercadoExpress
// ==========================================

export type CategoriaProducto =
  | 'Bebidas'
  | 'Lácteos'
  | 'Snacks'
  | 'Limpieza'
  | 'Frutas'
  | 'Granos';

export type TipoMovimiento = 'entrada' | 'salida';

export type EstadoAlerta = 'ACTIVA' | 'RESUELTA';

export type EstadoOrden = 'PENDIENTE' | 'APROBADA' | 'RECHAZADA' | 'RECIBIDA';

// ==========================================
// Interfaces de entidades
// ==========================================

export interface Producto {
  id: number;
  nombre: string;
  sku: string;
  categoria: string;
  precio: number;
  stock_actual: number;
  stock_minimo: number;
  proveedor: string;
  creado_en: Date;
  actualizado_en: Date;
}

export interface MovimientoInventario {
  id: number;
  producto_id: number;
  tipo: TipoMovimiento;
  cantidad: number;
  motivo: string;
  stock_antes: number;
  stock_despues: number;
  creado_en: Date;
}

export interface Alerta {
  id: number;
  producto_id: number;
  tipo: 'STOCK_BAJO';
  estado: EstadoAlerta;
  stock_al_momento: number;
  creado_en: Date;
  resuelta_en: Date | null;
}

export interface OrdenCompra {
  id: number;
  producto_id: number;
  alerta_id: number | null;
  proveedor: string;
  cantidad: number;
  estado: EstadoOrden;
  motivo_rechazo: string | null;
  creado_en: Date;
  actualizado_en: Date;
}

// ==========================================
// DTOs — Data Transfer Objects
// ==========================================

export interface CrearProductoDTO {
  nombre: string;
  sku: string;
  categoria: string;
  precio: number;
  stock_actual?: number;
  stock_minimo: number;
  proveedor: string;
}

export interface AjustarInventarioDTO {
  tipo: TipoMovimiento;
  cantidad: number;
  motivo: string;
}

export interface CrearOrdenDTO {
  producto_id: number;
  alerta_id?: number;
  cantidad: number;
}

export interface RechazarOrdenDTO {
  motivo_rechazo: string;
}

export interface FiltrosInventarioDTO {
  categoria?: string;
  proveedor?: string;
  con_alerta_activa?: boolean;
  stock_min?: number;
  stock_max?: number;
}
