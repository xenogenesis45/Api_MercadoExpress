import { productoService } from '../src/producto/productoService';
import { AppError } from '../src/middlewares/errorHandler';

// Mock del módulo de base de datos
jest.mock('../src/config/database');
import pool from '../src/config/database';

const mockQuery = pool.query as jest.Mock;

// Producto de prueba reutilizable
const productoMock = {
  id: 1,
  nombre: 'Agua Mineral 500ml',
  sku: 'BEB001',
  categoria: 'Bebidas',
  precio: 1500,
  stock_actual: 150,
  stock_minimo: 50,
  proveedor: 'Distribuidora Andina',
  creado_en: new Date(),
  actualizado_en: new Date(),
};

describe('productoService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ==========================================
  // RF-01: Registro de productos
  // ==========================================
  describe('registrarProducto', () => {
    it('debe registrar un producto correctamente', async () => {
      mockQuery
        .mockResolvedValueOnce([{ insertId: 1 }]) // INSERT
        .mockResolvedValueOnce([[productoMock]]);  // SELECT post-insert

      const resultado = await productoService.registrarProducto({
        nombre: 'Agua Mineral 500ml',
        sku: 'BEB001',
        categoria: 'Bebidas',
        precio: 1500,
        stock_minimo: 50,
        proveedor: 'Distribuidora Andina',
      });

      expect(resultado).toEqual(productoMock);
      expect(mockQuery).toHaveBeenCalledTimes(2);
    });

    it('debe convertir el SKU a mayúsculas al registrar', async () => {
      mockQuery
        .mockResolvedValueOnce([{ insertId: 1 }])
        .mockResolvedValueOnce([[productoMock]]);

      await productoService.registrarProducto({
        nombre: 'Agua Mineral 500ml',
        sku: 'beb001',
        categoria: 'Bebidas',
        precio: 1500,
        stock_minimo: 50,
        proveedor: 'Distribuidora Andina',
      });

      const insertCall = mockQuery.mock.calls[0];
      expect(insertCall[1]).toContain('BEB001');
    });

    it('debe iniciar el stock en 0 si no se especifica', async () => {
      mockQuery
        .mockResolvedValueOnce([{ insertId: 1 }])
        .mockResolvedValueOnce([[{ ...productoMock, stock_actual: 0 }]]);

      const resultado = await productoService.registrarProducto({
        nombre: 'Nuevo Producto',
        sku: 'NUE001',
        categoria: 'Snacks',
        precio: 2000,
        stock_minimo: 10,
        proveedor: 'Proveedor Test',
      });

      const insertCall = mockQuery.mock.calls[0];
      // stock_actual por defecto = 0
      expect(insertCall[1][4]).toBe(0);
    });
  });

  // ==========================================
  // obtenerProductoPorId
  // ==========================================
  describe('obtenerProductoPorId', () => {
    it('debe retornar el producto cuando existe', async () => {
      mockQuery.mockResolvedValueOnce([[productoMock]]);

      const resultado = await productoService.obtenerProductoPorId(1);
      expect(resultado).toEqual(productoMock);
    });

    it('debe lanzar AppError 404 si el producto no existe', async () => {
      mockQuery
        .mockResolvedValueOnce([[]])  // primera llamada
        .mockResolvedValueOnce([[]]); // segunda llamada

      await expect(productoService.obtenerProductoPorId(999))
        .rejects
        .toThrow(AppError);

      await expect(productoService.obtenerProductoPorId(999))
        .rejects
        .toMatchObject({ statusCode: 404 });
    });
  });

  // ==========================================
  // RF-06: Listar con filtros
  // ==========================================
  describe('listarProductos', () => {
    it('debe listar todos los productos sin filtros', async () => {
      mockQuery.mockResolvedValueOnce([[productoMock]]);

      const resultado = await productoService.listarProductos({});
      expect(resultado).toHaveLength(1);
      expect(resultado[0]).toEqual(productoMock);
    });

    it('debe filtrar por categoría', async () => {
      mockQuery.mockResolvedValueOnce([[productoMock]]);

      await productoService.listarProductos({ categoria: 'Bebidas' });

      const queryCall = mockQuery.mock.calls[0];
      expect(queryCall[0]).toContain('p.categoria = ?');
      expect(queryCall[1]).toContain('Bebidas');
    });

    it('debe filtrar por proveedor', async () => {
      mockQuery.mockResolvedValueOnce([[productoMock]]);

      await productoService.listarProductos({ proveedor: 'Distribuidora Andina' });

      const queryCall = mockQuery.mock.calls[0];
      expect(queryCall[0]).toContain('p.proveedor = ?');
    });

    it('debe filtrar por rango de stock', async () => {
      mockQuery.mockResolvedValueOnce([[productoMock]]);

      await productoService.listarProductos({ stock_min: 10, stock_max: 200 });

      const queryCall = mockQuery.mock.calls[0];
      expect(queryCall[0]).toContain('p.stock_actual >= ?');
      expect(queryCall[0]).toContain('p.stock_actual <= ?');
    });

    it('debe hacer JOIN con alertas cuando se filtra con_alerta_activa', async () => {
      mockQuery.mockResolvedValueOnce([[productoMock]]);

      await productoService.listarProductos({ con_alerta_activa: true });

      const queryCall = mockQuery.mock.calls[0];
      expect(queryCall[0]).toContain('INNER JOIN alertas');
    });
  });

  // ==========================================
  // actualizarProducto
  // ==========================================
  describe('actualizarProducto', () => {
    it('debe lanzar error si no se envían campos para actualizar', async () => {
      mockQuery.mockResolvedValueOnce([[productoMock]]); // obtener producto

      await expect(productoService.actualizarProducto(1, {}))
        .rejects
        .toThrow('No se enviaron campos para actualizar');
    });

    it('debe actualizar correctamente el nombre del producto', async () => {
      mockQuery
        .mockResolvedValueOnce([[productoMock]]) // obtenerProductoPorId inicial
        .mockResolvedValueOnce([{ affectedRows: 1 }]) // UPDATE
        .mockResolvedValueOnce([[{ ...productoMock, nombre: 'Agua Premium' }]]); // SELECT final

      const resultado = await productoService.actualizarProducto(1, { nombre: 'Agua Premium' });
      expect(resultado.nombre).toBe('Agua Premium');
    });
  });
});
