import { alertaService } from '../src/alerta/alertaService';
import { AppError } from '../src/middlewares/errorHandler';

jest.mock('../src/config/database');
import pool from '../src/config/database';

const mockQuery = pool.query as jest.Mock;

const alertaMock = {
  id: 1,
  producto_id: 2,
  tipo: 'STOCK_BAJO',
  estado: 'ACTIVA',
  stock_al_momento: 30,
  creado_en: new Date(),
  resuelta_en: null,
};

const alertaResueltaMock = {
  ...alertaMock,
  id: 2,
  estado: 'RESUELTA',
  resuelta_en: new Date(),
};

describe('alertaService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ==========================================
  // RF-03: Creación de alertas
  // ==========================================
  describe('crearAlertaStockBajo', () => {
    it('debe crear una alerta STOCK_BAJO si no existe una ACTIVA', async () => {
      mockQuery
        .mockResolvedValueOnce([[]])           // sin alerta activa previa
        .mockResolvedValueOnce([{ insertId: 1 }]) // INSERT alerta
        .mockResolvedValueOnce([[alertaMock]]); // SELECT alerta creada

      const resultado = await alertaService.crearAlertaStockBajo(2, 30);

      expect(resultado).not.toBeNull();
      expect(resultado?.estado).toBe('ACTIVA');
      expect(resultado?.tipo).toBe('STOCK_BAJO');
    });

    // ==========================================
    // Regla 4: Una sola alerta ACTIVA por producto
    // ==========================================
    it('no debe crear una nueva alerta si ya existe una ACTIVA para el mismo producto (Regla 4)', async () => {
      mockQuery.mockResolvedValueOnce([[alertaMock]]); // alerta ACTIVA existente

      const resultado = await alertaService.crearAlertaStockBajo(2, 25);

      // Debe retornar la existente sin insertar una nueva
      expect(resultado).toEqual(alertaMock);
      // Solo 1 llamada a la DB (SELECT), no INSERT
      expect(mockQuery).toHaveBeenCalledTimes(1);
    });
  });

  // ==========================================
  // RF-03: Resolución de alertas
  // ==========================================
  describe('resolverAlertaDeProducto', () => {
    it('debe marcar la alerta ACTIVA como RESUELTA', async () => {
      mockQuery.mockResolvedValueOnce([{ affectedRows: 1 }]);

      await alertaService.resolverAlertaDeProducto(2);

      const queryCall = mockQuery.mock.calls[0];
      expect(queryCall[0]).toContain("SET estado = 'RESUELTA'");
      expect(queryCall[1]).toContain(2); // producto_id
    });

    it('no debe fallar si no hay alerta activa para resolver', async () => {
      mockQuery.mockResolvedValueOnce([{ affectedRows: 0 }]);

      // No debe lanzar error
      await expect(alertaService.resolverAlertaDeProducto(99))
        .resolves
        .toBeUndefined();
    });
  });

  // ==========================================
  // RF-03: Consulta de alertas
  // ==========================================
  describe('listarAlertas', () => {
    it('debe listar todas las alertas sin filtro', async () => {
      mockQuery.mockResolvedValueOnce([[alertaMock, alertaResueltaMock]]);

      const resultado = await alertaService.listarAlertas();
      expect(resultado).toHaveLength(2);
    });

    it('debe filtrar alertas por estado ACTIVA', async () => {
      mockQuery.mockResolvedValueOnce([[alertaMock]]);

      const resultado = await alertaService.listarAlertas('ACTIVA');

      const queryCall = mockQuery.mock.calls[0];
      expect(queryCall[0]).toContain('a.estado = ?');
      expect(queryCall[1]).toContain('ACTIVA');
      expect(resultado).toHaveLength(1);
    });

    it('debe filtrar alertas por estado RESUELTA', async () => {
      mockQuery.mockResolvedValueOnce([[alertaResueltaMock]]);

      const resultado = await alertaService.listarAlertas('RESUELTA');
      expect(resultado[0].estado).toBe('RESUELTA');
    });
  });

  // ==========================================
  // obtenerAlertaPorId
  // ==========================================
  describe('obtenerAlertaPorId', () => {
    it('debe retornar la alerta cuando existe', async () => {
      mockQuery.mockResolvedValueOnce([[alertaMock]]);

      const resultado = await alertaService.obtenerAlertaPorId(1);
      expect(resultado).toEqual(alertaMock);
    });

    it('debe lanzar AppError 404 si la alerta no existe', async () => {
      mockQuery.mockResolvedValueOnce([[]]);

      await expect(alertaService.obtenerAlertaPorId(999))
        .rejects
        .toMatchObject({ statusCode: 404 });
    });
  });
});
