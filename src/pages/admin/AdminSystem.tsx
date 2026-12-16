import React, { useState } from 'react';
import { Plus, ChevronDown, Edit2, Trash2 } from 'lucide-react';
import { useDb } from '../../store/dbStore';
import { BackOfficeLayout } from '../../components/BackOfficeLayout';
import { StatusBadge } from '../../components/StatusBadge';
import { formatDateTime } from '../../utils/format';
import { ActiveStatus, MediaAsset } from '../../types/db';

export const AdminSystem: React.FC = () => {
  const { db, upsertMediaAsset, toggleMediaAssetStatus, deleteMediaAsset, pushToast } = useDb();
  const [tab, setTab] = useState<'media' | 'audit'>('media');
  const [mediaModal, setMediaModal] = useState<{
    id_asset?: number;
    file_name: string;
    mime_type: MediaAsset['mime_type'];
    asset_status: ActiveStatus;
    ownerType: 'game' | 'product' | 'promotion';
    ownerId: number;
  } | null>(null);
  const [expandedLogId, setExpandedLogId] = useState<number | null>(null);
  const [flashId, setFlashId] = useState<number | null>(null);

  const userMap = new Map(db.users.map((u) => [u.id_user, u]));

  const ownerLabel = (m: (typeof db.media_assets)[number]) => {
    if (m.id_game)
      return `Game: ${db.games.find((g) => g.id_game === m.id_game)?.game_name ?? m.id_game}`;
    if (m.id_product)
      return `Produk: ${
        db.products.find((p) => p.id_product === m.id_product)?.product_name ?? m.id_product
      }`;
    if (m.id_promotion)
      return `Promo: ${
        db.promotions.find((p) => p.id_promotion === m.id_promotion)?.promotion_name ??
        m.id_promotion
      }`;
    return '—';
  };

  const openEditMedia = (m: MediaAsset) => {
    const ownerType = m.id_game ? 'game' : m.id_product ? 'product' : 'promotion';
    const ownerId = m.id_game ?? m.id_product ?? m.id_promotion ?? 1;
    setMediaModal({
      id_asset: m.id_asset,
      file_name: m.file_name,
      mime_type: m.mime_type,
      asset_status: m.asset_status,
      ownerType,
      ownerId,
    });
  };

  const handleSaveMedia = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mediaModal || !mediaModal.file_name.trim()) return;
    const res = upsertMediaAsset({
      id_asset: mediaModal.id_asset,
      file_name: mediaModal.file_name.trim(),
      asset_url: `https://assets.unipin.test/custom/${mediaModal.file_name.trim()}`,
      mime_type: mediaModal.mime_type,
      alt_text: mediaModal.file_name.trim(),
      id_game: mediaModal.ownerType === 'game' ? mediaModal.ownerId : null,
      id_product: mediaModal.ownerType === 'product' ? mediaModal.ownerId : null,
      id_promotion: mediaModal.ownerType === 'promotion' ? mediaModal.ownerId : null,
      asset_status: mediaModal.asset_status,
    });
    if (!res.ok) pushToast(res.error ?? 'Gagal', 'error');
    else setMediaModal(null);
  };

  return (
    <BackOfficeLayout title="Media & Audit">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-1.5">
            <button
              onClick={() => setTab('media')}
              className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                tab === 'media'
                  ? 'bg-[#FF6B00] text-white font-semibold'
                  : 'bg-[#121218] text-zinc-400 border border-white/6'
              }`}
            >
              Aset Media ({db.media_assets.length})
            </button>
            <button
              onClick={() => setTab('audit')}
              className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                tab === 'audit'
                  ? 'bg-[#FF6B00] text-white font-semibold'
                  : 'bg-[#121218] text-zinc-400 border border-white/6'
              }`}
            >
              Audit Log ({db.activity_logs.length})
            </button>
          </div>

          {tab === 'media' && (
            <button
              onClick={() =>
                setMediaModal({
                  file_name: '',
                  mime_type: 'image/webp',
                  asset_status: 'active',
                  ownerType: 'game',
                  ownerId: db.games[0]?.id_game ?? 1,
                })
              }
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#FF6B00] hover:bg-[#FF8224] text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Aset
            </button>
          )}
        </div>

        {tab === 'media' ? (
          <div className="rounded-xl bg-[#121218] border border-white/8 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/8 text-[11px] text-zinc-500 uppercase">
                    <th className="py-2.5 px-3.5">File</th>
                    <th className="py-2.5 px-3.5">Pemilik</th>
                    <th className="py-2.5 px-3.5">Tipe</th>
                    <th className="py-2.5 px-3.5">Status</th>
                    <th className="py-2.5 px-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6 text-xs">
                  {db.media_assets.map((m) => {
                    const isActive = m.asset_status === 'active';
                    return (
                      <tr
                        key={m.id_asset}
                        className={`hover:bg-white/[0.02] ${
                          flashId === m.id_asset ? 'animate-row-flash' : ''
                        }`}
                      >
                        <td className="py-2.5 px-3.5 font-mono text-white">{m.file_name}</td>
                        <td className="py-2.5 px-3.5 text-zinc-300">{ownerLabel(m)}</td>
                        <td className="py-2.5 px-3.5 font-mono text-zinc-400">{m.mime_type}</td>
                        <td className="py-2.5 px-3.5">
                          <StatusBadge status={m.asset_status} />
                        </td>
                        <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditMedia(m)}
                              className="p-1.5 rounded-lg bg-white/6 hover:bg-white/12 text-zinc-300 cursor-pointer"
                              title="Edit Aset"
                              aria-label="Edit Aset"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={isActive}
                              onClick={() => {
                                toggleMediaAssetStatus(m.id_asset);
                                setFlashId(m.id_asset);
                                setTimeout(
                                  () => setFlashId((cur) => (cur === m.id_asset ? null : cur)),
                                  900
                                );
                              }}
                              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-200 cursor-pointer ${
                                isActive ? 'bg-emerald-500' : 'bg-zinc-700'
                              }`}
                              title="Aktif/Nonaktif"
                            >
                              <span
                                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform duration-200 ${
                                  isActive ? 'translate-x-4.5' : 'translate-x-1'
                                }`}
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteMediaAsset(m.id_asset)}
                              className="p-1.5 rounded-lg bg-white/6 hover:bg-rose-500/20 text-zinc-400 hover:text-rose-400 cursor-pointer"
                              title="Hapus Aset"
                              aria-label="Hapus Aset"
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
                    <th className="py-2.5 px-3.5">Waktu</th>
                    <th className="py-2.5 px-3.5">Aktor</th>
                    <th className="py-2.5 px-3.5">Aksi</th>
                    <th className="py-2.5 px-3.5">Entitas</th>
                    <th className="py-2.5 px-3.5">Perubahan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6 text-xs">
                  {db.activity_logs.slice(0, 40).map((l) => {
                    const expanded = expandedLogId === l.id_log;
                    return (
                      <React.Fragment key={l.id_log}>
                        <tr
                          onClick={() => setExpandedLogId(expanded ? null : l.id_log)}
                          className="hover:bg-white/[0.03] transition-colors cursor-pointer"
                        >
                          <td className="py-2.5 px-3.5 text-zinc-400 tabular-nums whitespace-nowrap">
                            {formatDateTime(l.created_at)}
                          </td>
                          <td className="py-2.5 px-3.5 text-zinc-200">
                            {l.id_actor ? userMap.get(l.id_actor)?.full_name ?? 'User' : 'SYSTEM'}
                          </td>
                          <td className="py-2.5 px-3.5 font-mono text-[#FF6B00]">
                            {l.action_name}
                          </td>
                          <td className="py-2.5 px-3.5 font-mono text-zinc-300">
                            {l.entity_name} #{l.entity_id}
                          </td>
                          <td className="py-2.5 px-3.5 font-mono text-[11px] text-zinc-400 max-w-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate">
                                {l.after_data ? JSON.stringify(l.after_data) : '—'}
                              </span>
                              <ChevronDown
                                className={`w-3.5 h-3.5 text-zinc-500 shrink-0 transition-transform ${
                                  expanded ? 'rotate-180 text-[#FF6B00]' : ''
                                }`}
                              />
                            </div>
                          </td>
                        </tr>
                        {expanded && (
                          <tr className="bg-[#0D1019]/90">
                            <td colSpan={5} className="px-4 py-3 animate-page-enter">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px] font-mono">
                                <div className="rounded-xl bg-[#121218] border border-white/8 p-3">
                                  <p className="text-[10px] text-rose-400 uppercase mb-1">Before</p>
                                  <pre className="text-zinc-300 whitespace-pre-wrap break-all">
                                    {l.before_data ? JSON.stringify(l.before_data, null, 2) : 'null'}
                                  </pre>
                                </div>
                                <div className="rounded-xl bg-[#121218] border border-emerald-500/20 p-3">
                                  <p className="text-[10px] text-emerald-400 uppercase mb-1">
                                    After
                                  </p>
                                  <pre className="text-zinc-200 whitespace-pre-wrap break-all">
                                    {l.after_data ? JSON.stringify(l.after_data, null, 2) : 'null'}
                                  </pre>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {mediaModal && (
        <div className="fixed inset-0 z-[70] bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveMedia}
            className="w-full max-w-md rounded-2xl bg-[#121218] border border-white/10 p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-white">
              {mediaModal.id_asset ? 'Edit Aset Media' : 'Tambah Aset Media'}
            </h3>
            <input
              required
              placeholder="banner-baru.webp"
              value={mediaModal.file_name}
              onChange={(e) => setMediaModal({ ...mediaModal, file_name: e.target.value })}
              className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs font-mono text-white"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={mediaModal.mime_type}
                onChange={(e) =>
                  setMediaModal({
                    ...mediaModal,
                    mime_type: e.target.value as MediaAsset['mime_type'],
                  })
                }
                className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
              >
                <option value="image/webp">image/webp</option>
                <option value="image/png">image/png</option>
                <option value="image/jpeg">image/jpeg</option>
                <option value="image/svg+xml">image/svg+xml</option>
              </select>
              <select
                value={mediaModal.asset_status}
                onChange={(e) =>
                  setMediaModal({
                    ...mediaModal,
                    asset_status: e.target.value as ActiveStatus,
                  })
                }
                className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
              >
                <option value="active">Aktif</option>
                <option value="inactive">Nonaktif</option>
              </select>
            </div>
            <select
              value={mediaModal.ownerType}
              onChange={(e) => {
                const nextType = e.target.value as 'game' | 'product' | 'promotion';
                const firstId =
                  nextType === 'game'
                    ? db.games[0]?.id_game ?? 1
                    : nextType === 'product'
                      ? db.products[0]?.id_product ?? 1
                      : db.promotions[0]?.id_promotion ?? 1;
                setMediaModal({ ...mediaModal, ownerType: nextType, ownerId: firstId });
              }}
              className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
            >
              <option value="game">Pemilik: Game</option>
              <option value="product">Pemilik: Produk</option>
              <option value="promotion">Pemilik: Promosi</option>
            </select>
            <select
              value={mediaModal.ownerId}
              onChange={(e) => setMediaModal({ ...mediaModal, ownerId: Number(e.target.value) })}
              className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
            >
              {mediaModal.ownerType === 'game' &&
                db.games.map((g) => (
                  <option key={g.id_game} value={g.id_game}>
                    {g.game_name}
                  </option>
                ))}
              {mediaModal.ownerType === 'product' &&
                db.products.map((p) => (
                  <option key={p.id_product} value={p.id_product}>
                    {p.product_name}
                  </option>
                ))}
              {mediaModal.ownerType === 'promotion' &&
                db.promotions.map((pr) => (
                  <option key={pr.id_promotion} value={pr.id_promotion}>
                    {pr.promotion_name}
                  </option>
                ))}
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
                onClick={() => setMediaModal(null)}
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
