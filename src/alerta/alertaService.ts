import pool from '../config/database';
import { AppError } from '../middlewares/errorHandler';
import { Alerta, EstadoAlerta } from '../types';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

// Buscar alerta ACTIVA de un producto
const obtenerAlertaActivaPorProducto = async (productoId: number): Promise<Alerta | null> => {
  const [filas] = await pool.query<RowDataPacket[]>(
    `SELECT * FROM alertas WHERE producto_id = ? AND estado = 'ACTIVA' LIMIT 1`,
    [productoId]
  );
  return filas.length > 0 ? (filas[0] as Alerta) : null;
};

// Crear alerta de stock bajo (RF-03) — solo si no existe una ACTIVA
const crearAlertaStockBajo = async (productoId: number, stockActual: number): Promise<Alerta | null> => {
  const alertaExistente = await obtenerAlertaActivaPorProducto(productoId);

  if (alertaExistente) {
    // Regla: solo 1 alerta ACTIVA por producto
    return alertaExistente;
  }

  const [resultado] = await pool.query<ResultSetHeader>(
    `INSERT INTO alertas (producto_id, tipo, estado, stock_al_momento)
     VALUES (?, 'STOCK_BAJO', 'ACTIVA', ?)`,
    [productoId, stockActual]
  );

  const [filas] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM alertas WHERE id = ?',
    [resultado.insertId]
  );

  return filas[0] as Alerta;
};

// Resolver alerta activa de un producto (RF-03 / RF-05)
const resolverAlertaDeProducto = async (productoId: number): Promise<void> => {
  await pool.query(
    `UPDATE alertas
     SET estado = 'RESUELTA', resuelta_en = NOW()
     WHERE producto_id = ? AND estado = 'ACTIVA'`,
    [productoId]
  );
};

// Listar alertas con filtro de estado
const listarAlertas = async (estado?: EstadoAlerta): Promise<Alerta[]> => {
  let consulta = `
    SELECT a.*, p.nombre AS producto_nombre, p.sku AS producto_sku
    FROM alertas a
    INNER JOIN productos p ON p.id = a.producto_id
  `;
  const parametros: string[] = [];

  if (estado) {
    consulta += ' WHERE a.estado = ?';
    parametros.push(estado);
  }

  consulta += ' ORDER BY a.creado_en DESC';

  const [filas] = await pool.query<RowDataPacket[]>(consulta, parametros);
  return filas as Alerta[];
};

// Obtener alerta por ID
const obtenerAlertaPorId = async (id: number): Promise<Alerta> => {
  const [filas] = await pool.query<RowDataPacket[]>(
    `SELECT a.*, p.nombre AS producto_nombre, p.sku AS producto_sku
     FROM alertas a
     INNER JOIN productos p ON p.id = a.producto_id
     WHERE a.id = ?`,
    [id]
  );

  if (filas.length === 0) {
    throw new AppError(`Alerta con id ${id} no encontrada`, 404);
  }

  return filas[0] as Alerta;
};

export const alertaService = {
  obtenerAlertaActivaPorProducto,
  crearAlertaStockBajo,
  resolverAlertaDeProducto,
  listarAlertas,
  obtenerAlertaPorId,
};
