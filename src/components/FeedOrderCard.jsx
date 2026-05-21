import { useState } from 'react';
import api from '../services/api';
import { formatTarifa } from '../config';
import { colors, spacing, typography, radius } from '../design';

export default function FeedOrderCard({ order, onAccept }) {
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState(null);
  const [showPreview, setShowPreview] = useState(false);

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

  const handlePreview = async () => {
    try {
      const data = await api.get(`/api/logistica/feed/${order.id_entrega}/preview`);
      setPreview(data);
      setShowPreview(true);
    } catch (err) {
      alert('Error al obtener preview: ' + err.message);
    }
  };

  const metodoPagoLabel =
    order.metodo_pago === 'CASH' || order.metodo_pago === 'efectivo'
      ? 'Efectivo'
      : order.metodo_pago === 'tarjeta'
      ? 'Prepago (Tarjeta)'
      : order.metodo_pago || 'N/A';

  const metodoPagoIcon =
    order.metodo_pago === 'CASH' || order.metodo_pago === 'efectivo' ? 'payments' : 'credit_card';

  return (
    <>
      <div style={{
        background: colors.surfaceLowest, borderRadius: radius.xl,
        border: `1px solid ${colors.outlineVariant}30`,
        padding: spacing.md, position: 'relative', overflow: 'hidden',
        transition: 'transform 0.2s, box-shadow 0.2s',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h3 style={{ ...typography.headlineSm, margin: 0, color: colors.onSurface }}>
              {order.negocio_nombre || 'Negocio'}
            </h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
              <span className="material-symbols-outlined" style={{ fontSize: 16, color: colors.outline }}>{metodoPagoIcon}</span>
              <span style={{ ...typography.bodyMd, color: colors.onSurfaceVariant }}>{metodoPagoLabel}</span>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ ...typography.headlineMd, color: colors.secondary }}>
              ${formatTarifa(order.tarifa_ofrecida).toFixed(2)}
            </div>
            {order.distancia_estimada_km && (
              <div style={{ ...typography.labelMd, color: colors.onSurfaceVariant, opacity: 0.7, marginTop: 2 }}>
                Tarifa fija
              </div>
            )}
          </div>
        </div>

        <div style={{ marginTop: spacing.sm, display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
          {order.distancia_estimada_km && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, ...typography.bodyMd, color: colors.onSurfaceVariant }}>
              <span className="material-symbols-outlined" style={{ fontSize: 20, color: colors.primaryContainer }}>location_on</span>
              <span style={{ ...typography.bodyMd, color: colors.onSurfaceVariant }}>{Number(order.distancia_estimada_km).toFixed(1)} km</span>
            </div>
          )}
        </div>

        <div style={{ marginTop: spacing.md, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: spacing.sm }}>
          <button
            onClick={handlePreview}
            style={{
              height: 48, border: `2px solid ${colors.primary}`, background: 'transparent',
              color: colors.primary, ...typography.headlineSm, borderRadius: radius.lg,
              cursor: 'pointer', transition: 'background 0.2s',
            }}
          >
            Ver detalles
          </button>
          <button
            onClick={handleAccept}
            disabled={loading}
            style={{
              height: 48, border: 'none', background: colors.secondary, color: colors.onSecondary,
              ...typography.headlineSm, borderRadius: radius.lg,
              cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1,
              boxShadow: '0 4px 12px rgba(0,110,34,0.3)',
              transition: 'all 0.2s',
            }}
          >
            {loading ? 'Aceptando...' : 'Aceptar'}
          </button>
        </div>
      </div>

      {showPreview && preview && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 1000,
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: spacing.mobile,
            background: 'rgba(0,46,33,0.4)', backdropFilter: 'blur(4px)',
          }}
          onClick={() => setShowPreview(false)}
        >
          <div
            style={{
              background: colors.surfaceLowest, borderRadius: radius.xl,
              width: '100%', maxWidth: 400, maxHeight: '85vh', overflow: 'auto',
              boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
              border: `1px solid ${colors.outlineVariant}`,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{
              padding: spacing.md, borderBottom: `1px solid ${colors.outlineVariant}30`,
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <h2 style={{ ...typography.headlineLgMobile, margin: 0, color: colors.primary }}>
                Detalles del pedido
              </h2>
              <span className="material-symbols-outlined"
                onClick={() => setShowPreview(false)}
                style={{ cursor: 'pointer', color: colors.onSurfaceVariant }}
              >close</span>
            </div>

            <div style={{ padding: spacing.md, display: 'flex', flexDirection: 'column', gap: spacing.md }}>
              <div style={{ background: colors.surfaceLow, padding: spacing.md, borderRadius: radius.lg, display: 'flex', gap: 12, alignItems: 'center' }}>
                <div style={{ width: 40, height: 40, borderRadius: radius.lg, background: colors.primary, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span className="material-symbols-outlined" style={{ color: colors.onPrimary }}>restaurant</span>
                </div>
                <div>
                  <p style={{ ...typography.labelMd, color: colors.onSurfaceVariant, textTransform: 'uppercase', letterSpacing: '0.04em', margin: 0 }}>Negocio</p>
                  <p style={{ ...typography.headlineSm, margin: 0 }}>{preview.negocio_nombre || order.negocio_nombre}</p>
                </div>
              </div>

              {preview.direccion_entrega && (
                <div style={{ background: colors.surfaceLow, padding: spacing.md, borderRadius: radius.lg, display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <div style={{ width: 40, height: 40, borderRadius: radius.lg, background: colors.secondary, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <span className="material-symbols-outlined" style={{ color: colors.onSecondary }}>home_pin</span>
                  </div>
                  <div>
                    <p style={{ ...typography.labelMd, color: colors.onSurfaceVariant, textTransform: 'uppercase', letterSpacing: '0.04em', margin: 0 }}>Dirección entrega</p>
                    <p style={{ ...typography.bodyLg, margin: 0, fontWeight: 600 }}>{preview.direccion_entrega}</p>
                  </div>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: spacing.sm }}>
                <div style={{ background: colors.surfaceLow, padding: spacing.md, borderRadius: radius.lg }}>
                  <p style={{ ...typography.labelMd, color: colors.onSurfaceVariant, textTransform: 'uppercase', letterSpacing: '0.04em', margin: 0 }}>Monto</p>
                  <p style={{ ...typography.headlineSm, margin: 0, color: colors.onSurface }}>${Number(preview.monto_cobrar || 0).toFixed(2)}</p>
                </div>
                <div style={{ background: colors.secondaryContainer, padding: spacing.md, borderRadius: radius.lg }}>
                  <p style={{ ...typography.labelMd, color: colors.onSecondaryContainer, textTransform: 'uppercase', letterSpacing: '0.04em', margin: 0 }}>Tarifa</p>
                  <p style={{ ...typography.headlineSm, margin: 0, color: colors.secondary, fontWeight: 800 }}>${formatTarifa(preview.tarifa_ofrecida || order.tarifa_ofrecida).toFixed(2)}</p>
                </div>
              </div>

              <div style={{ background: colors.surfaceLow, padding: spacing.md, borderRadius: radius.lg, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="material-symbols-outlined" style={{ color: colors.onSurfaceVariant }}>payments</span>
                  <span style={{ ...typography.labelMd, color: colors.onSurfaceVariant, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Método pago</span>
                </div>
                <span style={{ ...typography.headlineSm, color: colors.onSurface }}>
                  {preview.metodo_pago === 'CASH' ? 'Efectivo' : preview.metodo_pago || order.metodo_pago || 'N/A'}
                </span>
              </div>

              {preview.instrucciones_entrega && (
                <div style={{ background: colors.surfaceLow, padding: spacing.md, borderRadius: radius.lg, display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                  <span className="material-symbols-outlined" style={{ color: colors.primaryFixedDim }}>info</span>
                  <div>
                    <p style={{ ...typography.labelMd, color: colors.onSurfaceVariant, textTransform: 'uppercase', letterSpacing: '0.04em', margin: 0 }}>Instrucciones</p>
                    <p style={{ ...typography.bodyMd, margin: 0, fontStyle: 'italic' }}>{preview.instrucciones_entrega}</p>
                  </div>
                </div>
              )}
            </div>

            <div style={{ padding: `${spacing.md} ${spacing.md} ${spacing.lg}` }}>
              <button
                onClick={() => setShowPreview(false)}
                style={{
                  width: '100%', height: 48, border: 'none', background: colors.primary,
                  color: colors.onPrimary, ...typography.headlineSm, borderRadius: radius.xl,
                  cursor: 'pointer', boxShadow: '0 4px 12px rgba(0,46,33,0.3)',
                }}
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
