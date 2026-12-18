import { CheckCircle2, Clock, RefreshCw, XCircle } from 'lucide-react';
import type { StatusEscala } from '../types';

const STATUS_CONFIG: Record<
  StatusEscala,
  { label: string; textClass: string; bgClass: string; Icon: typeof Clock }
> = {
  CONFIRMADO: {
    label: 'Confirmado',
    textClass: 'text-emerald-700',
    bgClass: 'bg-emerald-50 border-emerald-200/80',
    Icon: CheckCircle2,
  },
  PENDENTE: {
    label: 'Pendente',
    textClass: 'text-amber-700',
    bgClass: 'bg-amber-50 border-amber-200/80',
    Icon: Clock,
  },
  RECUSADO: {
    label: 'Recusado',
    textClass: 'text-red-700',
    bgClass: 'bg-red-50 border-red-200/80',
    Icon: XCircle,
  },
  SUBSTITUIDO: {
    label: 'Substituído',
    textClass: 'text-slate-600',
    bgClass: 'bg-slate-100 border-slate-200',
    Icon: RefreshCw,
  },
};

export function StatusBadge({ status }: { status: StatusEscala }) {
  const { label, textClass, bgClass, Icon } = STATUS_CONFIG[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 ${bgClass} ${textClass}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
