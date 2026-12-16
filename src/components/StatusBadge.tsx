import React from 'react';

type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const TONE_CLASSES: Record<Tone, string> = {
  success: 'bg-emerald-500/12 text-emerald-400 border-emerald-500/20',
  warning: 'bg-amber-500/12 text-amber-400 border-amber-500/20',
  danger: 'bg-rose-500/12 text-rose-400 border-rose-500/20',
  info: 'bg-sky-500/12 text-sky-400 border-sky-500/20',
  neutral: 'bg-white/6 text-zinc-400 border-white/10',
};

const DOT_CLASSES: Record<Tone, string> = {
  success: 'bg-emerald-400',
  warning: 'bg-amber-400',
  danger: 'bg-rose-400',
  info: 'bg-sky-400',
  neutral: 'bg-zinc-400',
};

const STATUS_MAP: Record<string, { label: string; tone: Tone }> = {
  // Order status
  pending_payment: { label: 'Menunggu Bayar', tone: 'warning' },
  paid: { label: 'Dibayar', tone: 'info' },
  processing: { label: 'Diproses', tone: 'info' },
  completed: { label: 'Selesai', tone: 'success' },
  failed: { label: 'Gagal', tone: 'danger' },
  expired: { label: 'Kedaluwarsa', tone: 'neutral' },
  cancelled: { label: 'Dibatalkan', tone: 'neutral' },
  refunded: { label: 'Direfund', tone: 'neutral' },

  // Payment status
  pending: { label: 'Menunggu', tone: 'warning' },
  success: { label: 'Berhasil', tone: 'success' },

  // Delivery status
  queued: { label: 'Antre', tone: 'warning' },

  // Refund status
  requested: { label: 'Diajukan', tone: 'warning' },
  under_review: { label: 'Ditinjau', tone: 'info' },
  approved: { label: 'Disetujui', tone: 'info' },
  rejected: { label: 'Ditolak', tone: 'danger' },
  processed: { label: 'Diproses', tone: 'success' },

  // Generic / Master status
  active: { label: 'Aktif', tone: 'success' },
  inactive: { label: 'Nonaktif', tone: 'neutral' },
  suspended: { label: 'Ditangguhkan', tone: 'danger' },
  draft: { label: 'Draft', tone: 'neutral' },

  // Ticket status
  open: { label: 'Terbuka', tone: 'warning' },
  answered_by_ai: { label: 'Dijawab AI', tone: 'info' },
  escalated: { label: 'Eskalasi', tone: 'danger' },
  resolved: { label: 'Selesai', tone: 'success' },
  closed: { label: 'Ditutup', tone: 'neutral' },
};

const CONTEXT_OVERRIDES: Record<string, Record<string, { label: string; tone: Tone }>> = {
  delivery: {
    success: { label: 'Terkirim', tone: 'success' },
    processing: { label: 'Mengirim', tone: 'info' },
    failed: { label: 'Gagal Kirim', tone: 'danger' },
  },
  payment: {
    success: { label: 'Lunas', tone: 'success' },
    failed: { label: 'Gagal', tone: 'danger' },
    expired: { label: 'Kedaluwarsa', tone: 'neutral' },
  },
  refund: {
    processed: { label: 'Selesai', tone: 'success' },
  },
};

export const StatusBadge: React.FC<{
  status: string | null | undefined;
  context?: 'order' | 'payment' | 'delivery' | 'refund' | 'ticket' | 'generic';
}> = ({ status, context = 'generic' }) => {
  if (!status) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border bg-white/5 text-zinc-500 border-white/8">
        —
      </span>
    );
  }

  const mapped =
    (context && CONTEXT_OVERRIDES[context]?.[status]) ||
    STATUS_MAP[status] || { label: status, tone: 'neutral' as Tone };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border whitespace-nowrap ${
        TONE_CLASSES[mapped.tone]
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${DOT_CLASSES[mapped.tone]}`} />
      {mapped.label}
    </span>
  );
};
