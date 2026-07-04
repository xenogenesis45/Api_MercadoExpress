import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'MercadoExpress API',
      description:
        'Sistema de Gestión de Inventario para MercadoExpress. ' +
        'Permite administrar productos, inventario, alertas de stock bajo y órdenes de compra.',
      version: '1.0.0',
    },
    tags: [
      { name: 'Productos',   description: 'Gestión del catálogo de productos' },
      { name: 'Inventario',  description: 'Movimientos y ajustes de inventario' },
      { name: 'Alertas',     description: 'Alertas de stock bajo' },
      { name: 'Órdenes',     description: 'Órdenes de compra a proveedores' },
    ],
    components: {
      parameters: {
        PathId: {
          name: 'id',
          in: 'path',
          required: true,
          schema: { type: 'integer', minimum: 1 },
          description: 'ID numérico del recurso',
        },
      },
      responses: {
        ValidationError: {
          description: 'Error de validación en los datos enviados',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  exito: { type: 'boolean', example: false },
                  errores: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        type:     { type: 'string', example: 'field' },
                        msg:      { type: 'string', example: 'El campo es requerido' },
                        path:     { type: 'string', example: 'nombre' },
                        location: { type: 'string', example: 'body' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        NotFound: {
          description: 'Recurso no encontrado',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  exito:   { type: 'boolean', example: false },
                  mensaje: { type: 'string',  example: 'Recurso no encontrado' },
                },
              },
            },
          },
        },
        ServerError: {
          description: 'Error interno del servidor',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  exito:   { type: 'boolean', example: false },
                  mensaje: { type: 'string',  example: 'Error interno del servidor' },
                },
              },
            },
          },
        },
      },
      schemas: {
        // ── Enums ──────────────────────────────────────────────
        CategoriaProducto: {
          type: 'string',
          enum: ['Bebidas', 'Lácteos', 'Snacks', 'Limpieza', 'Frutas', 'Granos'],
        },
        TipoMovimiento: {
          type: 'string',
          enum: ['entrada', 'salida'],
        },
        EstadoAlerta: {
          type: 'string',
          enum: ['ACTIVA', 'RESUELTA'],
        },
        EstadoOrden: {
          type: 'string',
          enum: ['PENDIENTE', 'APROBADA', 'RECHAZADA', 'RECIBIDA'],
        },

        // ── Entidades ──────────────────────────────────────────
        Producto: {
          type: 'object',
          properties: {
            id:             { type: 'integer', example: 1 },
            nombre:         { type: 'string',  example: 'Leche Entera' },
            sku:            { type: 'string',  example: 'LACT001' },
            categoria:      { $ref: '#/components/schemas/CategoriaProducto' },
            precio:         { type: 'number',  format: 'float', example: 1.50 },
            stock_actual:   { type: 'integer', example: 50 },
            stock_minimo:   { type: 'integer', example: 20 },
            proveedor:      { type: 'string',  example: 'Lácteos del Norte' },
            creado_en:      { type: 'string',  format: 'date-time' },
            actualizado_en: { type: 'string',  format: 'date-time' },
          },
        },
        MovimientoInventario: {
          type: 'object',
          properties: {
            id:            { type: 'integer', example: 10 },
            producto_id:   { type: 'integer', example: 1 },
            tipo:          { $ref: '#/components/schemas/TipoMovimiento' },
            cantidad:      { type: 'integer', example: 10 },
            motivo:        { type: 'string',  example: 'Venta a cliente corporativo' },
            stock_antes:   { type: 'integer', example: 50 },
            stock_despues: { type: 'integer', example: 40 },
            creado_en:     { type: 'string',  format: 'date-time' },
          },
        },
        Alerta: {
          type: 'object',
          properties: {
            id:               { type: 'integer', example: 2 },
            producto_id:      { type: 'integer', example: 1 },
            tipo:             { type: 'string', enum: ['STOCK_BAJO'], example: 'STOCK_BAJO' },
            estado:           { $ref: '#/components/schemas/EstadoAlerta' },
            stock_al_momento: { type: 'integer', example: 5 },
            creado_en:        { type: 'string',  format: 'date-time' },
            resuelta_en:      { type: 'string',  format: 'date-time', nullable: true, example: null },
          },
        },
        OrdenCompra: {
          type: 'object',
          properties: {
            id:              { type: 'integer', example: 3 },
            producto_id:     { type: 'integer', example: 1 },
            alerta_id:       { type: 'integer', nullable: true, example: 2 },
            proveedor:       { type: 'string',  example: 'Lácteos del Norte' },
            cantidad:        { type: 'integer', example: 40 },
            estado:          { $ref: '#/components/schemas/EstadoOrden' },
            motivo_rechazo:  { type: 'string',  nullable: true, example: null },
            producto_nombre: { type: 'string',  description: 'Nombre del producto (JOIN)', example: 'Leche Entera' },
            producto_sku:    { type: 'string',  description: 'SKU del producto (JOIN)', example: 'LACT001' },
            creado_en:       { type: 'string',  format: 'date-time' },
            actualizado_en:  { type: 'string',  format: 'date-time' },
          },
        },

        // ── Request Bodies ─────────────────────────────────────
        CrearProductoBody: {
          type: 'object',
          required: ['nombre', 'sku', 'categoria', 'precio', 'stock_minimo', 'proveedor'],
          properties: {
            nombre:       { type: 'string', minLength: 3, maxLength: 100, example: 'Leche Entera' },
            sku:          { type: 'string', minLength: 6, maxLength: 20, pattern: '^[a-zA-Z0-9]+$', example: 'LACT001' },
            categoria:    { $ref: '#/components/schemas/CategoriaProducto' },
            precio:       { type: 'number', format: 'float', minimum: 0.01, example: 1.50 },
            stock_actual: { type: 'integer', minimum: 0, default: 0, example: 50 },
            stock_minimo: { type: 'integer', minimum: 1, example: 20 },
            proveedor:    { type: 'string', example: 'Lácteos del Norte' },
          },
        },
        ActualizarProductoBody: {
          type: 'object',
          description: 'Todos los campos son opcionales',
          properties: {
            nombre:       { type: 'string', minLength: 3, maxLength: 100, example: 'Leche Descremada' },
            precio:       { type: 'number', format: 'float', minimum: 0.01, example: 1.80 },
            stock_minimo: { type: 'integer', minimum: 1, example: 25 },
            categoria:    { $ref: '#/components/schemas/CategoriaProducto' },
            proveedor:    { type: 'string', example: 'Nuevo Proveedor SA' },
          },
        },
        AjustarInventarioBody: {
          type: 'object',
          required: ['tipo', 'cantidad', 'motivo'],
          properties: {
            tipo:     { $ref: '#/components/schemas/TipoMovimiento' },
            cantidad: { type: 'integer', minimum: 1, example: 10 },
            motivo:   { type: 'string', example: 'Venta a cliente corporativo' },
          },
        },
        CrearOrdenBody: {
          type: 'object',
          required: ['producto_id', 'cantidad'],
          properties: {
            producto_id: { type: 'integer', minimum: 1, example: 1 },
            cantidad:    { type: 'integer', minimum: 1, example: 40 },
            alerta_id:   { type: 'integer', minimum: 1, description: 'Opcional — ID de la alerta que originó esta orden', example: 2 },
          },
        },
        RechazarOrdenBody: {
          type: 'object',
          required: ['motivo_rechazo'],
          properties: {
            motivo_rechazo: { type: 'string', minLength: 10, example: 'El proveedor no tiene disponibilidad en este momento' },
          },
        },

        // ── Respuestas genéricas ───────────────────────────────
        RespuestaExito: {
          type: 'object',
          properties: {
            exito: { type: 'boolean', example: true },
          },
        },
        RespuestaError: {
          type: 'object',
          properties: {
            exito:   { type: 'boolean', example: false },
            mensaje: { type: 'string',  example: 'Recurso no encontrado' },
          },
        },
      },
    },
  },
  // Lee los endpoints desde el archivo YAML
  apis: ['./src/config/docs.yaml'],
};

export const swaggerSpec = swaggerJsdoc(options);
