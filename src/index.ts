import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './config/swagger';
import { productoRoutes } from './producto/productoRoutes';
import { inventarioRoutes } from './inventario/inventarioRoutes';
import { alertaRoutes } from './alerta/alertaRoutes';
import { ordenRoutes } from './orden/ordenRoutes';
import { errorHandler } from './middlewares/errorHandler';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares globales
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Swagger UI — el servidor se detecta automáticamente del request
app.use('/api-docs', swaggerUi.serve, (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const serverUrl = `${req.protocol}://${req.get('host')}`;
  const spec = {
    ...swaggerSpec,
    servers: [{ url: serverUrl, description: 'Servidor actual' }],
  };
  swaggerUi.setup(spec)(req, res, next);
});

// Rutas
app.use('/api/productos', productoRoutes);
app.use('/api/inventario', inventarioRoutes);
app.use('/api/alertas', alertaRoutes);
app.use('/api/ordenes', ordenRoutes);

// Ruta raíz de verificación
app.get('/', (_req, res) => {
  const host = `${_req.protocol}://${_req.get('host')}`;
  res.json({
    mensaje: 'MercadoExpress API — Sistema de Gestión de Inventario',
    version: '1.0.0',
    estado: 'activo',
    documentacion: `${host}/api-docs`,
  });
});

// Middleware de manejo de errores (siempre al final)
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});

export default app;