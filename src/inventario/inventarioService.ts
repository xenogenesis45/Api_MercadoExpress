import pool from '../config/database';
import { AppError } from '../middlewares/errorHandler';
import { MovimientoInventario, AjustarInventarioDTO } from '../types';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { productoService } from '../producto/productoService';
import { alertaService } from '../alerta/alertaService';

// Ajustar stock de un producto (RF-02)
const ajustarInventario = async (productoId: number, datos: AjustarInventarioDTO):
  Promise<{ movimiento: MovimientoInventario; stockNuevo: number }> => {

  const { tipo, cantidad, motivo } = datos;

  if (cantidad <= 0) {
    throw new AppError('La cantidad debe ser mayor a 0', 400);
  }

  const producto = await productoService.obtenerProductoPorId(productoId);
  const stockAntes = producto.stock_actual;

  let stockDespues: number;

  if (tipo === 'entrada') {
    stockDespues = stockAntes + cantidad;
  } else {
    // Regla de negocio 1: no se puede dejar stock negativo
    if (stockAntes - cantidad < 0) {
      const faltante = cantidad - stockAntes;
      throw new AppError(`Stock insuficiente. Stock actual: ${stockAntes}. Faltan ${faltante} unidades para realizar esta salida.`, 400);
    }
    stockDespues = stockAntes - cantidad;
  }

  // Actualizar stock del producto
  await pool.query('UPDATE productos SET stock_actual = ? WHERE id = ?', [stockDespues, productoId]);

  // Registrar movimiento inmutable (RF-02)
  const [resultado] = await pool.query<ResultSetHeader>(
    `INSERT INTO movimientos_inventario (producto_id, tipo, cantidad, motivo, stock_antes, stock_despues)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [productoId, tipo, cantidad, motivo, stockAntes, stockDespues]
  );

  // Lógica de alertas automáticas (RF-03)
  if (stockDespues <= producto.stock_minimo) {
    // Stock bajo o igual al mínimo → crear alerta si no existe
    await alertaService.crearAlertaStockBajo(productoId, stockDespues);
  } else {
    // Stock por encima del mínimo → resolver alerta activa si existe
    await alertaService.resolverAlertaDeProducto(productoId);
  }

  const [filas] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM movimientos_inventario WHERE id = ?',
    [resultado.insertId]
  );

  return {
    movimiento: filas[0] as MovimientoInventario,
    stockNuevo: stockDespues,
  };
};

// Listar historial de movimientos de un producto (RF-02)
const listarMovimientos = async (productoId: number): Promise<MovimientoInventario[]> => {
  // Verificar que el producto existe
  await productoService.obtenerProductoPorId(productoId);

  const [filas] = await pool.query<RowDataPacket[]>(
    `SELECT * FROM movimientos_inventario
     WHERE producto_id = ?
     ORDER BY creado_en DESC`,
    [productoId]
  );

  return filas as MovimientoInventario[];
};

export const inventarioService = {
  ajustarInventario,
  listarMovimientos,
};
