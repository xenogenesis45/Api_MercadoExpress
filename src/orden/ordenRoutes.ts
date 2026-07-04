import { Router } from 'express';
import { body } from 'express-validator';
import { ordenController } from './ordenController';

const router = Router();

const validarCrearOrden = [
  body('producto_id')
    .isInt({ min: 1 })
    .withMessage('El producto_id es obligatorio y debe ser un número entero positivo'),
  body('cantidad')
    .isInt({ min: 1 })
    .withMessage('La cantidad debe ser un número entero mayor a 0'),
  body('alerta_id')
    .optional()
    .isInt({ min: 1 })
    .withMessage('El alerta_id debe ser un número entero positivo'),
];

const validarRechazar = [
  body('motivo_rechazo')
    .trim()
    .isLength({ min: 10 })
    .withMessage('El motivo de rechazo debe tener al menos 10 caracteres'),
];

router.post('/', validarCrearOrden, ordenController.crearOrden);
router.get('/', ordenController.obtenerOrdenes);
router.get('/:id', ordenController.obtenerOrden);
router.patch('/:id/aprobar', ordenController.aprobarOrden);
router.patch('/:id/rechazar', validarRechazar, ordenController.rechazarOrden);
router.patch('/:id/recibir', ordenController.recibirOrden);

export { router as ordenRoutes };
