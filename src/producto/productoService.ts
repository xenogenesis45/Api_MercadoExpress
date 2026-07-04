import pool from '../config/database';
import { AppError } from '../middlewares/errorHandler';
import { Producto, CrearProductoDTO, FiltrosInventarioDTO } from '../types';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

// Registrar un nuevo producto
const registrarProducto = async (datos: CrearProductoDTO): Promise<Producto> => {
  const { nombre, sku, categoria, precio, stock_actual = 0,
    stock_minimo, proveedor } = datos;

  const [resultado] = await pool.query<ResultSetHeader>(
    `INSERT INTO productos (nombre, sku, categoria, precio, stock_actual, 
    stock_minimo, proveedor)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [nombre, sku.toUpperCase(), categoria, precio, stock_actual,
      stock_minimo, proveedor]
  );

  const producto = await obtenerProductoPorId(resultado.insertId);
  return producto;
};

// Obtener un producto por ID
const obtenerProductoPorId = async (id: number): Promise<Producto> => {

  const [filas] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM productos WHERE id = ?',
    [id]
  );

  if (filas.length === 0) {
    throw new AppError(`Producto con id ${id} no encontrado`, 404);
  }

  return filas[0] as Producto;
};

// Obtener un producto por SKU
const obtenerProductoPorSku = async (sku: string): Promise<Producto | null> => {

  const [filas] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM productos WHERE sku = ?',
    [sku.toUpperCase()]
  );

  return filas.length > 0 ? (filas[0] as Producto) : null;
};

// Listar productos con filtros (RF-06)
const listarProductos = async (filtros: FiltrosInventarioDTO): Promise<Producto[]> => {
  const parametros: (string | number)[] = [];

  let consulta = 'SELECT p.* FROM productos p';

  if (filtros.con_alerta_activa) {
    consulta += ` INNER JOIN alertas a ON a.producto_id = p.id AND a.estado = 'ACTIVA'`;
  }

  consulta += ' WHERE 1=1';

  if (filtros.categoria) {
    consulta += ' AND p.categoria = ?';
    parametros.push(filtros.categoria);
  }

  if (filtros.proveedor) {
    consulta += ' AND p.proveedor = ?';
    parametros.push(filtros.proveedor);
  }

  if (filtros.stock_min !== undefined) {
    consulta += ' AND p.stock_actual >= ?';
    parametros.push(filtros.stock_min);
  }

  if (filtros.stock_max !== undefined) {
    consulta += ' AND p.stock_actual <= ?';
    parametros.push(filtros.stock_max);
  }

  consulta += ' ORDER BY p.nombre ASC';

  const [filas] = await pool.query<RowDataPacket[]>(consulta, parametros);
  return filas as Producto[];
};

// Actualizar datos de un producto (no el stock)
const actualizarProducto = async (id: number, datos: Partial<CrearProductoDTO>): Promise<Producto> => {

  await obtenerProductoPorId(id);

  const campos: string[] = [];
  const valores: (string | number)[] = [];

  if (datos.nombre) {
    campos.push('nombre = ?');
    valores.push(datos.nombre);
  }

  if (datos.categoria) {
    campos.push('categoria = ?');
    valores.push(datos.categoria);
  }

  if (datos.precio !== undefined) {
    campos.push('precio = ?');
    valores.push(datos.precio);
  }

  if (datos.stock_minimo !== undefined) {
    campos.push('stock_minimo = ?');
    valores.push(datos.stock_minimo);
  }

  if (datos.proveedor) {
    campos.push('proveedor = ?');
    valores.push(datos.proveedor);
  }

  if (campos.length === 0) {
    throw new AppError('No se enviaron campos para actualizar', 400);
  }

  valores.push(id);
  await pool.query(
    `UPDATE productos SET ${campos.join(', ')} WHERE id = ?`,
    valores
  );

  return await obtenerProductoPorId(id);
};

export const productoService = {
  registrarProducto,
  obtenerProductoPorId,
  obtenerProductoPorSku,
  listarProductos,
  actualizarProducto,
};
