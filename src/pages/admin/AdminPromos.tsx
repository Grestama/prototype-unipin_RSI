import React, { useMemo, useState } from 'react';
import { Plus, Edit2, Trash2, Search } from 'lucide-react';
import { useDb } from '../../store/dbStore';
import { BackOfficeLayout } from '../../components/BackOfficeLayout';
import { StatusBadge } from '../../components/StatusBadge';
import { formatIDR, formatShortDate } from '../../utils/format';
import { Promotion, Voucher } from '../../types/db';
import { useDebounce } from '../../hooks/useDebounce';

export const AdminPromos: React.FC = () => {
  const { db, upsertVoucher, deleteVoucher, upsertPromotion, deletePromotion, pushToast } = useDb();
  const [tab, setTab] = useState<'vouchers' | 'promotions'>('vouchers');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 160);
  const [voucherModal, setVoucherModal] = useState<Partial<Voucher> | null>(null);
  const [promoModal, setPromoModal] = useState<Partial<Promotion> | null>(null);

  const promoMap = useMemo(
    () => new Map(db.promotions.map((p) => [p.id_promotion, p.promotion_name])),
    [db.promotions]
  );

  const q = debouncedSearch.trim().toLowerCase();

  const filteredVouchers = useMemo(
    () =>
      db.vouchers.filter(
        (v) =>
          !q ||
          v.voucher_code.toLowerCase().includes(q) ||
          (v.id_promotion && promoMap.get(v.id_promotion)?.toLowerCase().includes(q))
      ),
    [db.vouchers, promoMap, q]
  );

  const filteredPromotions = useMemo(
    () =>
      db.promotions.filter(
        (p) =>
          !q ||
          p.promotion_name.toLowerCase().includes(q) ||
          (p.description?.toLowerCase().includes(q) ?? false)
      ),
    [db.promotions, q]
  );

  const saveVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!voucherModal?.voucher_code || !voucherModal.discount_value) return;
    upsertVoucher({
      id_voucher: voucherModal.id_voucher,
      id_promotion: voucherModal.id_promotion ?? null,
      voucher_code: voucherModal.voucher_code.toUpperCase(),
      discount_type: voucherModal.discount_type ?? 'fixed',
      discount_value: Number(voucherModal.discount_value),
      max_discount_amount: voucherModal.max_discount_amount
        ? Number(voucherModal.max_discount_amount)
        : null,
      min_order_amount: Number(voucherModal.min_order_amount ?? 0),
      usage_limit: voucherModal.usage_limit ? Number(voucherModal.usage_limit) : null,
      per_user_limit: Number(voucherModal.per_user_limit ?? 1),
      valid_from: voucherModal.valid_from ?? '2026-10-01 00:00:00',
      valid_until: voucherModal.valid_until ?? '2026-12-31 23:59:59',
      voucher_status: voucherModal.voucher_status ?? 'active',
    });
    setVoucherModal(null);
  };

  const savePromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoModal?.promotion_name) return;
    upsertPromotion({
      id_promotion: promoModal.id_promotion,
      promotion_name: promoModal.promotion_name,
      description: promoModal.description ?? null,
      start_at: promoModal.start_at ?? '2026-10-21 00:00:00',
      end_at: promoModal.end_at ?? '2026-12-31 23:59:59',
      promotion_status: promoModal.promotion_status ?? 'active',
    });
    setPromoModal(null);
  };

  return (
    <BackOfficeLayout title="Promo & Voucher">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1.5">
              <button
                onClick={() => setTab('vouchers')}
                className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                  tab === 'vouchers'
                    ? 'bg-[#FF6B00] text-white font-semibold'
                    : 'bg-[#121218] text-zinc-400 hover:text-white border border-white/6'
                }`}
              >
                Voucher ({db.vouchers.length})
              </button>
              <button
                onClick={() => setTab('promotions')}
                className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                  tab === 'promotions'
                    ? 'bg-[#FF6B00] text-white font-semibold'
                    : 'bg-[#121218] text-zinc-400 hover:text-white border border-white/6'
                }`}
              >
                Kampanye ({db.promotions.length})
              </button>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari kode atau kampanye..."
                className="h-9 pl-8 pr-3 rounded-xl bg-[#121218] border border-white/8 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#FF6B00]"
              />
            </div>
          </div>

          <button
            onClick={() =>
              tab === 'vouchers'
                ? setVoucherModal({
                    discount_type: 'fixed',
                    min_order_amount: 50000,
                    per_user_limit: 1,
                    valid_from: '2026-10-01 00:00:00',
                    valid_until: '2026-12-31 23:59:59',
                    voucher_status: 'active',
                  })
                : setPromoModal({
                    start_at: '2026-10-21 00:00:00',
                    end_at: '2026-12-31 23:59:59',
                    promotion_status: 'active',
                  })
            }
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#FF6B00] hover:bg-[#FF8224] text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah
          </button>
        </div>

        {tab === 'vouchers' ? (
          <div className="rounded-xl bg-[#121218] border border-white/8 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/8 text-[11px] text-zinc-500 uppercase">
                    <th className="py-2.5 px-3.5">Kode</th>
                    <th className="py-2.5 px-3.5">Kampanye</th>
                    <th className="py-2.5 px-3.5">Diskon</th>
                    <th className="py-2.5 px-3.5">Min. Order</th>
                    <th className="py-2.5 px-3.5">Terpakai</th>
                    <th className="py-2.5 px-3.5">Status</th>
                    <th className="py-2.5 px-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6 text-xs">
                  {filteredVouchers.map((v) => {
                    const used = db.voucher_usages.filter(
                      (u) => u.id_voucher === v.id_voucher
                    ).length;
                    return (
                      <tr key={v.id_voucher} className="hover:bg-white/[0.02]">
                        <td className="py-2.5 px-3.5 font-mono font-bold text-[#FF6B00]">
                          {v.voucher_code}
                        </td>
                        <td className="py-2.5 px-3.5 text-zinc-400">
                          {(v.id_promotion ? promoMap.get(v.id_promotion) : null) ?? 'Standalone'}
                        </td>
                        <td className="py-2.5 px-3.5 text-white tabular-nums">
                          {v.discount_type === 'percentage'
                            ? `${v.discount_value}%`
                            : formatIDR(v.discount_value)}
                        </td>
                        <td className="py-2.5 px-3.5 text-zinc-300 tabular-nums">
                          {formatIDR(v.min_order_amount)}
                        </td>
                        <td className="py-2.5 px-3.5 text-zinc-400 tabular-nums">
                          {used}
                          {v.usage_limit ? ` / ${v.usage_limit}` : ''}
                        </td>
                        <td className="py-2.5 px-3.5">
                          <StatusBadge status={v.voucher_status} />
                        </td>
                        <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setVoucherModal(v)}
                              className="p-1.5 rounded-lg bg-white/6 hover:bg-white/12 text-zinc-300 cursor-pointer"
                              title="Edit Voucher"
                              aria-label="Edit Voucher"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const res = deleteVoucher(v.id_voucher);
                                if (!res.ok) pushToast(res.error ?? 'Gagal menghapus', 'error');
                              }}
                              className="p-1.5 rounded-lg bg-white/6 hover:bg-rose-500/20 text-zinc-400 hover:text-rose-400 cursor-pointer"
                              title="Hapus Voucher"
                              aria-label="Hapus Voucher"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="rounded-xl bg-[#121218] border border-white/8 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/8 text-[11px] text-zinc-500 uppercase">
                    <th className="py-2.5 px-3.5">Kampanye</th>
                    <th className="py-2.5 px-3.5">Periode</th>
                    <th className="py-2.5 px-3.5">Status</th>
                    <th className="py-2.5 px-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6 text-xs">
                  {filteredPromotions.map((p) => (
                    <tr key={p.id_promotion} className="hover:bg-white/[0.02]">
                      <td className="py-2.5 px-3.5 font-semibold text-white">
                        {p.promotion_name}
                      </td>
                      <td className="py-2.5 px-3.5 text-zinc-400 tabular-nums">
                        {formatShortDate(p.start_at)} – {formatShortDate(p.end_at)}
                      </td>
                      <td className="py-2.5 px-3.5">
                        <StatusBadge status={p.promotion_status} />
                      </td>
                      <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPromoModal(p)}
                            className="p-1.5 rounded-lg bg-white/6 hover:bg-white/12 text-zinc-300 cursor-pointer"
                            title="Edit Kampanye"
                            aria-label="Edit Kampanye"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const res = deletePromotion(p.id_promotion);
                              if (!res.ok) pushToast(res.error ?? 'Gagal menghapus', 'error');
                            }}
                            className="p-1.5 rounded-lg bg-white/6 hover:bg-rose-500/20 text-zinc-400 hover:text-rose-400 cursor-pointer"
                            title="Hapus Kampanye"
                            aria-label="Hapus Kampanye"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {voucherModal && (
        <div className="fixed inset-0 z-[70] bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={saveVoucher}
            className="w-full max-w-md rounded-2xl bg-[#121218] border border-white/10 p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-white">
              {voucherModal.id_voucher ? 'Edit Voucher' : 'Tambah Voucher'}
            </h3>
            <input
              required
              placeholder="Kode Voucher"
              value={voucherModal.voucher_code ?? ''}
              onChange={(e) =>
                setVoucherModal({ ...voucherModal, voucher_code: e.target.value.toUpperCase() })
              }
              className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs font-mono text-white"
            />
            <select
              value={voucherModal.id_promotion ?? ''}
              onChange={(e) =>
                setVoucherModal({
                  ...voucherModal,
                  id_promotion: e.target.value ? Number(e.target.value) : null,
                })
              }
              className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
            >
              <option value="">Standalone (Tanpa Kampanye)</option>
              {db.promotions.map((p) => (
                <option key={p.id_promotion} value={p.id_promotion}>
                  {p.promotion_name}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={voucherModal.discount_type}
                onChange={(e) =>
                  setVoucherModal({
                    ...voucherModal,
                    discount_type: e.target.value as 'fixed' | 'percentage',
                  })
                }
                className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
              >
                <option value="fixed">Nominal Tetap</option>
                <option value="percentage">Persentase (%)</option>
              </select>
              <input
                required
                type="number"
                min={1}
                placeholder="Nilai Diskon"
                value={voucherModal.discount_value ?? ''}
                onChange={(e) =>
                  setVoucherModal({ ...voucherModal, discount_value: Number(e.target.value) })
                }
                className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="number"
                min={0}
                placeholder="Min. Belanja"
                value={voucherModal.min_order_amount ?? 0}
                onChange={(e) =>
                  setVoucherModal({ ...voucherModal, min_order_amount: Number(e.target.value) })
                }
                className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
              />
              <select
                value={voucherModal.voucher_status}
                onChange={(e) =>
                  setVoucherModal({
                    ...voucherModal,
                    voucher_status: e.target.value as Voucher['voucher_status'],
                  })
                }
                className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
              >
                <option value="active">Aktif</option>
                <option value="inactive">Nonaktif</option>
                <option value="expired">Kedaluwarsa</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="number"
                min={1}
                placeholder="Kuota Global (opsional)"
                value={voucherModal.usage_limit ?? ''}
                onChange={(e) =>
                  setVoucherModal({
                    ...voucherModal,
                    usage_limit: e.target.value ? Number(e.target.value) : null,
                  })
                }
                className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
              />
              <input
                type="number"
                min={1}
                placeholder="Limit per User"
                value={voucherModal.per_user_limit ?? 1}
                onChange={(e) =>
                  setVoucherModal({
                    ...voucherModal,
                    per_user_limit: Math.max(1, Number(e.target.value)),
                  })
                }
                className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold cursor-pointer"
              >
                Simpan
              </button>
              <button
                type="button"
                onClick={() => setVoucherModal(null)}
                className="px-4 py-2 rounded-xl bg-[#191922] text-zinc-300 text-xs cursor-pointer"
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      )}

      {promoModal && (
        <div className="fixed inset-0 z-[70] bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={savePromo}
            className="w-full max-w-md rounded-2xl bg-[#121218] border border-white/10 p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-white">
              {promoModal.id_promotion ? 'Edit Kampanye' : 'Tambah Kampanye'}
            </h3>
            <input
              required
              placeholder="Nama Kampanye"
              value={promoModal.promotion_name ?? ''}
              onChange={(e) => setPromoModal({ ...promoModal, promotion_name: e.target.value })}
              className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
            />
            <input
              placeholder="Deskripsi singkat (opsional)"
              value={promoModal.description ?? ''}
              onChange={(e) => setPromoModal({ ...promoModal, description: e.target.value })}
              className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                placeholder="Mulai (YYYY-MM-DD HH:MM:SS)"
                value={promoModal.start_at ?? '2026-10-21 00:00:00'}
                onChange={(e) => setPromoModal({ ...promoModal, start_at: e.target.value })}
                className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-[11px] font-mono text-white"
              />
              <input
                placeholder="Akhir (YYYY-MM-DD HH:MM:SS)"
                value={promoModal.end_at ?? '2026-12-31 23:59:59'}
                onChange={(e) => setPromoModal({ ...promoModal, end_at: e.target.value })}
                className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-[11px] font-mono text-white"
              />
            </div>
            <select
              value={promoModal.promotion_status}
              onChange={(e) =>
                setPromoModal({
                  ...promoModal,
                  promotion_status: e.target.value as Promotion['promotion_status'],
                })
              }
              className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
            >
              <option value="active">Aktif</option>
              <option value="draft">Draft</option>
              <option value="inactive">Nonaktif</option>
              <option value="expired">Kedaluwarsa</option>
            </select>
            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold cursor-pointer"
              >
                Simpan
              </button>
              <button
                type="button"
                onClick={() => setPromoModal(null)}
                className="px-4 py-2 rounded-xl bg-[#191922] text-zinc-300 text-xs cursor-pointer"
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      )}
    </BackOfficeLayout>
  );
};
