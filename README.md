# 🛒 MercadoExpress — API de Gestión de Inventario

API REST construida con **Node.js + TypeScript + Express** para gestionar el inventario de un negocio. Permite registrar productos, controlar el stock, generar alertas automáticas cuando el inventario baja y manejar órdenes de compra.

> Desarrollado por **Juan David Rivera** como prueba técnica backend.

---

## 📋 Tabla de contenido

- [¿Cómo correrlo localmente?](#-cómo-correrlo-localmente)
- [Arquitectura y decisiones técnicas](#️-arquitectura-y-decisiones-técnicas)
- [Tecnologías utilizadas](#-tecnologías-utilizadas)
- [Endpoints disponibles](#-endpoints-disponibles)
- [Tests](#-tests)

---

## 🚀 ¿Cómo correrlo localmente?

### Requisitos previos

Antes de arrancar, necesitás tener instalado:

- **Node.js** v18 o superior → [descargar aquí](https://nodejs.org/)
- **MySQL** (puede ser local o remoto)
- **npm** (viene incluido con Node)

---

### Paso 1 — Clonar el repositorio

```bash
git clone <url-del-repo>
cd mercadoExpress
```

### Paso 2 — Instalar dependencias

```bash
npm install
```

### Paso 3 — Configurar el archivo `.env`

Copiá el archivo de ejemplo:

```bash
cp .env.example .env
```

Luego editá `.env` con tus datos de conexión a MySQL:

```env
PORT=3000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=tu_contraseña
DB_NAME=mercadoexpress
DB_PORT=3306
```

### Paso 4 — Crear la base de datos

Ejecutá el script SQL incluido en el proyecto:

```bash
mysql -u root -p < database.sql
```

O si preferís, abrilo desde tu cliente favorito (TablePlus, DBeaver, phpMyAdmin) y ejecútalo directamente.

### Paso 5 — (Opcional) Cargar datos de prueba

```bash
npm run seed
```

### Paso 6 — Correr el servidor en modo desarrollo

```bash
npm run dev
```

✅ El servidor queda disponible en: **`http://localhost:3000`**

---

## 🏛️ Arquitectura y decisiones técnicas

Usé una **arquitectura modular en capas**. Cada funcionalidad del sistema (productos, inventario, alertas, órdenes) vive en su propia carpeta y tiene siempre 3 archivos con un rol claro:

```
src/
├── producto/
│   ├── productoRoutes.ts      ← Define los endpoints HTTP y validaciones
│   ├── productoController.ts  ← Recibe el request y manda la respuesta
│   └── productoService.ts     ← Toda la lógica de negocio y consultas SQL
│
├── inventario/  (misma estructura)
├── alerta/      (misma estructura)
├── orden/       (misma estructura)
│
├── middlewares/
│   └── errorHandler.ts        ← Manejo centralizado de errores
├── config/
│   ├── database.ts            ← Conexión a MySQL con pool de conexiones
│   ├── swagger.ts             ← Configuración de la documentación
│   └── seed.ts                ← Script para poblar la BD con datos
├── types/
│   └── index.ts               ← Interfaces y tipos globales de TypeScript
└── index.ts                   ← Punto de entrada, registra todo
```

### ¿Por qué elegí esta arquitectura?

- **Separación de responsabilidades**: Las rutas no saben de SQL, los servicios no saben de HTTP. Cada capa hace una sola cosa y la hace bien.
- **Fácil de escalar**: Si mañana necesito agregar un módulo nuevo, solo creo una carpeta con los mismos 3 archivos y ya.
- **Fácil de testear**: La lógica vive en los servicios, entonces puedo hacer tests de integración directo sobre los endpoints con `supertest`.
- **Sin over-engineering**: No metí repositorios ni casos de uso separados porque el proyecto no lo necesita. Mantuve la complejidad justa para el tamaño del sistema.
- **SQL directo en vez de ORM**: Elegí `mysql2` sin ORM para tener control total sobre las queries y mayor transparencia. Menos magia, más claridad.

---

## 🛠️ Tecnologías utilizadas

| Tecnología | ¿Para qué la usé? |
|---|---|
| 🟢 **Node.js** | Runtime principal del servidor |
| 🔷 **TypeScript** | Tipado estático para evitar errores en tiempo de desarrollo |
| ⚡ **Express** | Framework HTTP, liviano y directo al punto |
| 🐬 **MySQL2** | Driver para MySQL con soporte a Promises y pool de conexiones |
| ✅ **express-validator** | Validación de los datos que llegan en los requests |
| 📖 **Swagger (JSDoc)** | Documentación interactiva de la API, generada automáticamente |
| 📝 **Morgan** | Logger de peticiones HTTP en consola para desarrollo |
| 🌐 **CORS** | Permite que un frontend pueda consumir la API desde otro origen |
| 🔐 **dotenv** | Variables de entorno desde el archivo `.env` |
| 🧪 **Jest + ts-jest** | Framework de tests con soporte nativo a TypeScript |
| 🔁 **Supertest** | Para hacer peticiones HTTP reales dentro de los tests |
| 👀 **Nodemon** | Reinicia el servidor automáticamente al detectar cambios |

---

## 📡 Endpoints disponibles

Una vez que el servidor esté corriendo, podés explorar todos los endpoints con Swagger en:

**`http://localhost:3000/api-docs`**

### Resumen rápido

| Módulo | Ruta base | Descripción |
|---|---|---|
| 🏷️ **Productos** | `/api/productos` | CRUD de productos con filtros por categoría, proveedor y stock |
| 📦 **Inventario** | `/api/inventario` | Entradas y salidas de stock, historial de movimientos |
| 🔔 **Alertas** | `/api/alertas` | Alertas automáticas cuando el stock baja del mínimo |
| 📋 **Órdenes** | `/api/ordenes` | Órdenes de reabastecimiento con flujo PENDIENTE → APROBADA → RECIBIDA |

---

## 🧪 Tests

Los tests son de **integración** y prueban cada endpoint de punta a punta contra la base de datos real.

```bash
# Correr todos los tests
npm test

# Ver reporte de cobertura
npm run test:coverage
```

| Archivo | ¿Qué prueba? |
|---|---|
| `producto.test.ts` | Registro y filtros de productos |
| `inventario.test.ts` | Ajustes de stock, validación de no negativos |
| `alerta.test.ts` | Generación y resolución de alertas |
| `orden.test.ts` | Ciclo de vida completo de las órdenes |

---

## 👤 Autor

**Juan David Rivera**

