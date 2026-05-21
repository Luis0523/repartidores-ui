import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useDisconnectSocket } from '../hooks/useSocket';
import { colors, spacing, typography, radius } from '../design';

const navItems = [
  { path: '/feed', label: 'Pedidos', icon: 'assignment' },
  { path: '/active', label: 'Activo', icon: 'local_shipping' },
];

export default function Layout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const repartidorId = localStorage.getItem('repartidor_id');
  const repartidorNombre = localStorage.getItem('repartidor_nombre') || 'Repartidor';
  const repartidorEstado = localStorage.getItem('repartidor_estado') || 'desconocido';
  const isDisponible = repartidorEstado === 'disponible' || repartidorEstado === 'activo';

  useDisconnectSocket();

  const handleLogout = () => {
    localStorage.removeItem('repartidor_id');
    localStorage.removeItem('repartidor_nombre');
    localStorage.removeItem('repartidor_estado');
    navigate('/');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100dvh', background: colors.background }}>
      <header style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 50,
        background: colors.primary, color: colors.onPrimary,
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: `0 ${spacing.mobile}`, height: 48, boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, overflow: 'hidden' }}>
          <span className="material-symbols-outlined" style={{ cursor: 'pointer', padding: 4, flexShrink: 0 }}>menu</span>
          <div style={{ overflow: 'hidden' }}>
            <h1 style={{ ...typography.headlineMd, margin: 0, color: colors.onPrimary, fontSize: 16, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {repartidorNombre}
            </h1>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{
            ...typography.labelMd, background: isDisponible ? 'rgba(144,246,146,0.2)' : 'rgba(255,255,255,0.12)',
            padding: '4px 10px', borderRadius: radius.full,
            color: isDisponible ? '#90f692' : colors.onPrimary,
            display: 'flex', alignItems: 'center', gap: 4,
          }}>
            <span style={{ fontSize: 10 }}>{isDisponible ? '🟢' : '🔴'}</span>
            ID: {repartidorId} · {isDisponible ? 'Disponible' : repartidorEstado}
          </span>
          <button onClick={handleLogout} style={{
            background: 'rgba(255,255,255,0.1)', border: 'none', color: colors.onPrimary,
            padding: '6px 10px', borderRadius: radius.lg, cursor: 'pointer',
            ...typography.labelMd, lineHeight: 1,
          }}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>logout</span>
          </button>
        </div>
      </header>

      <main style={{
        flex: 1, marginTop: 48, marginBottom: 64,
        padding: `${spacing.lg} ${spacing.mobile}`,
        maxWidth: 640, width: '100%', marginLeft: 'auto', marginRight: 'auto',
        boxSizing: 'border-box',
      }}>
        {children}
      </main>

      <nav style={{
        position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 50,
        display: 'flex', justifyContent: 'space-around', alignItems: 'center',
        height: 64, background: colors.surfaceLowest, borderTop: `1px solid ${colors.outlineVariant}40`,
        boxShadow: '0 -2px 12px rgba(0,0,0,0.06)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}>
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                textDecoration: 'none', gap: 2, flex: 1, height: '100%',
                color: isActive ? colors.secondary : `${colors.onSurfaceVariant}60`,
                fontWeight: isActive ? 700 : 400,
                transition: 'transform 0.2s',
                transform: isActive ? 'scale(0.9)' : 'none',
              }}
            >
              <span className="material-symbols-outlined" style={{
                fontVariationSettings: `'FILL' ${isActive ? 1 : 0}`,
                fontSize: 24,
              }}>
                {item.icon}
              </span>
              <span style={{ ...typography.labelMd, marginTop: 2 }}>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
