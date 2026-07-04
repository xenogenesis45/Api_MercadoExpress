-- =============================================================
-- MERCADOEXPRESS — Sistema de Gestión de Inventario
-- Base de datos: mercadoexpress
-- =============================================================

CREATE DATABASE IF NOT EXISTS mercadoexpress
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE mercadoexpress;

-- =============================================================
-- TABLA: productos
-- Almacena todos los productos del inventario (RF-01)
-- =============================================================
CREATE TABLE IF NOT EXISTS productos (
  id            INT           NOT NULL AUTO_INCREMENT,
  nombre        VARCHAR(100)  NOT NULL,
  sku           VARCHAR(20)   NOT NULL UNIQUE,
  categoria     VARCHAR(50)   NOT NULL,
  precio        DECIMAL(10,2) NOT NULL,
  stock_actual  INT           NOT NULL DEFAULT 0,
  stock_minimo  INT           NOT NULL,
  proveedor     VARCHAR(100)  NOT NULL,
  creado_en     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT chk_precio        CHECK (precio > 0),
  CONSTRAINT chk_stock_actual  CHECK (stock_actual >= 0),
  CONSTRAINT chk_stock_minimo  CHECK (stock_minimo > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================
-- TABLA: movimientos_inventario
-- Historial de ajustes de stock — INMUTABLE (RF-02)
-- No se permite UPDATE ni DELETE sobre esta tabla
-- =============================================================
CREATE TABLE IF NOT EXISTS movimientos_inventario (
  id          INT           NOT NULL AUTO_INCREMENT,
  producto_id INT           NOT NULL,
  tipo        ENUM('entrada','salida') NOT NULL,
  cantidad    INT           NOT NULL,
  motivo      VARCHAR(255)  NOT NULL,
  stock_antes INT           NOT NULL,
  stock_despues INT         NOT NULL,
  creado_en   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_movimiento_producto
    FOREIGN KEY (producto_id) REFERENCES productos(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_cantidad CHECK (cantidad > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================
-- TABLA: alertas
-- Alertas de stock bajo — máximo 1 ACTIVA por producto (RF-03)
-- =============================================================
CREATE TABLE IF NOT EXISTS alertas (
  id          INT         NOT NULL AUTO_INCREMENT,
  producto_id INT         NOT NULL,
  tipo        ENUM('STOCK_BAJO') NOT NULL DEFAULT 'STOCK_BAJO',
  estado      ENUM('ACTIVA','RESUELTA') NOT NULL DEFAULT 'ACTIVA',
  stock_al_momento INT   NOT NULL,
  creado_en   DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resuelta_en DATETIME    NULL DEFAULT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_alerta_producto
    FOREIGN KEY (producto_id) REFERENCES productos(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Índice único parcial: solo 1 alerta ACTIVA por producto
-- Se simula con índice único sobre (producto_id, estado) filtrando en lógica de negocio
CREATE INDEX idx_alerta_producto_estado ON alertas(producto_id, estado);

-- =============================================================
-- TABLA: ordenes_compra
-- Órdenes de compra a proveedores (RF-04 / RF-05)
-- =============================================================
CREATE TABLE IF NOT EXISTS ordenes_compra (
  id              INT           NOT NULL AUTO_INCREMENT,
  producto_id     INT           NOT NULL,
  alerta_id       INT           NULL DEFAULT NULL,
  proveedor       VARCHAR(100)  NOT NULL,
  cantidad        INT           NOT NULL,
  estado          ENUM('PENDIENTE','APROBADA','RECHAZADA','RECIBIDA') NOT NULL DEFAULT 'PENDIENTE',
  motivo_rechazo  VARCHAR(500)  NULL DEFAULT NULL,
  creado_en       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_orden_producto
    FOREIGN KEY (producto_id) REFERENCES productos(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_orden_alerta
    FOREIGN KEY (alerta_id) REFERENCES alertas(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT chk_cantidad_orden CHECK (cantidad > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================
-- DATOS INICIALES — Productos de referencia para pruebas
-- =============================================================
INSERT INTO productos (nombre, sku, categoria, precio, stock_actual, stock_minimo, proveedor) VALUES
  ('Agua Mineral 500ml',  'BEB001', 'Bebidas',  1500.00, 150, 50, 'Distribuidora Andina'),
  ('Jugo de Naranja 1L',  'BEB002', 'Bebidas',  3200.00,  30, 40, 'Lácteos del Valle'),
  ('Leche Entera 1L',     'LAC001', 'Lácteos',  2100.00, 200, 60, 'Lácteos del Valle'),
  ('Yogur Natural 500g',  'LAC002', 'Lácteos',  2800.00,  15, 25, 'Lácteos del Valle'),
  ('Papas Fritas 200g',   'SNA001', 'Snacks',   2500.00,  80, 30, 'SnacksCorp'),
  ('Detergente 1L',       'LIM001', 'Limpieza', 4500.00,  45, 20, 'Químicos del Sur');

-- Alertas iniciales para productos que ya están en stock bajo al momento de cargar datos
-- BEB002 (Jugo de Naranja) stock=30, minimo=40 → STOCK_BAJO
-- LAC002 (Yogur Natural)   stock=15, minimo=25 → STOCK_BAJO
INSERT INTO alertas (producto_id, tipo, estado, stock_al_momento) VALUES
  (2, 'STOCK_BAJO', 'ACTIVA', 30),
  (4, 'STOCK_BAJO', 'ACTIVA', 15);
