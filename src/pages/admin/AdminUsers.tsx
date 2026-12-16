import React, { useState, useMemo } from 'react';
import { Search, Plus, Edit2, Trash2 } from 'lucide-react';
import { useDb } from '../../store/dbStore';
import { BackOfficeLayout } from '../../components/BackOfficeLayout';
import { StatusBadge } from '../../components/StatusBadge';
import { ROLE_LABELS } from '../../utils/format';
import { AccountStatus, User, UserRole } from '../../types/db';
import { useDebounce } from '../../hooks/useDebounce';

export const AdminUsers: React.FC = () => {
  const { db, upsertUser, toggleUserStatus, deleteUser, pushToast } = useDb();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 180);
  const [roleFilter, setRoleFilter] = useState('all');
  const [modal, setModal] = useState<Partial<User> | null>(null);
  const [flashId, setFlashId] = useState<number | null>(null);

  const filtered = useMemo(() => {
    return db.users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (debouncedSearch.trim()) {
        const q = debouncedSearch.toLowerCase();
        return u.full_name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
      }
      return true;
    });
  }, [db.users, roleFilter, debouncedSearch]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modal?.full_name || !modal.email) return;
    upsertUser({
      id_user: modal.id_user,
      full_name: modal.full_name,
      email: modal.email,
      role: modal.id_user ? ((modal.role as UserRole) ?? 'customer') : 'customer',
      phone: modal.phone?.trim() || null,
      account_status: (modal.account_status as AccountStatus) ?? 'active',
    });
    setModal(null);
  };

  return (
    <BackOfficeLayout title="Pengguna">
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5 justify-between">
          <div className="flex flex-1 gap-2 max-w-md">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama atau email..."
                className="w-full h-9 pl-9 pr-3 rounded-xl bg-[#121218] border border-white/8 text-xs text-white focus:outline-none focus:border-[#FF6B00]"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-9 px-3 rounded-xl bg-[#121218] border border-white/8 text-xs text-zinc-200 cursor-pointer"
            >
              <option value="all">Semua ({db.users.length})</option>
              <option value="customer">Pelanggan</option>
              <option value="admin">Admin</option>
              <option value="finance">Finance</option>
              <option value="management">Manajemen</option>
            </select>
          </div>

          <button
            onClick={() => setModal({ role: 'customer', account_status: 'active' })}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#FF6B00] hover:bg-[#FF8224] text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Akun
          </button>
        </div>

        <div className="rounded-xl bg-[#121218] border border-white/8 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/8 text-[11px] text-zinc-500 uppercase">
                  <th className="py-2.5 px-3.5">Nama</th>
                  <th className="py-2.5 px-3.5">Email</th>
                  <th className="py-2.5 px-3.5">Telepon</th>
                  <th className="py-2.5 px-3.5">Role</th>
                  <th className="py-2.5 px-3.5">Status</th>
                  <th className="py-2.5 px-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6 text-xs">
                {filtered.map((u) => {
                  const isActive = u.account_status === 'active';
                  return (
                    <tr
                      key={u.id_user}
                      className={`hover:bg-white/[0.02] ${
                        flashId === u.id_user ? 'animate-row-flash' : ''
                      }`}
                    >
                      <td className="py-2.5 px-3.5 font-semibold text-white">{u.full_name}</td>
                      <td className="py-2.5 px-3.5 font-mono text-zinc-400">{u.email}</td>
                      <td className="py-2.5 px-3.5 font-mono text-zinc-400">{u.phone ?? '—'}</td>
                      <td className="py-2.5 px-3.5 text-zinc-300">{ROLE_LABELS[u.role]}</td>
                      <td className="py-2.5 px-3.5">
                        <StatusBadge status={u.account_status} />
                      </td>
                      <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setModal(u)}
                            className="p-1.5 rounded-lg bg-white/6 hover:bg-white/12 text-zinc-300 cursor-pointer"
                            title="Edit Akun"
                            aria-label="Edit Akun"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={isActive}
                            onClick={() => {
                              toggleUserStatus(u.id_user);
                              setFlashId(u.id_user);
                              setTimeout(
                                () => setFlashId((cur) => (cur === u.id_user ? null : cur)),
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
                            onClick={() => {
                              const res = deleteUser(u.id_user);
                              if (!res.ok) pushToast(res.error ?? 'Gagal menghapus akun', 'error');
                            }}
                            className="p-1.5 rounded-lg bg-white/6 hover:bg-rose-500/20 text-zinc-400 hover:text-rose-400 cursor-pointer"
                            title="Hapus Akun"
                            aria-label="Hapus Akun"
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
      </div>

      {modal && (
        <div className="fixed inset-0 z-[70] bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-md rounded-2xl bg-[#121218] border border-white/10 p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-white">
              {modal.id_user ? 'Edit Akun' : 'Tambah Akun'}
            </h3>
            <input
              required
              placeholder="Nama Lengkap"
              value={modal.full_name ?? ''}
              onChange={(e) => setModal({ ...modal, full_name: e.target.value })}
              className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
            />
            <input
              required
              type="email"
              placeholder="Email (.test)"
              value={modal.email ?? ''}
              onChange={(e) => setModal({ ...modal, email: e.target.value })}
              className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
            />
            <input
              placeholder="No. Telepon (opsional)"
              value={modal.phone ?? ''}
              onChange={(e) => setModal({ ...modal, phone: e.target.value })}
              className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
            />
            <select
              value={modal.account_status ?? 'active'}
              onChange={(e) =>
                setModal({ ...modal, account_status: e.target.value as AccountStatus })
              }
              className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
            >
              <option value="active">Aktif</option>
              <option value="inactive">Nonaktif</option>
              <option value="suspended">Ditangguhkan</option>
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
                onClick={() => setModal(null)}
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
