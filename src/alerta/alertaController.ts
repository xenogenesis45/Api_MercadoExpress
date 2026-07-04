import { Request, Response, NextFunction } from 'express';
import { alertaService } from './alertaService';
import { EstadoAlerta } from '../types';

// GET /api/alertas
const obtenerAlertas = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const estado = req.query.estado as EstadoAlerta | undefined;
    const alertas = await alertaService.listarAlertas(estado);

    res.status(200).json({
      exito: true,
      datos: alertas,
      total: alertas.length,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/alertas/:id
const obtenerAlerta = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const alerta = await alertaService.obtenerAlertaPorId(Number(req.params.id));
    res.status(200).json({ exito: true, datos: alerta });
  } catch (error) {
    next(error);
  }
};

export const alertaController = {
  obtenerAlertas,
  obtenerAlerta,
};
