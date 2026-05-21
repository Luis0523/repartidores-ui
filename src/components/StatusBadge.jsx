import { colors, typography, radius } from '../design';

const STATUS_LABELS = {
  pendiente: 'Pendiente',
  asignada: 'Asignada',
  en_ruta: 'En ruta',
  entregada: 'Entregada',
  cancelada: 'Cancelada',
  disponible: 'Disponible',
  inactivo: 'Inactivo',
};

const STATUS_BG = {
  asignada: colors.secondaryContainer,
  en_ruta: '#dbeafe',
  entregada: colors.secondaryContainer,
  cancelada: colors.errorContainer,
  pendiente: '#fef3c7',
};

const STATUS_TEXT = {
  asignada: colors.onSecondaryContainer,
  en_ruta: '#1e40af',
  entregada: colors.onSecondaryContainer,
  cancelada: colors.onError,
  pendiente: '#92400e',
};

export default function StatusBadge({ status }) {
  const label = STATUS_LABELS[status] || status;
  const bg = STATUS_BG[status] || colors.surfaceHigh;
  const color = STATUS_TEXT[status] || colors.onSurfaceVariant;
  return (
    <span style={{
      display: 'inline-block', padding: '4px 12px', borderRadius: radius.full,
      background: bg, color, ...typography.labelMd,
      textTransform: 'uppercase', letterSpacing: '0.04em',
    }}>
      {label}
    </span>
  );
}
