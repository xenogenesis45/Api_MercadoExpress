import { Request, Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';
import { inventarioService } from './inventarioService';

// POST /api/inventario/:id/ajuste
const ajustarInventario = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const errores = validationResult(req);
    if (!errores.isEmpty()) {
      res.status(400).json({ exito: false, errores: errores.array() });
      return;
    }

    const productoId = Number(req.params.id);
    const resultado = await inventarioService.ajustarInventario(productoId, req.body);

    res.status(200).json({
      exito: true,
      mensaje: `Inventario ajustado correctamente`,
      datos: resultado,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/inventario/:id/movimientos
const obtenerMovimientos = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const productoId = Number(req.params.id);
    const movimientos = await inventarioService.listarMovimientos(productoId);

    res.status(200).json({
      exito: true,
      datos: movimientos,
      total: movimientos.length,
    });
  } catch (error) {
    next(error);
  }
};

export const inventarioController = {
  ajustarInventario,
  obtenerMovimientos,
};
