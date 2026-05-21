import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useSocket } from '../hooks/useSocket';
import FeedOrderCard from '../components/FeedOrderCard';
import { colors, spacing, typography, radius } from '../design';

export default function FeedPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const repartidorId = localStorage.getItem('repartidor_id');
  const socket = useSocket(repartidorId);

  // Obtener perfil y asegurar disponibilidad al montar
  useEffect(() => {
    (async () => {
      try {
        const perfil = await api.get('/api/logistica/repartidores/me');
        localStorage.setItem('repartidor_nombre', perfil.nombre || perfil.name || 'Repartidor');
        localStorage.setItem('repartidor_estado', perfil.estado || perfil.status || 'desconocido');
        if (perfil.estado !== 'disponible' && perfil.estado !== 'activo') {
          await api.patch('/api/logistica/repartidores/me/estado', { estado: 'disponible' });
          localStorage.setItem('repartidor_estado', 'disponible');
        }
      } catch (e) {
        console.warn('No se pudo verificar disponibilidad:', e.message);
      }
    })();
  }, []);

  const fetchFeed = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.get('/api/logistica/feed/disponibles');
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFeed();
  }, [fetchFeed]);

  useEffect(() => {
    if (!socket?.connected) return;

    socket.emit('feed:subscribe');

    socket.on('feed:new_order', (order) => {
      setOrders((prev) => {
        if (prev.some((o) => o.id_entrega === order.id_entrega)) return prev;
        return [order, ...prev];
      });
    });

    socket.on('feed:order_removed', ({ entrega_id }) => {
      setOrders((prev) => prev.filter((o) => o.id_entrega !== entrega_id));
    });

    return () => {
      socket.emit('tracking:unsubscribe');
      socket.off('feed:new_order');
      socket.off('feed:order_removed');
    };
  }, [socket]);

  const handleAccept = (entregaId) => {
    localStorage.setItem('active_entrega_id', entregaId);
    navigate('/active');
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: spacing.md }}>
        <div>
          <h2 style={{ ...typography.headlineLgMobile, margin: 0, color: colors.primary }}>
            Pedidos disponibles
          </h2>
          <p style={{ ...typography.bodyMd, margin: '4px 0 0', color: colors.onSurfaceVariant }}>
            Revisa las entregas cercanas a tu zona
          </p>
        </div>
        <div style={{
          background: `${colors.secondaryContainer}40`, padding: '4px 12px',
          borderRadius: radius.full, display: 'flex', alignItems: 'center', gap: 4,
        }}>
          <span className="material-symbols-outlined" style={{ fontSize: 18, color: colors.secondary }}>near_me</span>
          <span style={{ ...typography.labelMd, color: colors.onSecondaryContainer }}>En línea</span>
        </div>
      </div>

      {error ? (
        <div style={{ textAlign: 'center', padding: 40 }}>
          <p style={{ color: colors.error, ...typography.bodyMd }}>Error: {error}</p>
          <button onClick={fetchFeed} style={{
            marginTop: spacing.md, padding: '10px 24px', border: 'none',
            borderRadius: radius.lg, background: colors.primary, color: colors.onPrimary,
            cursor: 'pointer', ...typography.headlineSm,
          }}>
            Reintentar
          </button>
        </div>
      ) : loading ? (
        <div style={{ textAlign: 'center', padding: 40 }}>
          <p style={{ ...typography.bodyMd, color: colors.onSurfaceVariant }}>Cargando pedidos...</p>
        </div>
      ) : orders.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 40 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 48, color: colors.outlineVariant }}>inbox</span>
          <p style={{ ...typography.bodyMd, color: colors.onSurfaceVariant, marginTop: spacing.md }}>
            No hay pedidos disponibles. Espera nuevos pedidos...
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}>
          {orders.map((order) => (
            <FeedOrderCard
              key={order.id_entrega}
              order={order}
              onAccept={handleAccept}
            />
          ))}
        </div>
      )}
    </div>
  );
}
