import React, { useState } from 'react';
import { Search, X, ArrowRight } from 'lucide-react';
import { useDb } from '../store/dbStore';
import { StatusBadge } from './StatusBadge';
import { formatIDR } from '../utils/format';

interface QuickOrderModalProps {
  open: boolean;
  onClose: () => void;
  onSelectOrder: (idOrder: number) => void;
}

export const QuickOrderModal: React.FC<QuickOrderModalProps> = ({
  open,
  onClose,
  onSelectOrder,
}) => {
  const { currentUser, getOrderDetails } = useDb();
  const [query, setQuery] = useState('');

  if (!open) return null;

  const allOrders = getOrderDetails('all');
  const visibleOrders =
    currentUser.role === 'customer'
      ? allOrders.filter((o) => o.id_customer === currentUser.id_user)
      : allOrders;

  const matches = query.trim()
    ? allOrders
        .filter((o) => {
          if (currentUser.role === 'customer' && o.id_customer !== currentUser.id_user) {
            return o.order_code.toLowerCase() === query.trim().toLowerCase();
          }
          return (
            o.order_code.toLowerCase().includes(query.trim().toLowerCase()) ||
            o.game_name.toLowerCase().includes(query.trim().toLowerCase())
          );
        })
        .slice(0, 6)
    : visibleOrders.slice(0, 5);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Cek Status Transaksi"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-[#1C2232] border border-white/10 p-5 space-y-4 shadow-2xl animate-modal-pop"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">Cek Status Transaksi</h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/6 cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Masukkan kode order (mis. UNP-2026...)"
            className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#141824] border border-white/10 text-xs font-mono text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#FF6B00]"
          />
        </div>

        <div className="space-y-2 max-h-72 overflow-y-auto">
          {matches.length === 0 ? (
            <p className="text-xs text-zinc-500 py-4 text-center">Transaksi tidak ditemukan</p>
          ) : (
            matches.map((o) => (
              <button
                key={o.id_order}
                onClick={() => {
                  onClose();
                  onSelectOrder(o.id_order);
                }}
                className="w-full p-3 rounded-xl bg-[#141824] hover:bg-white/[0.06] border border-white/6 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs font-mono font-bold text-white">{o.order_code}</p>
                  <p className="text-[11px] text-zinc-400 truncate">
                    {o.product_name_snapshot} · {formatIDR(o.total_amount)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadge status={o.order_status} context="order" />
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-500" />
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
