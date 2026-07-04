import { Request, Response, NextFunction } from 'express';

export class AppError extends Error {
  statusCode: number;
  constructor(mensaje: string, statusCode: number) {
    super(mensaje);
    this.statusCode = statusCode;
    this.name = 'AppError';
  }
}

export const errorHandler = (err: Error, _req: Request, res: Response, _next: NextFunction): void => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      exito: false,
      mensaje: err.message,
    });
    return;
  }

  console.error('Error no controlado:', err);
  res.status(500).json({
    exito: false,
    mensaje: 'Error interno del servidor',
  });
};
