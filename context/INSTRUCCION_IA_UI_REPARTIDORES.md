# Instrucciones para crear UI de Repartidores (Pruebas)

Crea una aplicación React para repartidores que consuma el módulo de Logística. Debe ser funcional para pruebas, con WebSocket en tiempo real y GPS del navegador.

---

## Tecnología

- React 18+ con Vite
- React Router v6
- Socket.IO Client (para WebSocket)
- CSS plano o Tailwind (lo que domines, simple)
- Sin TypeScript (opcional si prefieres)

---

## Estructura del proyecto

```
src/
├── services/
│   ├── api.js              # Axios/fetch con baseURL y headers simulados
│   ├── socket.js            # Conexión Socket.IO singleton
│   └── gps.js               # Geolocalización del navegador
├── pages/
│   ├── LoginPage.jsx        # Input para ID de repartidor (simulado)
│   ├── FeedPage.jsx         # Lista de pedidos disponibles
│   ├── ActiveDeliveryPage.jsx  # Pedido activo (mapa + acciones)
│   └── HistoryPage.jsx      # Historial (opcional)
├── components/
│   ├── FeedOrderCard.jsx    # Tarjeta de pedido en el feed
│   ├── ActiveOrderPanel.jsx # Panel de pedido activo
│   ├── MapView.jsx          # Mapa (Leaflet simple o Google Maps)
│   ├── StatusBadge.jsx      # Badge de estado
│   └── Layout.jsx           # Layout con nav inferior
├── hooks/
│   ├── useSocket.js         # Hook para conectar/desconectar WS
│   └── useGps.js            # Hook para obtener GPS del navegador
├── App.jsx
└── main.jsx
```

---

## Endpoints REST (base: `https://modulo-logistica.fly.dev`)

Headers simulados (la API usa mock auth):
```
x-user-id: <ID_DEL_REPARTIDOR>
x-user-role: repartidor
```

| Método | Endpoint | Uso |
|---|---|---|
| GET | `/api/logistica/repartidores/disponibles` | Lista repartidores disponibles (solo consulta) |
| GET | `/api/logistica/repartidores/me` | Perfil del repartidor |
| PATCH | `/api/logistica/repartidores/me/estado` | Cambiar estado (disponible/inactivo) |
| PATCH | `/api/logistica/repartidores/me/ubicacion` | Enviar ubicación (fallback REST) |
| GET | `/api/logistica/feed/disponibles` | Feed de pedidos disponibles |
| GET | `/api/logistica/feed/:id/preview` | Preview de un pedido |
| PATCH | `/api/logistica/feed/:id/aceptar` | Aceptar pedido |
| GET | `/api/logistica/entregas/:id/detalles` | Detalles completos post-asignación |
| PATCH | `/api/logistica/entregas/:id/recogida` | Marcar recogido |
| PATCH | `/api/logistica/entregas/:id/entregada` | Marcar entregado |
| GET | `/api/logistica/entregas/:id/historial` | Historial de estados |

---

## WebSocket (Socket.IO)

**URL:** `wss://modulo-logistica.fly.dev`
**Auth:**
```js
const socket = io('wss://modulo-logistica.fly.dev', {
  auth: { token: String(repartidorId), type: 'courier' }
});
```

### Eventos que emite la UI al servidor

| Evento | Payload | Cuándo |
|---|---|---|
| `feed:subscribe` | — | Al conectar o entrar al feed |
| `location:update` | `{ lat, lng, heading, entrega_id }` | Cada 5 segundos con GPS |
| `tracking:unsubscribe` | — | Al salir del feed |

### Eventos que recibe la UI del servidor

| Evento | Payload | Qué hacer |
|---|---|---|
| `feed:new_order` | `{ id_entrega, monto_cobrar, tarifa_ofrecida, metodo_pago, distancia_estimada_km, negocio_nombre, categoria_id, created_at }` | Agregar tarjeta al feed |
| `feed:order_removed` | `{ entrega_id, motivo }` | Remover tarjeta del feed |
| `order:status` | `{ entrega_id, estado_anterior, estado_nuevo, repartidor_id, comentario, timestamp }` | Actualizar estado si es tu entrega activa |

