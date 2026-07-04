import { Request, Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';
import { productoService } from './productoService';
import { FiltrosInventarioDTO } from '../types';

// POST /api/productos
const crearProducto = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const errores = validationResult(req);

    if (!errores.isEmpty()) {
      res.status(400).json({ exito: false, errores: errores.array() });
      return;
    }

    const producto = await productoService.registrarProducto(req.body);

    res.status(201).json({ exito: true, datos: producto });
  } catch (error) {
    next(error);
  }
};

// GET /api/productos
const obtenerProductos = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {

    const filtros: FiltrosInventarioDTO = {
      categoria: req.query.categoria as string | undefined,
      proveedor: req.query.proveedor as string | undefined,
      con_alerta_activa: req.query.con_alerta_activa === 'true',
      stock_min: req.query.stock_min ? Number(req.query.stock_min) : undefined,
      stock_max: req.query.stock_max ? Number(req.query.stock_max) : undefined,
    };

    const productos = await productoService.listarProductos(filtros);
    res.status(200).json({ exito: true, datos: productos, total: productos.length });
  } catch (error) {
    next(error);
  }
};

// GET /api/productos/:id
const obtenerProducto = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const producto = await productoService.obtenerProductoPorId(Number(req.params.id));
    res.status(200).json({ exito: true, datos: producto });
  } catch (error) {
    next(error);
  }
};

// PUT /api/productos/:id
const actualizarProducto = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const errores = validationResult(req);
    if (!errores.isEmpty()) {
      res.status(400).json({ exito: false, errores: errores.array() });
      return;
    }

    const producto = await productoService.actualizarProducto(Number(req.params.id), req.body);
    res.status(200).json({ exito: true, datos: producto });
  } catch (error) {
    next(error);
  }
};

export const productoController = {
  crearProducto,
  obtenerProductos,
  obtenerProducto,
  actualizarProducto,
};
