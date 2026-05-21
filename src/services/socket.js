import { io } from 'socket.io-client';

const SOCKET_URL = 'wss://modulo-logistica.fly.dev';

let socket = null;

export function connectSocket(repartidorId) {
  if (socket?.connected) return socket;
  socket = io(SOCKET_URL, {
    auth: { token: String(repartidorId), type: 'courier' },
    transports: ['websocket'],
  });
  return socket;
}

export function getSocket() {
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
