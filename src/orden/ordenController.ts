import { Request, Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';
import { ordenService } from './ordenService';

// POST /api/ordenes
const crearOrden = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const errores = validationResult(req);
    if (!errores.isEmpty()) {
      res.status(400).json({ exito: false, errores: errores.array() });
      return;
    }

    const orden = await ordenService.crearOrden(req.body);
    res.status(201).json({ exito: true, datos: orden });
  } catch (error) {
    next(error);
  }
};

// GET /api/ordenes
const obtenerOrdenes = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const estado = req.query.estado as string | undefined;
    const ordenes = await ordenService.listarOrdenes(estado);

    res.status(200).json({
      exito: true,
      datos: ordenes,
      total: ordenes.length,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/ordenes/:id
const obtenerOrden = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const orden = await ordenService.obtenerOrdenPorId(Number(req.params.id));
    res.status(200).json({ exito: true, datos: orden });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/ordenes/:id/aprobar
const aprobarOrden = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const orden = await ordenService.aprobarOrden(Number(req.params.id));
    res.status(200).json({ exito: true, mensaje: 'Orden aprobada correctamente', datos: orden });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/ordenes/:id/rechazar
const rechazarOrden = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const errores = validationResult(req);
    if (!errores.isEmpty()) {
      res.status(400).json({ exito: false, errores: errores.array() });
      return;
    }

    const orden = await ordenService.rechazarOrden(Number(req.params.id), req.body);
    res.status(200).json({ exito: true, mensaje: 'Orden rechazada', datos: orden });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/ordenes/:id/recibir
const recibirOrden = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const orden = await ordenService.recibirOrden(Number(req.params.id));
    res.status(200).json({
      exito: true,
      mensaje: 'Orden recibida. Stock actualizado.',
      datos: orden,
    });
  } catch (error) {
    next(error);
  }
};

export const ordenController = {
  crearOrden,
  obtenerOrdenes,
  obtenerOrden,
  aprobarOrden,
  rechazarOrden,
  recibirOrden,
};
