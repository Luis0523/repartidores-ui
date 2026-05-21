# Guía de Integración — Módulo Logística (Repartidores UI)

## Índice

1. [Arquitectura general](#1-arquitectura-general)
2. [Estructura del proyecto](#2-estructura-del-proyecto)
3. [Autenticación y headers](#3-autenticación-y-headers)
4. [API REST — Endpoints y uso](#4-api-rest--endpoints-y-uso)
5. [WebSocket — Tiempo real](#5-websocket--tiempo-real)
6. [GPS — Geolocalización del repartidor](#6-gps--geolocalización-del-repartidor)
7. [Flujo completo de la app](#7-flujo-completo-de-la-app)
8. [Problemas conocidos y soluciones](#8-problemas-conocidos-y-soluciones)
9. [Resumen de endpoints](#9-resumen-de-endpoints)

---

## 1. Arquitectura general

La aplicación **Repartidores UI** es una SPA en React 18 + Vite que se comunica con el **Módulo de Logística** desplegado en `https://modulo-logistica.fly.dev`.

```
[Browser]  ←→  [Módulo Logística]  ←→  [Administración] (servicio externo)
   │                     │
   │     REST (fetch)    │
   ├─────────────────────┤
   │                     │
   │   WebSocket (IO)    │
   └─────────────────────┘
```

La comunicación es doble:
- **REST**: para operaciones CRUD (login, feed, aceptar pedidos, cambiar estados)
- **WebSocket (Socket.IO)**: para eventos en tiempo real (nuevos pedidos, actualizaciones de estado)

No se requiere API key ni token JWT. La autenticación es simulada mediante headers.

---

## 2. Estructura del proyecto

```
src/
├── main.jsx                      # Entry point, renderiza <App />
├── App.jsx                       # React Router, rutas y ProtectedRoute
├── config.js                     # Constantes (tarifa mínima, formateo)
├── design.js                     # Tokens de diseño (colores, tipografía, spacing)
│
├── services/                     # Capa de comunicación con el backend
│   ├── api.js                    # Cliente fetch con headers de autenticación
│   ├── socket.js                 # Singleton Socket.IO
│   └── gps.js                    # Geolocalización del navegador
│
├── hooks/                        # Custom hooks React
│   ├── useSocket.js              # Conecta/desconecta WebSocket
│   └── useGps.js                 # Activa/desactiva watchPosition
│
├── pages/                        # Páginas de la aplicación
│   ├── LoginPage.jsx             # Ingreso del repartidor (ID)
│   ├── FeedPage.jsx              # Feed de pedidos disponibles
│   └── ActiveDeliveryPage.jsx    # Entrega activa con mapa y acciones
│
└── components/                   # Componentes reutilizables
    ├── Layout.jsx                # TopAppBar + BottomNav
    ├── FeedOrderCard.jsx         # Tarjeta de pedido en el feed
    ├── ActiveOrderPanel.jsx      # Panel de control de entrega activa
    ├── MapView.jsx               # Mapa Leaflet con origen/destino
    └── StatusBadge.jsx           # Badge de estado con colores
```

---

## 3. Autenticación y headers

No hay login con usuario/contraseña. La API usa **mock auth** mediante headers HTTP:

| Header | Valor | Origen |
|---|---|---|
| `x-user-id` | ID del repartidor (ej: `1`, `101`) | `localStorage.getItem('repartidor_id')` |
| `x-user-role` | `repartidor` | Fijo |

### Implementación (`src/services/api.js`)

```js
const BASE_URL = 'https://modulo-logistica.fly.dev';

function getHeaders() {
  const userId = localStorage.getItem('repartidor_id');
  return {
    'x-user-id': userId || '',
    'x-user-role': 'repartidor',
    'Content-Type': 'application/json',
  };
}
```

Cada llamada REST incluye estos headers automáticamente. El método `request()` también hace **auto-unwrap** de la propiedad `data` si existe en la respuesta:

```js
const parsed = JSON.parse(text);
return parsed && typeof parsed === 'object' && 'data' in parsed
  ? parsed.data
  : parsed;
```

Esto significa que cuando el backend responde `{ success: true, data: { ... } }`, el frontend recibe directamente `{ ... }` sin tener que acceder a `.data` manualmente.

---

## 4. API REST — Endpoints y uso

### 4.1 Perfil y estado del repartidor

#### Obtener perfil
```
GET /api/logistica/repartidores/me
Headers: x-user-id, x-user-role
```

Respuesta:
```json
{
  "id_repartidor": "1",
  "estado": "disponible",
  "total_entregas": 0,
  "total_cancelaciones": 0,
  "calificacion_promedio": null
}
```

#### Cambiar estado
```
PATCH /api/logistica/repartidores/me/estado
Body: { "estado": "disponible" }
```

Estados posibles: `disponible`, `inactivo`.

### 4.2 Feed de pedidos disponibles

```
GET /api/logistica/feed/disponibles
```

Respuesta:
```json
{
  "success": true,
  "total": 2,
  "data": [
    {
      "id_entrega": "20",
      "monto_cobrar": "160.00",
      "tarifa_ofrecida": "0.00",
      "metodo_pago": "CASH",
      "distancia_estimada_km": null,
      "negocio_nombre": "Restaurante Luis Colop",
      "created_at": "2026-05-20T06:18:16.279Z",
      "categoria": {
        "id_categoria": 1,
        "codigo": "FOOD",
        "nombre": "Categoria test broker actualizada",
        "icono": "utensils",
        "color_hex": "#FF6B35"
      }
    }
  ]
}
```

### 4.3 Preview de un pedido (modal de detalles)

```
GET /api/logistica/feed/:id/preview
```

### 4.4 Aceptar / Asignar pedido ⚠️

**Problema detectado:** El endpoint documentado `PATCH /feed/:id/aceptar` valida contra un servicio externo "Administración" que actualmente no tiene repartidores registrados como disponibles, por lo que devuelve `409 Conflict`.

**Solución implementada:** Usar `POST /api/logistica/asignaciones`:

```
POST /api/logistica/asignaciones
Body: { "entrega_id": 20, "repartidor_id": 1 }
```

```js
// src/components/FeedOrderCard.jsx
const handleAccept = async () => {
  setLoading(true);
  try {
    const repartidorId = localStorage.getItem('repartidor_id');
    await api.post('/api/logistica/asignaciones', {
      entrega_id: order.id_entrega,
      repartidor_id: Number(repartidorId),
    });
    onAccept(order.id_entrega);
  } catch (err) {
    alert('Error al aceptar: ' + err.message);
  } finally {
    setLoading(false);
  }
};
```

Respuesta exitosa:
```json
{
  "success": true,
  "message": "Repartidor asignado exitosamente",
  "data": {
    "id_asignacion": "11",
    "entrega_id": "19",
    "repartidor_id": "1",
    "activa": true,
    "fecha_asignacion": "2026-05-20T07:01:55.203Z"
  }
}
```

### 4.5 Detalles de entrega activa

```
GET /api/logistica/entregas/:id/detalles
```

Devuelve toda la información de la entrega: negocio, cliente, dirección, coordenadas, historial de estados, asignaciones, incidencias.

### 4.6 Acciones sobre entrega activa

#### Marcar como recogida
```
PATCH /api/logistica/entregas/:id/recogida
Body: {}
```

#### Marcar como entregada
```
PATCH /api/logistica/entregas/:id/entregada
Body: {}
```

#### Historial de estados
```
GET /api/logistica/entregas/:id/historial
```

---

## 5. WebSocket — Tiempo real

### 5.1 Arquitectura del WebSocket

La capa de WebSocket tiene **3 niveles** que trabajan juntos:

```
Nivel 1: Servicio singleton (services/socket.js)
  └── Crea/destruye la conexión Socket.IO real
       Mantiene 1 sola instancia global

Nivel 2: Hook React (hooks/useSocket.js)
  └── Traduce eventos nativos de Socket.IO (connect/disconnect)
       al estado de React (useState).
       Cualquier componente que llame a useSocket con el mismo
       repartidorId recibe la MISMA instancia de socket.

Nivel 3: Componentes de página (FeedPage, ActiveDeliveryPage)
  └── Usan el socket retornado por useSocket para:
        - Emitir eventos (feed:subscribe, location:update)
        - Escuchar eventos (feed:new_order, order:status)
```

### 5.2 El servicio singleton — `services/socket.js`

```js
import { io } from 'socket.io-client';

const SOCKET_URL = 'wss://modulo-logistica.fly.dev';

let socket = null;

export function connectSocket(repartidorId) {
  // 🔁 Si ya hay una conexión activa, reusa la misma instancia
  if (socket?.connected) return socket;

  // 🆕 Si no hay conexión, crea una nueva
  socket = io(SOCKET_URL, {
    auth: {
      token: String(repartidorId),  // El servidor identifica al repartidor con esto
      type: 'courier',               // Le dice al servidor que es un repartidor, no admin
    },
    transports: ['websocket'],       // Fuerza websocket puro, evita long-polling
  });

  return socket;
}

export function getSocket() {
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();  // Cierra la conexión
    socket = null;        // Libera la instancia
  }
}
```

**¿Por qué singleton?**
- React monta/desmonta componentes constantemente (navegación entre páginas)
- Sin singleton, cada vez que entras al Feed se crearía una conexión nueva
- Con singleton, la conexión se abre UNA VEZ y se reusa hasta que el usuario hace logout

**¿Qué hace `io()` exactamente?**
- Abre una conexión WebSocket a `wss://modulo-logistica.fly.dev`
- Envía el `auth` como payload inicial de handshake
- El servidor valida `token` y `type`, y asigna el socket al repartidor correspondiente
- A partir de ahí, el servidor sabe QUÉ repartidor está conectado y puede enviarle eventos específicos

### 5.3 El hook React — `hooks/useSocket.js`

```js
export function useSocket(repartidorId) {
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    // Si no hay ID, no hay conexión
    if (!repartidorId) {
      setSocket(null);
      return;
    }

    // Obtiene el singleton (lo crea si no existe)
    const s = connectSocket(repartidorId);

    // Escucha eventos nativos de Socket.IO
    s.on('connect', () => setSocket(s));     // Cuando se establece la conexión
    s.on('disconnect', () => setSocket(null)); // Cuando se pierde

    // Si ya estaba conectado cuando se monta el componente,
    // actualiza el estado inmediatamente
    if (s.connected) setSocket(s);

    // Cleanup: cuando el componente se desmonta, deja de escuchar
    // PERO NO desconecta el socket (solo limpia los listeners locales)
    return () => {
      s.off('connect');
      s.off('disconnect');
      setSocket(null);  // El estado local se limpia, pero el socket sigue vivo
    };
  }, [repartidorId]);

  return socket;
}
```

**Ciclo de vida:**

```
Login (/)
  │
  ▼ Usuario ingresa ID y navega a /feed
FeedPage se monta
  │
  ├── llama a useSocket(repartidorId)
  │     └── connectSocket() crea la conexión → socket.io abre el WebSocket
  │
  ├── socket.connected === true → setSocket(s) → el componente tiene socket
  │
  ├── Emite: socket.emit('feed:subscribe')
  ├── Escucha: socket.on('feed:new_order', ...)
  ├── Escucha: socket.on('feed:order_removed', ...)
  │
  ▼ Usuario acepta pedido, navega a /active
ActiveDeliveryPage se monta  ─── FeedPage se desmonta
  │                              │
  │  llama a useSocket mismo ID  │  cleanup del useEffect:
  │     └── connectSocket()      │    - s.off('connect')
  │         retorna el MISMO     │    - s.off('disconnect')
  │         socket (singleton)   │    - setSocket(null) ← solo el estado de FeedPage
  │                              │    - el socket SIGUE VIVO
  │                              ▼
  ├── socket.connected === true (sigue siendo la misma conexión)
  ├── Escucha: socket.on('order:status', ...)
  ├── setInterval → socket.emit('location:update', ...) cada 5s
  │
  ▼ Usuario cierra sesión
Layout se desmonta
  │
  └── useDisconnectSocket() → disconnectSocket()
       └── socket.disconnect() → se cierra la conexión real
```

### 5.4 Eventos — UI emite al servidor

| Evento | Payload | Cuándo |
|---|---|---|
| `feed:subscribe` | `(vacío)` | Cuando FeedPage se monta. El servidor empieza a enviar `feed:new_order` |
| `location:update` | `{ lat, lng, heading, entrega_id }` | Cada 5 segundos desde ActiveDeliveryPage |
| `tracking:unsubscribe` | `(vacío)` | Cuando FeedPage se desmonta. El servidor deja de enviar eventos de feed para este socket |

### 5.5 Eventos — Servidor emite a la UI

| Evento | Payload | Acción en UI |
|---|---|---|
| `feed:new_order` | `{ id_entrega, monto_cobrar, tarifa_ofrecida, metodo_pago, distancia_estimada_km, negocio_nombre, categoria_id, created_at }` | Agregar la tarjeta al inicio del feed |
| `feed:order_removed` | `{ entrega_id, motivo }` | Remover la tarjeta del feed (otro repartidor la aceptó) |
| `order:status` | `{ entrega_id, estado_anterior, estado_nuevo, repartidor_id, comentario, timestamp }` | Actualizar visualmente el estado de la entrega activa |

### 5.6 Suscripción al feed — `FeedPage`

```js
useEffect(() => {
  // ⛔ No hacer nada si el socket no está conectado aún
  if (!socket?.connected) return;

  // 📡 Suscribirse al feed de pedidos disponibles
  socket.emit('feed:subscribe');

  // 📥 Nuevo pedido disponible: agregarlo al listado
  socket.on('feed:new_order', (order) => {
    setOrders((prev) => {
      // Evitar duplicados (por si el REST ya lo trajo)
      if (prev.some((o) => o.id_entrega === order.id_entrega)) return prev;
      return [order, ...prev];
    });
  });

  // 🗑️ Pedido removido: quitarlo del listado
  socket.on('feed:order_removed', ({ entrega_id }) => {
    setOrders((prev) => prev.filter((o) => o.id_entrega !== entrega_id));
  });

  // 🧹 Cleanup al desmontar el componente
  return () => {
    // Avisar al servidor que ya no necesitamos el feed
    socket.emit('tracking:unsubscribe');
    // Limpiar solo los handlers locales
    socket.off('feed:new_order');
    socket.off('feed:order_removed');
  };
}, [socket]); // Se re-ejecuta si la referencia del socket cambia
```

**Nota importante:** El `socket.off()` en el cleanup solo remueve los handlers de ESTE componente, no del socket global. Como el socket es singleton, si otro componente registró el mismo handler, ese no se ve afectado.

### 5.7 Envío de GPS — `ActiveDeliveryPage`

```js
// En ActiveDeliveryPage
const [lastPos, setLastPos] = useState(null);

// useGps actualiza lastPos cada vez que el navegador da una coordenada
useGps((pos) => setLastPos(pos), true);

// useEffect aparte para enviar la ubicación por WebSocket cada 5s
useEffect(() => {
  if (!socket?.connected || !activeEntregaId) return;

  const interval = setInterval(() => {
    if (lastPos) {
      socket.emit('location:update', {
        lat: lastPos.lat,
        lng: lastPos.lng,
        heading: lastPos.heading,      // Dirección del movimiento (grados)
        entrega_id: activeEntregaId,    // Para vincular la ubicación a la entrega
      });
    }
  }, 5000); // Cada 5 segundos

  return () => clearInterval(interval);
}, [socket, activeEntregaId, lastPos]);
```

### 5.8 Cleanup global — `Layout`

Cuando el usuario hace logout, el `Layout` se desmonta y ejecuta `useDisconnectSocket`, que cierra la conexión real:

```js
// hooks/useSocket.js
export function useDisconnectSocket() {
  useEffect(() => {
    return () => {
      disconnectSocket();  // Cierra el socket real, libera recursos
    };
  }, []); // Solo al desmontar el Layout
}
```

Este hook se llama en `Layout.jsx`:

```js
export default function Layout({ children }) {
  // ...
  useDisconnectSocket(); // Se ejecuta cuando el Layout se desmonta (logout)
  // ...
}
```

### 5.9 Resumen del flujo WebSocket

| Momento | Acción |
|---|---|
| Usuario hace login y navega a `/feed` | `connectSocket(id)` crea la conexión |
| FeedPage se monta | `feed:subscribe` + listeners de `feed:new_order` y `feed:order_removed` |
| Llega un nuevo pedido | `feed:new_order` → se agrega al estado del feed |
| Se acepta un pedido | Se navega a `/active` (socket sigue vivo) |
| ActiveDeliveryPage se monta | Listeners de `order:status` + intervalo `location:update` c/5s |
| Se marca como entregado | Se navega a `/feed` (socket sigue vivo) |
| Usuario hace logout | `disconnectSocket()` cierra la conexión |

---

## 6. GPS — Geolocalización del repartidor

### 6.1 Servicio base

```js
// src/services/gps.js
export function startWatchingPosition(onPosition, onError) {
  if (!navigator.geolocation) return null;
  return navigator.geolocation.watchPosition(
    (pos) => onPosition({
      lat: pos.coords.latitude,
      lng: pos.coords.longitude,
      heading: pos.coords.heading,
    }),
    onError,
    { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
  );
}

export function stopWatchingPosition(watchId) {
  if (watchId !== null && navigator.geolocation) {
    navigator.geolocation.clearWatch(watchId);
  }
}
```

### 6.2 Hook useGps

```js
// src/hooks/useGps.js
export function useGps(onPosition, active) {
  const watchIdRef = useRef(null);

  useEffect(() => {
    if (!active) {
      if (watchIdRef.current !== null) {
        stopWatchingPosition(watchIdRef.current);
        watchIdRef.current = null;
      }
      return;
    }
    const watchId = startWatchingPosition(
      (pos) => { if (onPosition) onPosition(pos); },
      () => {}
    );
    watchIdRef.current = watchId;
    return () => {
      if (watchIdRef.current !== null) {
        stopWatchingPosition(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [active, onPosition]);
}
```

El GPS se activa SOLO cuando hay una entrega activa (página ActiveDeliveryPage) y se desactiva al salir.

---

## 7. Flujo completo de la app

### Pantalla 1: Login (`/`)

1. El usuario ingresa su ID de repartidor (seleccionando de la lista o escribiéndolo)
2. Al hacer clic en "Ingresar":
   - Se guarda `repartidor_id` en localStorage
   - Se llama a `GET /api/logistica/repartidores/me` para obtener nombre y estado
   - Se guardan `repartidor_nombre` y `repartidor_estado` en localStorage
   - Se navega a `/feed`

```js
const handleSubmit = async (e) => {
  e.preventDefault();
  localStorage.setItem('repartidor_id', repartidorId.trim());
  try {
    const perfil = await api.get('/api/logistica/repartidores/me');
    localStorage.setItem('repartidor_nombre', perfil.nombre || perfil.name || 'Repartidor');
    localStorage.setItem('repartidor_estado', perfil.estado || perfil.status || 'desconocido');
    navigate('/feed');
  } catch (err) {
    // Si falla la API, se asignan valores por defecto
    localStorage.setItem('repartidor_nombre', 'Repartidor');
    localStorage.setItem('repartidor_estado', 'desconocido');
  }
};
```

### Pantalla 2: Feed de pedidos (`/feed`)

1. Al montar el componente:
   - Se obtiene perfil actualizado via `GET /api/logistica/repartidores/me`
   - Si el estado no es `disponible` o `activo`, se llama a `PATCH /api/logistica/repartidores/me/estado` con `{ estado: "disponible" }`
   - Se carga el feed con `GET /api/logistica/feed/disponibles`
   - Se conecta WebSocket y se emite `feed:subscribe`

2. Cada tarjeta de pedido (`FeedOrderCard`) muestra:
   - Nombre del negocio, tarifa, método de pago, distancia
   - Botón "Ver detalles" → modal con preview (`GET /feed/:id/preview`)
   - Botón "Aceptar" → `POST /api/logistica/asignaciones`

3. Al aceptar, se navega a `/active`

### Pantalla 3: Entrega activa (`/active`)

1. Se obtienen detalles con `GET /api/logistica/entregas/:id/detalles`
2. Se activa el GPS y se envía ubicación cada 5 segundos vía WebSocket
3. Se muestran: mapa con origen/destino, información del pedido, botones de acción
4. Botones según el estado:
   - `asignada` → "Marcar Recogido" → `PATCH /entregas/:id/recogida`
   - `en_ruta` → "Marcar Entregado" → `PATCH /entregas/:id/entregada`
5. Al entregar, se redirige al Feed

### Layout persistente

El `Layout` se mantiene montado mientras el usuario esté autenticado. Muestra:
- **TopAppBar**: nombre del repartidor, ID, estado (🟢 Disponible / 🔴 Inactivo)
- **BottomNav**: tabs "Pedidos" y "Activo" con indicador visual de pestaña activa

El WebSocket se limpia al desmontar el Layout (logout):

```js
export function useDisconnectSocket() {
  useEffect(() => {
    return () => { disconnectSocket(); };
  }, []);
}
```

---

## 8. Problemas conocidos y soluciones

### 8.1 `PATCH /feed/:id/aceptar` devuelve 409

**Error:** `"Repartidor no disponible en Administracion"`

**Causa:** El endpoint valida contra un servicio externo "Administración" que actualmente no tiene repartidores registrados como disponibles. `GET /repartidores/disponibles` retorna 0.

**Solución:** Usar `POST /api/logistica/asignaciones` con `{ entrega_id, repartidor_id }`.

### 8.2 WebSocket se reconecta al navegar entre páginas

**Solución:** Socket singleton en `services/socket.js`. Solo se desconecta al hacer logout.

### 8.3 La API devuelve `tarifa_ofrecida: "0.00"`

**Solución:** En `config.js` se define una tarifa mínima (`TARIFA_MINIMA = 15.00`) que se usa cuando el valor es 0:

```js
export function formatTarifa(valor) {
  const num = Number(valor);
  return num > 0 ? num : TARIFA_MINIMA;
}
```

### 8.4 React Router Future Flags

Para evitar warnings de React Router v7:

```js
<BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
```

---

## 9. Resumen de endpoints

### Repartidores

| Método | Endpoint | Uso |
|---|---|---|
| GET | `/api/logistica/repartidores/me` | Perfil del repartidor |
| PATCH | `/api/logistica/repartidores/me/estado` | Cambiar estado (disponible/inactivo) |
| PATCH | `/api/logistica/repartidores/me/ubicacion` | Enviar ubicación (REST fallback) |
| GET | `/api/logistica/repartidores/disponibles` | Listar repartidores disponibles (solo consulta) |

### Feed

| Método | Endpoint | Uso |
|---|---|---|
| GET | `/api/logistica/feed/disponibles` | Pedidos disponibles |
| GET | `/api/logistica/feed/:id/preview` | Preview de pedido |
| ~~PATCH~~ | ~~`/api/logistica/feed/:id/aceptar`~~ | ~~Aceptar pedido~~ (no funcional, ver sección 8) |

### Asignaciones (reemplazo de aceptar)

| Método | Endpoint | Uso |
|---|---|---|
| POST | `/api/logistica/asignaciones` | Asignar repartidor a entrega |
| GET | `/api/logistica/asignaciones/entrega/:id` | Ver asignación de una entrega |
| GET | `/api/logistica/asignaciones/repartidor/:id` | Ver entregas asignadas a un repartidor |

### Entregas

| Método | Endpoint | Uso |
|---|---|---|
| GET | `/api/logistica/entregas/:id/detalles` | Detalles completos de la entrega |
| PATCH | `/api/logistica/entregas/:id/recogida` | Marcar como recogida |
| PATCH | `/api/logistica/entregas/:id/entregada` | Marcar como entregada |
| GET | `/api/logistica/entregas/:id/historial` | Historial de estados |

### WebSocket

| URL | Auth |
|---|---|
| `wss://modulo-logistica.fly.dev` | `{ token: repartidorId, type: 'courier' }` |

**Eventos salientes (UI → Servidor):** `feed:subscribe`, `location:update`, `tracking:unsubscribe`

**Eventos entrantes (Servidor → UI):** `feed:new_order`, `feed:order_removed`, `order:status`

---

> **Nota para el equipo:** La colección de Postman `MASTER-LOGISTICA.postman_collection.json` contiene todas las rutas declaradas en el backend. Úsenla como referencia complementaria a esta guía.
