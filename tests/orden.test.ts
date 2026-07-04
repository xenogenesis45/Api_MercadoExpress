import { ordenService } from '../src/orden/ordenService';
import { AppError } from '../src/middlewares/errorHandler';

jest.mock('../src/config/database');
import pool from '../src/config/database';

const mockQuery = pool.query as jest.Mock;

const productoMock = {
  id: 1,
  nombre: 'Yogur Natural 500g',
  sku: 'LAC002',
  categoria: 'Lácteos',
  precio: 2800,
  stock_actual: 15,
  stock_minimo: 25,
  proveedor: 'Lácteos del Valle',
  creado_en: new Date(),
  actualizado_en: new Date(),
};

const alertaMock = {
  id: 1,
  producto_id: 1,
  tipo: 'STOCK_BAJO',
  estado: 'ACTIVA',
  stock_al_momento: 15,
  creado_en: new Date(),
  resuelta_en: null,
};

const ordenMock = {
  id: 1,
  producto_id: 1,
  alerta_id: 1,
  proveedor: 'Lácteos del Valle',
  cantidad: 50,
  estado: 'PENDIENTE',
  motivo_rechazo: null,
  producto_nombre: 'Yogur Natural 500g',
  producto_sku: 'LAC002',
  stock_minimo: 25,
  creado_en: new Date(),
  actualizado_en: new Date(),
};

