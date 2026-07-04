import { Router } from 'express';
import { body } from 'express-validator';
import { inventarioController } from './inventarioController';

const router = Router();

const validarAjuste = [
  body('tipo')
    .isIn(['entrada', 'salida'])
    .withMessage('El tipo debe ser "entrada" o "salida"'),
  body('cantidad')
    .isInt({ min: 1 })
    .withMessage('La cantidad debe ser un número entero mayor a 0'),
  body('motivo')
    .trim()
    .notEmpty()
    .withMessage('El motivo es obligatorio'),
];

router.post('/:id/ajuste', validarAjuste, inventarioController.ajustarInventario);
router.get('/:id/movimientos', inventarioController.obtenerMovimientos);

export { router as inventarioRoutes };
