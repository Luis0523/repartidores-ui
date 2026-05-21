import { useEffect, useState } from 'react';
import { connectSocket, disconnectSocket } from '../services/socket';

export function useSocket(repartidorId) {
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    if (!repartidorId) {
      setSocket(null);
      return;
    }
    const s = connectSocket(repartidorId);

    const onConnect = () => setSocket(s);
    const onDisconnect = () => setSocket(null);

    s.on('connect', onConnect);
    s.on('disconnect', onDisconnect);

    if (s.connected) setSocket(s);

    return () => {
      s.off('connect', onConnect);
      s.off('disconnect', onDisconnect);
      setSocket(null);
    };
  }, [repartidorId]);

  return socket;
}

export function useDisconnectSocket() {
  useEffect(() => {
    return () => {
      disconnectSocket();
    };
  }, []);
}
