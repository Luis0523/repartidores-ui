import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useSocket } from '../hooks/useSocket';
import { useGps } from '../hooks/useGps';
import ActiveOrderPanel from '../components/ActiveOrderPanel';
import MapView from '../components/MapView';
import { colors, spacing, typography } from '../design';

export default function ActiveDeliveryPage() {
  const [delivery, setDelivery] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const repartidorId = localStorage.getItem('repartidor_id');
  const entregaId = localStorage.getItem('active_entrega_id');
  const socket = useSocket(repartidorId);
  const locationRef = useRef(null);
  const initialRedirectDone = useRef(false);

  const fetchDelivery = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.get(`/api/logistica/entregas/${entregaId}/detalles`);
      setDelivery(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [entregaId]);

  useEffect(() => {
    if (!entregaId) {
      if (!initialRedirectDone.current) {
        initialRedirectDone.current = true;
        navigate('/feed');
      }
      return;
    }
    fetchDelivery();
  }, [fetchDelivery, entregaId, navigate]);

  useEffect(() => {
    if (!entregaId || !socket?.connected) return;

    socket.on('order:status', (data) => {
      if (data.entrega_id === entregaId) {
        setDelivery((prev) =>
          prev ? { ...prev, estado_entrega: data.estado_nuevo } : prev
        );
      }
    });

    return () => {
      socket.off('order:status');
    };
  }, [entregaId, socket]);

  const handlePosition = useCallback(
    (pos) => {
      locationRef.current = pos;
      if (socket?.connected && entregaId) {
        socket.emit('location:update', {
          lat: pos.lat,
          lng: pos.lng,
          heading: pos.heading,
          entrega_id: entregaId,
        });
      }
    },
    [socket, entregaId]
  );

  useGps(handlePosition, !!entregaId && !!delivery && delivery.estado_entrega !== 'entregada');

  const handleStatusChange = async (id, newStatus) => {
    setDelivery((prev) => (prev ? { ...prev, estado_entrega: newStatus } : prev));
    if (newStatus === 'entregada') {
      localStorage.removeItem('active_entrega_id');
      setTimeout(() => navigate('/feed'), 1500);
    }
  };

  if (!entregaId) return null;

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 40 }}>
        <p style={{ ...typography.bodyMd, color: colors.onSurfaceVariant }}>Cargando entrega...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ textAlign: 'center', padding: 40 }}>
        <p style={{ color: colors.error, ...typography.bodyMd }}>Error: {error}</p>
        <button onClick={fetchDelivery} style={{
          marginTop: spacing.md, padding: '10px 24px', border: 'none',
          borderRadius: 8, background: colors.primary, color: colors.onPrimary,
          cursor: 'pointer', ...typography.headlineSm,
        }}>
          Reintentar
        </button>
      </div>
    );
  }

  if (!delivery) return null;

  const origin =
    delivery.origen_lat && delivery.origen_lng
      ? [Number(delivery.origen_lat), Number(delivery.origen_lng)]
      : null;
  const destination =
    delivery.destino_lat && delivery.destino_lng
      ? [Number(delivery.destino_lat), Number(delivery.destino_lng)]
      : null;

  return (
    <div>
      <div style={{ marginBottom: spacing.md, marginLeft: -16, marginRight: -16, marginTop: -24 }}>
        <div style={{ height: 250, position: 'relative', overflow: 'hidden' }}>
          <MapView
            origin={origin}
            destination={destination}
            originLabel={delivery.negocio_nombre || 'Origen'}
            destinationLabel={delivery.direccion_entrega || 'Destino'}
          />
          <div style={{
            position: 'absolute', bottom: 16, left: 16, zIndex: 10,
          }}>
            <h2 style={{ ...typography.headlineLgMobile, margin: 0, color: '#fff', textShadow: '0 2px 8px rgba(0,0,0,0.4)' }}>
              Entrega activa
            </h2>
          </div>
        </div>
      </div>
      <ActiveOrderPanel delivery={delivery} onStatusChange={handleStatusChange} />
    </div>
  );
}