describe('ordenService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ==========================================
  // RF-04: Creación de órdenes
  // ==========================================
  describe('crearOrden', () => {
    it('debe crear una orden de compra en estado PENDIENTE', async () => {
      mockQuery
        .mockResolvedValueOnce([[productoMock]])    // obtenerProductoPorId
        .mockResolvedValueOnce([{ insertId: 1 }])  // INSERT orden
        .mockResolvedValueOnce([[ordenMock]]);      // SELECT orden creada

      const resultado = await ordenService.crearOrden({
        producto_id: 1,
        cantidad: 50, // 50 >= 25*2=50 ✓
      });

      expect(resultado.estado).toBe('PENDIENTE');
      expect(resultado.cantidad).toBe(50);
    });

    // ==========================================
    // Regla de negocio 2: cantidad mínima 2x stock_minimo
    // ==========================================
    it('debe rechazar orden si cantidad < 2x stock_minimo (Regla 2)', async () => {
      // Dos mocks porque hay dos llamadas a crearOrden
      mockQuery
        .mockResolvedValueOnce([[productoMock]])  // primera llamada (stock_minimo=25)
        .mockResolvedValueOnce([[productoMock]]); // segunda llamada

      await expect(
        ordenService.crearOrden({
          producto_id: 1,
          cantidad: 49, // 49 < 25*2=50 → RECHAZAR
        })
      ).rejects.toThrow(AppError);

      await expect(
        ordenService.crearOrden({
          producto_id: 1,
          cantidad: 49,
        })
      ).rejects.toMatchObject({
        statusCode: 400,
        message: expect.stringContaining('50'),
      });
    });

    it('debe aceptar exactamente 2x stock_minimo como cantidad', async () => {
      mockQuery
        .mockResolvedValueOnce([[productoMock]])   // stock_minimo=25, 25*2=50
        .mockResolvedValueOnce([{ insertId: 1 }])
        .mockResolvedValueOnce([[ordenMock]]);

      // 50 === 25*2 → válido
      const resultado = await ordenService.crearOrden({
        producto_id: 1,
        cantidad: 50,
      });

      expect(resultado).toBeDefined();
    });

    it('debe rechazar si la alerta especificada no está ACTIVA', async () => {
      mockQuery
        .mockResolvedValueOnce([[productoMock]])
        .mockResolvedValueOnce([[{ ...alertaMock, estado: 'RESUELTA' }]]); // alerta resuelta

      await expect(
        ordenService.crearOrden({
          producto_id: 1,
          alerta_id: 1,
          cantidad: 50,
        })
      ).rejects.toMatchObject({
        statusCode: 400,
        message: expect.stringContaining('no está activa'),
      });
    });

    it('debe rechazar si la alerta no corresponde al producto', async () => {
      mockQuery
        .mockResolvedValueOnce([[productoMock]])                              // producto id=1
        .mockResolvedValueOnce([[{ ...alertaMock, producto_id: 99 }]]); // alerta de otro producto

      await expect(
        ordenService.crearOrden({
          producto_id: 1,
          alerta_id: 1,
          cantidad: 50,
        })
      ).rejects.toMatchObject({
        statusCode: 400,
        message: expect.stringContaining('no corresponde'),
      });
    });
  });

  // ==========================================
  // RF-05: Gestión de estados
  // ==========================================
  describe('aprobarOrden', () => {
    it('debe aprobar una orden PENDIENTE → APROBADA', async () => {
      mockQuery
        .mockResolvedValueOnce([[ordenMock]])      // obtenerOrdenPorId (estado=PENDIENTE)
        .mockResolvedValueOnce([{ affectedRows: 1 }]) // UPDATE estado
        .mockResolvedValueOnce([[{ ...ordenMock, estado: 'APROBADA' }]]); // SELECT actualizada

      const resultado = await ordenService.aprobarOrden(1);
      expect(resultado.estado).toBe('APROBADA');
    });

    // ==========================================
    // Regla de negocio 5: solo PENDIENTES
    // ==========================================
    it('debe rechazar aprobación si la orden ya está APROBADA (Regla 5)', async () => {
      mockQuery.mockResolvedValueOnce([[{ ...ordenMock, estado: 'APROBADA' }]]);

      await expect(ordenService.aprobarOrden(1))
        .rejects
        .toMatchObject({ statusCode: 400 });
    });

    it('debe rechazar aprobación si la orden está RECHAZADA (Regla 5)', async () => {
      mockQuery.mockResolvedValueOnce([[{ ...ordenMock, estado: 'RECHAZADA' }]]);

      await expect(ordenService.aprobarOrden(1))
        .rejects
        .toMatchObject({ statusCode: 400 });
    });

    it('debe rechazar aprobación si la orden ya fue RECIBIDA (Regla 5)', async () => {
      mockQuery.mockResolvedValueOnce([[{ ...ordenMock, estado: 'RECIBIDA' }]]);

      await expect(ordenService.aprobarOrden(1))
        .rejects
        .toThrow(AppError);
    });
  });

  describe('rechazarOrden', () => {
    it('debe rechazar una orden PENDIENTE con motivo válido', async () => {
      const ordenRechazada = { ...ordenMock, estado: 'RECHAZADA', motivo_rechazo: 'Proveedor sin stock disponible en este momento' };
      mockQuery
        .mockResolvedValueOnce([[ordenMock]])      // PENDIENTE
        .mockResolvedValueOnce([{ affectedRows: 1 }])
        .mockResolvedValueOnce([[ordenRechazada]]);

      const resultado = await ordenService.rechazarOrden(1, {
        motivo_rechazo: 'Proveedor sin stock disponible en este momento',
      });

      expect(resultado.estado).toBe('RECHAZADA');
      expect(resultado.motivo_rechazo).toBeTruthy();
    });

    it('debe rechazar si el motivo tiene menos de 10 caracteres', async () => {
      mockQuery.mockResolvedValueOnce([[ordenMock]]);

      await expect(
        ordenService.rechazarOrden(1, { motivo_rechazo: 'Corto' })
      ).rejects.toMatchObject({
        statusCode: 400,
        message: expect.stringContaining('10 caracteres'),
      });
    });

    it('no debe permitir rechazar una orden ya APROBADA (Regla 5)', async () => {
      mockQuery.mockResolvedValueOnce([[{ ...ordenMock, estado: 'APROBADA' }]]);

      await expect(
        ordenService.rechazarOrden(1, { motivo_rechazo: 'Motivo de prueba largo' })
      ).rejects.toMatchObject({ statusCode: 400 });
    });
  });

  describe('recibirOrden', () => {
    it('debe recibir una orden APROBADA y actualizar el stock', async () => {
      const ordenAprobada = { ...ordenMock, estado: 'APROBADA', cantidad: 50 };
      const ordenRecibida = { ...ordenAprobada, estado: 'RECIBIDA' };

      mockQuery
        .mockResolvedValueOnce([[ordenAprobada]])    // obtenerOrdenPorId
        .mockResolvedValueOnce([[productoMock]])     // obtenerProductoPorId (stock=15)
        .mockResolvedValueOnce([{ affectedRows: 1 }]) // UPDATE stock (15+50=65)
        .mockResolvedValueOnce([{ insertId: 10 }])   // INSERT movimiento entrada
        .mockResolvedValueOnce([{ affectedRows: 1 }]) // resolverAlerta (65 > 25)
        .mockResolvedValueOnce([{ affectedRows: 1 }]) // UPDATE orden RECIBIDA
        .mockResolvedValueOnce([[ordenRecibida]]);    // SELECT orden final

      const resultado = await ordenService.recibirOrden(1);
      expect(resultado.estado).toBe('RECIBIDA');
    });

    it('debe incrementar el stock al recibir la orden', async () => {
      const ordenAprobada = { ...ordenMock, estado: 'APROBADA', cantidad: 50 };

      mockQuery
        .mockResolvedValueOnce([[ordenAprobada]])
        .mockResolvedValueOnce([[productoMock]])     // stock_actual=15
        .mockResolvedValueOnce([{ affectedRows: 1 }])
        .mockResolvedValueOnce([{ insertId: 10 }])
        .mockResolvedValueOnce([{ affectedRows: 1 }])
        .mockResolvedValueOnce([{ affectedRows: 1 }])
        .mockResolvedValueOnce([[{ ...ordenAprobada, estado: 'RECIBIDA' }]]);

      await ordenService.recibirOrden(1);

      // Verificar UPDATE de stock con 15+50=65
      const updateStockCall = mockQuery.mock.calls[2];
      expect(updateStockCall[1]).toContain(65);
    });

    // ==========================================
    // Regla 3: cierre automático de alerta al recibir
    // ==========================================
    it('debe resolver la alerta automáticamente si el stock supera el mínimo (Regla 3)', async () => {
      const ordenAprobada = { ...ordenMock, estado: 'APROBADA', cantidad: 60 };

      mockQuery
        .mockResolvedValueOnce([[ordenAprobada]])
        .mockResolvedValueOnce([[productoMock]])     // stock=15, minimo=25
        .mockResolvedValueOnce([{ affectedRows: 1 }]) // UPDATE stock (15+60=75)
        .mockResolvedValueOnce([{ insertId: 10 }])
        .mockResolvedValueOnce([{ affectedRows: 1 }]) // resolverAlerta
        .mockResolvedValueOnce([{ affectedRows: 1 }])
        .mockResolvedValueOnce([[{ ...ordenAprobada, estado: 'RECIBIDA' }]]);

      await ordenService.recibirOrden(1);

      const llamadas = mockQuery.mock.calls.map((c: unknown[][]) => c[0] as unknown as string);
      const resolverAlerta = llamadas.find((q: string) =>
        q.includes("SET estado = 'RESUELTA'")
      );
      expect(resolverAlerta).toBeDefined();
    });

    it('no debe permitir recibir una orden PENDIENTE (Regla 5)', async () => {
      mockQuery.mockResolvedValueOnce([[ordenMock]]); // estado=PENDIENTE

      await expect(ordenService.recibirOrden(1))
        .rejects
        .toMatchObject({ statusCode: 400 });
    });

    it('no debe permitir recibir una orden RECHAZADA (Regla 5)', async () => {
      mockQuery.mockResolvedValueOnce([[{ ...ordenMock, estado: 'RECHAZADA' }]]);

      await expect(ordenService.recibirOrden(1))
        .rejects
        .toThrow(AppError);
    });
  });

  // ==========================================
  // Listar y obtener órdenes
  // ==========================================
  describe('listarOrdenes', () => {
    it('debe listar todas las órdenes sin filtro', async () => {
      mockQuery.mockResolvedValueOnce([[ordenMock]]);

      const resultado = await ordenService.listarOrdenes();
      expect(resultado).toHaveLength(1);
    });

    it('debe filtrar órdenes por estado', async () => {
      mockQuery.mockResolvedValueOnce([[ordenMock]]);

      await ordenService.listarOrdenes('PENDIENTE');

      const queryCall = mockQuery.mock.calls[0];
      expect(queryCall[0]).toContain('o.estado = ?');
      expect(queryCall[1]).toContain('PENDIENTE');
    });
  });

  describe('obtenerOrdenPorId', () => {
    it('debe retornar la orden cuando existe', async () => {
      mockQuery.mockResolvedValueOnce([[ordenMock]]);

      const resultado = await ordenService.obtenerOrdenPorId(1);
      expect(resultado).toEqual(ordenMock);
    });

    it('debe lanzar AppError 404 si la orden no existe', async () => {
      mockQuery.mockResolvedValueOnce([[]]);

      await expect(ordenService.obtenerOrdenPorId(999))
        .rejects
        .toMatchObject({ statusCode: 404 });
    });
  });
});
