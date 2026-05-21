import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { colors, spacing, typography, radius } from '../design';

const MOCK_REPARTIDORES = [
  { id: 1, nombre: 'Carlos Mendez' },
  { id: 101, nombre: 'Juan Perez' },
  { id: 102, nombre: 'Maria Garcia' },
  { id: 103, nombre: 'Carlos Lopez' },
];

export default function LoginPage() {
  const [repartidorId, setRepartidorId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!repartidorId.trim()) return;
    setLoading(true);
    setError(null);
    localStorage.setItem('repartidor_id', repartidorId.trim());
    try {
      const perfil = await api.get('/api/logistica/repartidores/me');
      localStorage.setItem('repartidor_nombre', perfil.nombre || perfil.name || 'Repartidor');
      localStorage.setItem('repartidor_estado', perfil.estado || perfil.status || 'desconocido');
      navigate('/feed');
    } catch (err) {
      localStorage.setItem('repartidor_nombre', 'Repartidor');
      localStorage.setItem('repartidor_estado', 'desconocido');
      setError('No se pudo obtener perfil: ' + err.message);
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100dvh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      background: `linear-gradient(180deg, ${colors.primary} 0%, ${colors.primaryContainer} 100%)`,
      padding: spacing.mobile,
    }}>
      <div style={{
        background: colors.surfaceLowest, borderRadius: radius.xl,
        padding: 32, width: '100%', maxWidth: 360,
        boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
      }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{
            width: 64, height: 64, borderRadius: radius.full,
            background: colors.primary, display: 'flex', alignItems: 'center',
            justifyContent: 'center', margin: '0 auto 16px',
          }}>
            <span className="material-symbols-outlined" style={{ color: colors.onPrimary, fontSize: 32 }}>local_shipping</span>
          </div>
          <h1 style={{ ...typography.headlineLgMobile, margin: 0, color: colors.primary }}>Repartidores</h1>
          <p style={{ ...typography.bodyMd, color: colors.onSurfaceVariant, margin: '4px 0 0' }}>Ingresa tu ID de repartidor</p>
        </div>

        <form onSubmit={handleSubmit}>
          <input
            type="number"
            value={repartidorId}
            onChange={(e) => setRepartidorId(e.target.value)}
            placeholder="Ej: 1"
            style={{
              width: '100%', padding: '14px 16px',
              border: `2px solid ${repartidorId ? colors.secondary : colors.outlineVariant}`,
              borderRadius: radius.lg, fontSize: 16,
              outline: 'none', boxSizing: 'border-box',
              marginBottom: 16, fontFamily: 'Manrope, sans-serif',
              transition: 'border-color 0.2s',
            }}
          />
          {error && (
            <p style={{ ...typography.bodyMd, color: colors.error, margin: '0 0 12px', textAlign: 'center' }}>
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={!repartidorId.trim() || loading}
            style={{
              width: '100%', padding: '14px', border: 'none',
              borderRadius: radius.lg,
              background: (repartidorId.trim() && !loading) ? colors.secondary : colors.surfaceHighest,
              color: colors.onSecondary, ...typography.headlineSm,
              cursor: (repartidorId.trim() && !loading) ? 'pointer' : 'not-allowed',
              transition: 'all 0.2s',
              opacity: (repartidorId.trim() && !loading) ? 1 : 0.6,
            }}
          >
            {loading ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>

        <div style={{ marginTop: 24, ...typography.bodyMd, color: colors.onSurfaceVariant }}>
          <p style={{ margin: '0 0 8px', fontWeight: 600, ...typography.labelMd, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Repartidores de prueba
          </p>
          {MOCK_REPARTIDORES.map((r) => (
            <div
              key={r.id}
              onClick={() => setRepartidorId(String(r.id))}
              style={{
                cursor: 'pointer', padding: '8px 12px', borderRadius: radius.lg,
                background: repartidorId === String(r.id) ? colors.secondaryContainer : 'transparent',
                marginBottom: 4, transition: 'background 0.2s',
                display: 'flex', alignItems: 'center', gap: 8,
              }}
            >
              <span style={{
                width: 32, height: 32, borderRadius: radius.full,
                background: colors.primary, color: colors.onPrimary,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                ...typography.labelMd, fontWeight: 700,
              }}>
                {r.id}
              </span>
              <span style={{ fontWeight: 500 }}>{r.nombre}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
