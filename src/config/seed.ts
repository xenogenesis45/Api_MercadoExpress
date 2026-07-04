/**
 * Seed — Datos iniciales de referencia para MercadoExpress
 * Ejecutar: npm run seed
 * NOTA: Los datos ya están incluidos en database.sql.
 * Este script es una alternativa programática para re-sembrar datos.
 */
import pool from './database';
import dotenv from 'dotenv';

dotenv.config();

const productosIniciales = [
  { nombre: 'Agua Mineral 500ml',  sku: 'BEB001', categoria: 'Bebidas',  precio: 1500, stock_actual: 150, stock_minimo: 50, proveedor: 'Distribuidora Andina' },
  { nombre: 'Jugo de Naranja 1L',  sku: 'BEB002', categoria: 'Bebidas',  precio: 3200, stock_actual: 30,  stock_minimo: 40, proveedor: 'Lácteos del Valle' },
  { nombre: 'Leche Entera 1L',     sku: 'LAC001', categoria: 'Lácteos',  precio: 2100, stock_actual: 200, stock_minimo: 60, proveedor: 'Lácteos del Valle' },
  { nombre: 'Yogur Natural 500g',  sku: 'LAC002', categoria: 'Lácteos',  precio: 2800, stock_actual: 15,  stock_minimo: 25, proveedor: 'Lácteos del Valle' },
  { nombre: 'Papas Fritas 200g',   sku: 'SNA001', categoria: 'Snacks',   precio: 2500, stock_actual: 80,  stock_minimo: 30, proveedor: 'SnacksCorp' },
  { nombre: 'Detergente 1L',       sku: 'LIM001', categoria: 'Limpieza', precio: 4500, stock_actual: 45,  stock_minimo: 20, proveedor: 'Químicos del Sur' },
];

const sembrarDatos = async (): Promise<void> => {
  try {
    console.log('🌱 Sembrando datos iniciales...');

    for (const producto of productosIniciales) {
      await pool.query(
        `INSERT IGNORE INTO productos (nombre, sku, categoria, precio, stock_actual, stock_minimo, proveedor)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [producto.nombre, producto.sku, producto.categoria, producto.precio,
         producto.stock_actual, producto.stock_minimo, producto.proveedor]
      );
    }

    console.log('✅ Productos sembrados correctamente.');

    // Crear alertas para productos con stock bajo al momento de sembrar
    await pool.query(`
      INSERT IGNORE INTO alertas (producto_id, tipo, estado, stock_al_momento)
      SELECT id, 'STOCK_BAJO', 'ACTIVA', stock_actual
      FROM productos
      WHERE stock_actual <= stock_minimo
        AND id NOT IN (SELECT producto_id FROM alertas WHERE estado = 'ACTIVA')
    `);

    console.log('✅ Alertas iniciales generadas.');
    console.log('🎉 Seed completado con éxito.');
  } catch (error) {
    console.error('❌ Error al sembrar datos:', error);
  } finally {
    process.exit(0);
  }
};

sembrarDatos();
