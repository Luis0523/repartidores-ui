import { useState } from 'react';
import api from '../services/api';
import StatusBadge from './StatusBadge';
import { formatTarifa } from '../config';
import { colors, spacing, typography, radius } from '../design';

export default function ActiveOrderPanel({ delivery, onStatusChange }) {
  const [loading, setLoading] = useState(null);
  const [statusHistory, setStatusHistory] = useState(null);
  const [showHistory, setShowHistory] = useState(false);

  const handleAction = async (action) => {
    setLoading(action);
    try {
      const endpoint =
        action === 'recogida'
          ? `/api/logistica/entregas/${delivery.id_entrega}/recogida`
          : `/api/logistica/entregas/${delivery.id_entrega}/entregada`;
      await api.patch(endpoint);
      onStatusChange(delivery.id_entrega, action === 'recogida' ? 'en_ruta' : 'entregada');
    } catch (err) {
      alert('Error: ' + err.message);
    } finally {
      setLoading(null);
    }
  };

  const handleHistory = async () => {
    try {
      const data = await api.get(`/api/logistica/entregas/${delivery.id_entrega}/historial`);
      setStatusHistory(data);
      setShowHistory(true);
    } catch (err) {
      alert('Error al obtener historial: ' + err.message);
    }
  };

  const isAsignada = delivery.estado_entrega === 'asignada';
  const isEnRuta = delivery.estado_entrega === 'en_ruta';
  const isTerminal = delivery.estado_entrega === 'entregada' || delivery.estado_entrega === 'cancelada';

  return (
    <>
      <div style={{
        background: colors.surfaceLowest, borderRadius: radius.xl,
        border: `1px solid ${colors.outlineVariant}30`, padding: spacing.md,
        boxShadow: '0 4px 12px rgba(0,0,0,0.04)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.md }}>
          <div>
            <h3 style={{ ...typography.headlineSm, margin: 0, color: colors.primary }}>
              {delivery.negocio_nombre || 'Pedido activo'}
            </h3>
            <p style={{ ...typography.bodyMd, margin: '4px 0 0', color: colors.onSurfaceVariant, display: 'flex', alignItems: 'center', gap: 4 }}>
              <span className="material-symbols-outlined" style={{ fontSize: 14, fontVariationSettings: "'FILL' 1" }}>location_on</span>
              {delivery.direccion_entrega || 'N/A'}
            </p>
          </div>
          <StatusBadge status={delivery.estado_entrega} />
        </div>

        <div style={{
          display: 'grid', gridTemplateColumns: '1fr 1fr', gap: spacing.md,
          padding: `${spacing.md} 0`, borderTop: `1px solid ${colors.outlineVariant}`,
          borderBottom: `1px solid ${colors.outlineVariant}`,
        }}>
          <div>
            <p style={{ ...typography.labelMd, color: colors.onSurfaceVariant, margin: 0, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Tarifa</p>
            <p style={{ ...typography.headlineSm, margin: 0, color: colors.secondary }}>${formatTarifa(delivery.tarifa_ofrecida).toFixed(2)}</p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <p style={{ ...typography.labelMd, color: colors.onSurfaceVariant, margin: 0, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Monto a cobrar</p>
            <p style={{ ...typography.headlineSm, margin: 0, color: colors.primary }}>${Number(delivery.monto_cobrar || 0).toFixed(2)}</p>
          </div>
        </div>

        <div style={{ marginTop: spacing.md, display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
          {delivery.cliente_nombre && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 40, height: 40, borderRadius: radius.full, background: colors.primaryContainer, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span className="material-symbols-outlined" style={{ color: colors.onPrimaryContainer }}>person</span>
                </div>
                <div>
                  <p style={{ ...typography.labelMd, color: colors.onSurfaceVariant, textTransform: 'uppercase', letterSpacing: '0.04em', margin: 0 }}>Cliente</p>
                  <p style={{ ...typography.bodyLg, margin: 0 }}>{delivery.cliente_nombre}</p>
                </div>
              </div>
              {delivery.cliente_telefono && (
                <a href={`tel:${delivery.cliente_telefono}`} style={{
                  width: 40, height: 40, borderRadius: radius.full, border: `1px solid ${colors.outline}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none',
                  color: colors.secondary,
                }}>
                  <span className="material-symbols-outlined">phone</span>
                </a>
              )}
            </div>
          )}

          {delivery.referencia_direccion && (
            <div style={{ background: colors.surfaceLow, padding: spacing.sm, borderRadius: radius.lg, display: 'flex', gap: 8 }}>
              <span className="material-symbols-outlined" style={{ color: colors.primaryFixedDim }}>info</span>
              <div>
                <p style={{ ...typography.labelMd, color: colors.onSurfaceVariant, margin: 0, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Referencia</p>
                <p style={{ ...typography.bodyMd, margin: 0, fontStyle: 'italic' }}>{delivery.referencia_direccion}</p>
              </div>
            </div>
          )}

          {delivery.instrucciones_entrega && (
            <div style={{ background: colors.surfaceLow, padding: spacing.sm, borderRadius: radius.lg, display: 'flex', gap: 8 }}>
              <span className="material-symbols-outlined" style={{ color: colors.primaryFixedDim }}>info</span>
              <div>
                <p style={{ ...typography.labelMd, color: colors.onSurfaceVariant, margin: 0, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Instrucciones</p>
                <p style={{ ...typography.bodyMd, margin: 0, fontStyle: 'italic' }}>{delivery.instrucciones_entrega}</p>
              </div>
            </div>
          )}
        </div>

        <div style={{ marginTop: spacing.md, display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
          {isAsignada && (
            <button
              onClick={() => handleAction('recogida')}
              disabled={loading}
              style={{
                width: '100%', height: 56, border: 'none', borderRadius: radius.xl,
                background: '#3b82f6', color: '#fff', ...typography.headlineSm,
                cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1,
                boxShadow: '0 4px 16px rgba(59,130,246,0.4)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                transition: 'all 0.2s',
              }}
            >
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
              {loading === 'recogida' ? 'Procesando...' : 'Marcar Recogido'}
            </button>
          )}
          {isEnRuta && (
            <button
              onClick={() => handleAction('entregada')}
              disabled={loading}
              style={{
                width: '100%', height: 56, border: 'none', borderRadius: radius.xl,
                background: colors.secondary, color: colors.onSecondary, ...typography.headlineSm,
                cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1,
                boxShadow: '0 4px 16px rgba(0,110,34,0.4)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                transition: 'all 0.2s',
              }}
            >
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
              {loading === 'entregada' ? 'Procesando...' : 'Marcar Entregado'}
            </button>
          )}
          {!isTerminal && (
            <button
              onClick={handleHistory}
              style={{
                width: '100%', height: 48, border: `1px solid ${colors.outlineVariant}`,
                background: colors.surfaceLowest, color: colors.onSurfaceVariant,
                borderRadius: radius.xl, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                ...typography.headlineSm, transition: 'all 0.2s',
              }}
            >
              <span className="material-symbols-outlined">history</span>
              Historial
            </button>
          )}
          {isTerminal && (
            <p style={{ ...typography.bodyMd, color: colors.onSurfaceVariant, textAlign: 'center', margin: 0 }}>
              Entrega {delivery.estado_entrega === 'entregada' ? 'completada' : 'cancelada'}
            </p>
          )}
        </div>
      </div>

      {showHistory && statusHistory && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 1000,
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: spacing.mobile,
            background: 'rgba(0,46,33,0.4)', backdropFilter: 'blur(4px)',
          }}
          onClick={() => setShowHistory(false)}
        >
          <div
            style={{
              background: colors.surfaceLowest, borderRadius: radius.xl,
              padding: spacing.md, maxWidth: 400, width: '100%',
              maxHeight: '80vh', overflow: 'auto',
              border: `1px solid ${colors.outlineVariant}`,
              boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ ...typography.headlineMd, margin: '0 0 12px', color: colors.primary }}>
              Historial de estados
            </h3>
            {Array.isArray(statusHistory) && statusHistory.length > 0 ? (
              statusHistory.map((item, i) => (
                <div key={i} style={{
                  padding: '12px 0', display: 'flex', alignItems: 'center', gap: 8,
                  borderBottom: i < statusHistory.length - 1 ? `1px solid ${colors.outlineVariant}30` : 'none',
                }}>
                  <StatusBadge status={item.estado_nuevo || item.estado} />
                  {(item.created_at || item.timestamp) && (
                    <span style={{ ...typography.bodyMd, color: colors.onSurfaceVariant, marginLeft: 'auto', whiteSpace: 'nowrap' }}>
                      {new Date(item.created_at || item.timestamp).toLocaleString('es', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  )}
                </div>
              ))
            ) : (
              <p style={{ ...typography.bodyMd, color: colors.onSurfaceVariant }}>Sin historial disponible</p>
            )}
            <button
              onClick={() => setShowHistory(false)}
              style={{
                width: '100%', height: 48, border: 'none', borderRadius: radius.xl,
                background: colors.primary, color: colors.onPrimary, ...typography.headlineSm,
                cursor: 'pointer', marginTop: spacing.md,
              }}
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </>
  );
}
