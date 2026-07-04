import { inventarioService } from '../src/inventario/inventarioService';
import { AppError } from '../src/middlewares/errorHandler';


jest.mock('../src/config/database');
import pool from '../src/config/database';

const mockQuery = pool.query as jest.Mock;

const productoMock = {
  id: 1,
  nombre: 'Jugo de Naranja 1L',
  sku: 'BEB002',
  categoria: 'Bebidas',
  precio: 3200,
  stock_actual: 30,
  stock_minimo: 40,
  proveedor: 'Lácteos del Valle',
  creado_en: new Date(),
  actualizado_en: new Date(),
};

const movimientoMock = {
  id: 1,
  producto_id: 1,
  tipo: 'entrada',
  cantidad: 50,
  motivo: 'Reabastecimiento',
  stock_antes: 30,
  stock_despues: 80,
  creado_en: new Date(),
};

describe('inventarioService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ==========================================
  // RF-02: Ajuste de inventario — entradas
  // ==========================================
  describe('ajustarInventario — entradas', () => {
    it('debe aumentar el stock correctamente (entrada)', async () => {
      /**
       * Secuencia de llamadas a pool.query dentro de ajustarInventario:
       * 1. productoService.obtenerProductoPorId → SELECT productos WHERE id=1
       * 2. UPDATE productos SET stock_actual = ?
       * 3. INSERT INTO movimientos_inventario
       * 4. alertaService.obtenerAlertaActivaPorProducto → SELECT alertas (stock=80 <= minimo=40? NO → resolver)
       * 5. UPDATE alertas SET estado='RESUELTA' (resolverAlertaDeProducto)
       * 6. SELECT movimientos_inventario WHERE id=?
       */
      mockQuery
        .mockResolvedValueOnce([[productoMock]])           // 1. SELECT producto
        .mockResolvedValueOnce([{ affectedRows: 1 }])      // 2. UPDATE stock
        .mockResolvedValueOnce([{ insertId: 1 }])          // 3. INSERT movimiento
        .mockResolvedValueOnce([{ affectedRows: 1 }])      // 4. resolverAlerta (stock 80 > minimo 40)
        .mockResolvedValueOnce([[movimientoMock]]);         // 5. SELECT movimiento final

      const resultado = await inventarioService.ajustarInventario(1, {
        tipo: 'entrada',
        cantidad: 50,
        motivo: 'Reabastecimiento',
      });

      expect(resultado.stockNuevo).toBe(80);
      expect(resultado.movimiento.tipo).toBe('entrada');
    });

    it('debe registrar el movimiento con stock_antes y stock_despues correctos', async () => {
      mockQuery
        .mockResolvedValueOnce([[productoMock]])       // stock_actual=30
        .mockResolvedValueOnce([{ affectedRows: 1 }])
        .mockResolvedValueOnce([{ insertId: 1 }])
        .mockResolvedValueOnce([{ affectedRows: 1 }]) // resolver alerta
        .mockResolvedValueOnce([[movimientoMock]]);

      await inventarioService.ajustarInventario(1, {
        tipo: 'entrada',
        cantidad: 50,
        motivo: 'Compra',
      });

      // Tercera llamada (índice 2) es el INSERT de movimiento
      const insertMovimiento = mockQuery.mock.calls[2];
      expect(insertMovimiento[1]).toContain(30); // stock_antes
      expect(insertMovimiento[1]).toContain(80); // stock_despues
    });
  });

  // ==========================================
  // RF-02: Ajuste de inventario — salidas
  // ==========================================
  describe('ajustarInventario — salidas', () => {
    it('debe disminuir el stock correctamente (salida)', async () => {
      const productoConStock = { ...productoMock, stock_actual: 100, stock_minimo: 40 };
      const movimientoSalida = { ...movimientoMock, tipo: 'salida', stock_antes: 100, stock_despues: 70 };

      mockQuery
        .mockResolvedValueOnce([[productoConStock]])        // SELECT producto
        .mockResolvedValueOnce([{ affectedRows: 1 }])       // UPDATE stock (70)
        .mockResolvedValueOnce([{ insertId: 2 }])           // INSERT movimiento
        .mockResolvedValueOnce([{ affectedRows: 1 }])       // resolver alerta (70 > 40)
        .mockResolvedValueOnce([[movimientoSalida]]);        // SELECT movimiento

      const resultado = await inventarioService.ajustarInventario(1, {
        tipo: 'salida',
        cantidad: 30,
        motivo: 'Venta',
      });

      expect(resultado.stockNuevo).toBe(70);
    });

    // ==========================================
    // Regla de negocio 1: No stock negativo
    // ==========================================
    it('debe rechazar una salida que dejaría el stock negativo (Regla 1)', async () => {
      const productoConStockBajo = { ...productoMock, stock_actual: 10 };

      // Necesitamos 2 mocks porque se llama dos veces en las dos expects
      mockQuery
        .mockResolvedValueOnce([[productoConStockBajo]])
        .mockResolvedValueOnce([[productoConStockBajo]]);

      await expect(
        inventarioService.ajustarInventario(1, {
          tipo: 'salida',
          cantidad: 20,
          motivo: 'Venta',
        })
      ).rejects.toThrow(AppError);

      await expect(
        inventarioService.ajustarInventario(1, {
          tipo: 'salida',
          cantidad: 20,
          motivo: 'Venta',
        })
      ).rejects.toMatchObject({ statusCode: 400 });
    });

    it('debe incluir en el error cuántas unidades faltan', async () => {
      const productoConStockBajo = { ...productoMock, stock_actual: 5 };
      mockQuery.mockResolvedValueOnce([[productoConStockBajo]]);

      await expect(
        inventarioService.ajustarInventario(1, {
          tipo: 'salida',
          cantidad: 15,
          motivo: 'Venta',
        })
      ).rejects.toMatchObject({
        message: expect.stringContaining('10'),
      });
    });

    it('debe rechazar una salida con cantidad 0 o negativa', async () => {
      await expect(
        inventarioService.ajustarInventario(1, {
          tipo: 'salida',
          cantidad: 0,
          motivo: 'Test',
        })
      ).rejects.toThrow('La cantidad debe ser mayor a 0');
    });
  });

  // ==========================================
  // RF-03: Alertas automáticas desde ajuste
  // ==========================================
  describe('alertas automáticas al ajustar inventario', () => {
    it('debe crear alerta cuando el stock baja al nivel mínimo exacto', async () => {
      /**
       * Producto: stock_actual=50, stock_minimo=40
       * Salida de 10 → stock nuevo = 40 = stock_minimo → CREAR ALERTA
       * Secuencia:
       * 1. SELECT producto (stock=50)
       * 2. UPDATE stock (40)
       * 3. INSERT movimiento
       * 4. SELECT alertas ACTIVA (no existe)
       * 5. INSERT alerta STOCK_BAJO
       * 6. SELECT alerta recién creada
       * 7. SELECT movimiento final
       */
      const producto = { ...productoMock, stock_actual: 50, stock_minimo: 40 };
      mockQuery
        .mockResolvedValueOnce([[producto]])                 // 1. SELECT producto
        .mockResolvedValueOnce([{ affectedRows: 1 }])        // 2. UPDATE stock
        .mockResolvedValueOnce([{ insertId: 1 }])            // 3. INSERT movimiento
        .mockResolvedValueOnce([[]])                         // 4. SELECT alertas (sin activa)
        .mockResolvedValueOnce([{ insertId: 5 }])            // 5. INSERT alerta
        .mockResolvedValueOnce([[{ id: 5, producto_id: 1, tipo: 'STOCK_BAJO', estado: 'ACTIVA', stock_al_momento: 40 }]]) // 6. SELECT alerta
        .mockResolvedValueOnce([[movimientoMock]]);           // 7. SELECT movimiento final

      await inventarioService.ajustarInventario(1, {
        tipo: 'salida',
        cantidad: 10,
        motivo: 'Venta',
      });

      const llamadas = mockQuery.mock.calls.map((c: unknown[][]) => c[0] as unknown as string);
      const insertAlerta = llamadas.find((q: string) => q.includes('INSERT INTO alertas'));
      expect(insertAlerta).toBeDefined();
    });

    it('debe resolver alerta cuando el stock sube por encima del mínimo', async () => {
      /**
       * Producto: stock_actual=20, stock_minimo=40
       * Entrada de 50 → stock nuevo = 70 > 40 → RESOLVER ALERTA
       * Secuencia:
       * 1. SELECT producto (stock=20)
       * 2. UPDATE stock (70)
       * 3. INSERT movimiento
       * 4. UPDATE alertas SET estado='RESUELTA' (resolver)
       * 5. SELECT movimiento final
       */
      const producto = { ...productoMock, stock_actual: 20, stock_minimo: 40 };
      mockQuery
        .mockResolvedValueOnce([[producto]])                 // 1. SELECT producto
        .mockResolvedValueOnce([{ affectedRows: 1 }])        // 2. UPDATE stock
        .mockResolvedValueOnce([{ insertId: 1 }])            // 3. INSERT movimiento
        .mockResolvedValueOnce([{ affectedRows: 1 }])        // 4. UPDATE alertas RESUELTA
        .mockResolvedValueOnce([[movimientoMock]]);           // 5. SELECT movimiento final

      await inventarioService.ajustarInventario(1, {
        tipo: 'entrada',
        cantidad: 50,
        motivo: 'Reabastecimiento',
      });

      const llamadas = mockQuery.mock.calls.map((c: unknown[][]) => c[0] as unknown as string);
      const updateAlerta = llamadas.find((q: string) =>
        q.includes("SET estado = 'RESUELTA'")
      );
      expect(updateAlerta).toBeDefined();
    });
  });

  // ==========================================
  // Historial de movimientos (RF-02 — inmutable)
  // ==========================================
  describe('listarMovimientos', () => {
    it('debe retornar el historial de movimientos de un producto', async () => {
      mockQuery
        .mockResolvedValueOnce([[productoMock]])     // verificar que el producto existe
        .mockResolvedValueOnce([[movimientoMock]]);  // SELECT movimientos

      const resultado = await inventarioService.listarMovimientos(1);
      expect(resultado).toHaveLength(1);
      expect(resultado[0].tipo).toBe('entrada');
    });

    it('debe lanzar AppError si el producto no existe al listar movimientos', async () => {
      mockQuery.mockResolvedValueOnce([[]]); // producto no encontrado → array vacío

      await expect(inventarioService.listarMovimientos(999))
        .rejects
        .toThrow(AppError);
    });

    it('debe retornar array vacío si el producto existe pero no tiene movimientos', async () => {
      mockQuery
        .mockResolvedValueOnce([[productoMock]]) // producto existe
        .mockResolvedValueOnce([[]]); // sin movimientos

      const resultado = await inventarioService.listarMovimientos(1);
      expect(resultado).toHaveLength(0);
    });
  });
});
