import { Router } from 'express';
import { body } from 'express-validator';
import { productoController } from './productoController';

const router = Router();

const validarCrearProducto = [
  body('nombre').trim().isLength({ min: 3, max: 100 }).withMessage('El nombre debe tener entre 3 y 100 caracteres'),
  body('sku').trim().isAlphanumeric().isLength({ min: 6, max: 20 }).withMessage('El SKU debe ser alfanumérico de 6 a 20 caracteres'),
  body('categoria').trim().notEmpty().withMessage('La categoría es obligatoria'),
  body('precio').isFloat({ gt: 0 }).withMessage('El precio debe ser mayor a 0'),
  body('stock_actual').optional().isInt({ min: 0 }).withMessage('El stock actual debe ser mayor o igual a 0'),
  body('stock_minimo').isInt({ min: 1 }).withMessage('El stock mínimo debe ser mayor a 0'),
  body('proveedor').trim().notEmpty().withMessage('El proveedor es obligatorio'),
];

const validarActualizarProducto = [
  body('nombre').optional().trim().isLength({ min: 3, max: 100 }).withMessage('El nombre debe tener entre 3 y 100 caracteres'),
  body('precio').optional().isFloat({ gt: 0 }).withMessage('El precio debe ser mayor a 0'),
  body('stock_minimo').optional().isInt({ min: 1 }).withMessage('El stock mínimo debe ser mayor a 0'),
  body('categoria').optional().trim().notEmpty().withMessage('La categoría no puede estar vacía'),
  body('proveedor').optional().trim().notEmpty().withMessage('El proveedor no puede estar vacío'),
];

router.post('/', validarCrearProducto, productoController.crearProducto);
router.get('/', productoController.obtenerProductos);
router.get('/:id', productoController.obtenerProducto);
router.put('/:id', validarActualizarProducto, productoController.actualizarProducto);

export { router as productoRoutes };
