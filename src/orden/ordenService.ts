import pool from '../config/database';
import { AppError } from '../middlewares/errorHandler';
import { OrdenCompra, CrearOrdenDTO, RechazarOrdenDTO } from '../types';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { productoService } from '../producto/productoService';
import { alertaService } from '../alerta/alertaService';

// Crear orden de compra (RF-04)
const crearOrden = async (datos: CrearOrdenDTO): Promise<OrdenCompra> => {
  const { producto_id, alerta_id, cantidad } = datos;

  const producto = await productoService.obtenerProductoPorId(producto_id);

  // Regla de negocio 2: cantidad mínima = 2x stock mínimo
  const cantidadMinima = producto.stock_minimo * 2;
  if (cantidad < cantidadMinima) {
    throw new AppError(
      `La cantidad mínima de la orden debe ser al menos ${cantidadMinima} unidades (2x el stock mínimo de ${producto.stock_minimo})`,
      400
    );
  }

  // Si viene con alerta_id, verificar que sea ACTIVA
  if (alerta_id) {
    const alerta = await alertaService.obtenerAlertaPorId(alerta_id);
    if (alerta.estado !== 'ACTIVA') {
      throw new AppError('La alerta especificada no está activa', 400);
    }
    if (alerta.producto_id !== producto_id) {
      throw new AppError('La alerta no corresponde al producto indicado', 400);
    }
  }

  const [resultado] = await pool.query<ResultSetHeader>(
    `INSERT INTO ordenes_compra (producto_id, alerta_id, proveedor, cantidad, estado)
     VALUES (?, ?, ?, ?, 'PENDIENTE')`,
    [producto_id, alerta_id || null, producto.proveedor, cantidad]
  );

  return await obtenerOrdenPorId(resultado.insertId);
};

// Obtener orden por ID
const obtenerOrdenPorId = async (id: number): Promise<OrdenCompra> => {

  const [filas] = await pool.query<RowDataPacket[]>(
    `SELECT o.*, p.nombre AS producto_nombre, p.sku AS producto_sku, p.stock_minimo
     FROM ordenes_compra o
     INNER JOIN productos p ON p.id = o.producto_id
     WHERE o.id = ?`,
    [id]
  );

  if (filas.length === 0) {
    throw new AppError(`Orden con id ${id} no encontrada`, 404);
  }

  return filas[0] as OrdenCompra;
};

// Listar órdenes con filtro opcional de estado
const listarOrdenes = async (estado?: string): Promise<OrdenCompra[]> => {
  let consulta = `
    SELECT o.*, p.nombre AS producto_nombre, p.sku AS producto_sku
    FROM ordenes_compra o
    INNER JOIN productos p ON p.id = o.producto_id
  `;
  const parametros: string[] = [];

  if (estado) {
    consulta += ' WHERE o.estado = ?';
    parametros.push(estado);
  }

  consulta += ' ORDER BY o.creado_en DESC';

  const [filas] = await pool.query<RowDataPacket[]>(consulta, parametros);
  return filas as OrdenCompra[];
};

// Aprobar orden PENDIENTE → APROBADA (RF-05)
const aprobarOrden = async (id: number): Promise<OrdenCompra> => {
  const orden = await obtenerOrdenPorId(id);

  // Regla de negocio 5: solo se pueden aprobar órdenes PENDIENTES
  if (orden.estado !== 'PENDIENTE') {
    throw new AppError(
      `No se puede aprobar una orden en estado ${orden.estado}. Solo se pueden aprobar órdenes PENDIENTES.`,
      400
    );
  }

  await pool.query(
    `UPDATE ordenes_compra SET estado = 'APROBADA' WHERE id = ?`,
    [id]
  );

  return await obtenerOrdenPorId(id);
};

// Rechazar orden PENDIENTE → RECHAZADA (RF-05)
const rechazarOrden = async (id: number, datos: RechazarOrdenDTO): Promise<OrdenCompra> => {
  const orden = await obtenerOrdenPorId(id);

  // Regla de negocio 5: solo se pueden rechazar órdenes PENDIENTES
  if (orden.estado !== 'PENDIENTE') {
    throw new AppError(
      `No se puede rechazar una orden en estado ${orden.estado}. Solo se pueden rechazar órdenes PENDIENTES.`,
      400
    );
  }

  if (!datos.motivo_rechazo || datos.motivo_rechazo.trim().length < 10) {
    throw new AppError('El motivo de rechazo debe tener mínimo 10 caracteres', 400);
  }

  await pool.query(
    `UPDATE ordenes_compra SET estado = 'RECHAZADA', motivo_rechazo = ? WHERE id = ?`,
    [datos.motivo_rechazo.trim(), id]
  );

  return await obtenerOrdenPorId(id);
};

// Recibir orden APROBADA → RECIBIDA (RF-05)
const recibirOrden = async (id: number): Promise<OrdenCompra> => {
  const orden = await obtenerOrdenPorId(id);

  // Regla de negocio 5: solo se pueden recibir órdenes APROBADAS
  if (orden.estado !== 'APROBADA') {
    throw new AppError(
      `No se puede recibir una orden en estado ${orden.estado}. Solo se pueden recibir órdenes APROBADAS.`,
      400
    );
  }

  const producto = await productoService.obtenerProductoPorId(orden.producto_id);
  const stockNuevo = producto.stock_actual + orden.cantidad;

  // Actualizar stock del producto
  await pool.query(
    'UPDATE productos SET stock_actual = ? WHERE id = ?',
    [stockNuevo, orden.producto_id]
  );

  // Registrar movimiento de entrada
  await pool.query(
    `INSERT INTO movimientos_inventario (producto_id, tipo, cantidad, motivo, stock_antes, stock_despues)
     VALUES (?, 'entrada', ?, ?, ?, ?)`,
    [
      orden.producto_id,
      orden.cantidad,
      `Recepción de orden de compra #${id}`,
      producto.stock_actual,
      stockNuevo,
    ]
  );

  // Regla 3: si stock sube por encima del mínimo, cerrar alerta automáticamente
  if (stockNuevo > producto.stock_minimo) {
    await alertaService.resolverAlertaDeProducto(orden.producto_id);
  }

  await pool.query(
    `UPDATE ordenes_compra SET estado = 'RECIBIDA' WHERE id = ?`,
    [id]
  );

  return await obtenerOrdenPorId(id);
};

export const ordenService = {
  crearOrden,
  obtenerOrdenPorId,
  listarOrdenes,
  aprobarOrden,
  rechazarOrden,
  recibirOrden,
};
