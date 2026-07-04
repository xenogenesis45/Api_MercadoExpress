import { Router } from 'express';
import { alertaController } from './alertaController';

const router = Router();

router.get('/', alertaController.obtenerAlertas);
router.get('/:id', alertaController.obtenerAlerta);

export { router as alertaRoutes };