---

## GPS del navegador

Usar `navigator.geolocation.watchPosition`:

```js
// hook useGps.js
const useGps = (onPosition) => {
  useEffect(() => {
    if (!navigator.geolocation) return;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => onPosition({
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        heading: pos.coords.heading
      }),
      (err) => console.warn('GPS error:', err.message),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);
};
```

Cada vez que `watchPosition` da una coordenada, emitir `location:update` por WebSocket.

---

## Flujo de la app

### LoginPage
- Input para ingresar ID de repartidor (ej: 101)
- Botón "Ingresar" → guarda en localStorage, redirige a FeedPage

### FeedPage
1. Al montar: conectar WS + emitir `feed:subscribe`
2. Cargar feed inicial con `GET /api/logistica/feed/disponibles`
3. Escuchar `feed:new_order` → agregar al listado
4. Escuchar `feed:order_removed` → remover del listado
5. Cada tarjeta (`FeedOrderCard`) muestra:
   - Nombre del negocio, tarifa, método de pago, distancia
   - Botón "Ver detalles" → modal con preview (GET preview)
   - Botón "Aceptar" → PATCH /feed/:id/aceptar
6. Al aceptar: redirigir a ActiveDeliveryPage

### ActiveDeliveryPage
1. Mostrar datos completos del pedido (GET /entregas/:id/detalles)
2. Iniciar envío de GPS (location:update cada 5s con entrega_id)
3. Escuchar `order:status` para actualizar visualmente
4. Botones de acción según estado actual:
   - `asignada` → "Marcar Recogido" (PATCH /entregas/:id/recogida)
   - `en_ruta` → "Marcar Entregado" (PATCH /entregas/:id/entregada)
5. Mapa con origen y destino (usar Leaflet + OpenStreetMap, sin API key)
6. Al entregar: redirigir a FeedPage

---

## Mapa (Leaflet)

```bash
npm install leaflet react-leaflet
```

```jsx
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

<MapContainer center={[origen_lat, origen_lng]} zoom={14}>
  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
  <Marker position={[origen_lat, origen_lng]}>
    <Popup>Origen: {negocio_nombre}</Popup>
  </Marker>
  <Marker position={[destino_lat, destino_lng]}>
    <Popup>Destino: {direccion_entrega}</Popup>
  </Marker>
</MapContainer>
```

---

## Datos de prueba

Repartidores mock que existen en la API:

| ID | Nombre |
|---|---|
| 101 | Juan Pérez (disponible) |
| 102 | María García |
| 103 | Carlos López |

Usar `x-user-id: 101` y `x-user-role: repartidor` como headers simulados en todas las llamadas REST.

---

## Instrucciones finales

1. No uses TypeScript
2. No hagas testing unitario
3. La app debe correr con `npm install && npm run dev`
4. Todo en un solo proyecto (no monorepo)
5. Prioriza que funcione > que se vea bonito
6. Lee el archivo `context/WEBSOCKET_UI_INTEGRACION.md` para más detalles de los eventos WS
7. Si usas la colección Postman de Logistica está en `context/postman/restaurantes/RESTAURANTES-A-LOGISTICA-CREAR-SEGUIMIENTO.postman_collection.json`

---

## Resumen de archivos a crear

```
courier-test-ui/
├── index.html
├── package.json
├── vite.config.js
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── services/
    │   ├── api.js
    │   ├── socket.js
    │   └── gps.js
    ├── hooks/
    │   ├── useSocket.js
    │   └── useGps.js
    ├── pages/
    │   ├── LoginPage.jsx
    │   ├── FeedPage.jsx
    │   └── ActiveDeliveryPage.jsx
    └── components/
        ├── Layout.jsx
        ├── FeedOrderCard.jsx
        ├── ActiveOrderPanel.jsx
        ├── MapView.jsx
        └── StatusBadge.jsx
```

Crea toda la app completa y funcional. No dejes placeholders ni "TODO". Cada componente debe estar implementado.
