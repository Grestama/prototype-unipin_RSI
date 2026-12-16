import React, { useState, useMemo } from 'react';
import { Bot, UserCheck, Send, Trash2 } from 'lucide-react';
import { useDb } from '../../store/dbStore';
import { BackOfficeLayout } from '../../components/BackOfficeLayout';
import { StatusBadge } from '../../components/StatusBadge';
import { formatDateTime } from '../../utils/format';
import { TicketStatus } from '../../types/db';

export const AdminSupport: React.FC = () => {
  const { db, adminReplyTicket, adminUpdateTicketStatus, deleteSupportTicket } = useDb();
  const [filter, setFilter] = useState<'attention' | 'all'>('attention');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [replyText, setReplyText] = useState('');

  const userMap = useMemo(() => new Map(db.users.map((u) => [u.id_user, u])), [db.users]);

  const tickets = useMemo(() => {
    return db.support_tickets
      .filter((t) =>
        filter === 'attention'
          ? ['open', 'escalated', 'answered_by_ai'].includes(t.ticket_status)
          : true
      )
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [db.support_tickets, filter]);

  const activeTicket =
    tickets.find((t) => t.id_ticket === selectedId) ?? tickets[0] ?? null;

  const responses = useMemo(() => {
    if (!activeTicket) return [];
    return db.ai_responses
      .filter((r) => r.id_ticket === activeTicket.id_ticket)
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
  }, [db.ai_responses, activeTicket]);

  const sendReply = (resolve: boolean) => {
    if (!activeTicket || !replyText.trim()) return;
    adminReplyTicket(activeTicket.id_ticket, replyText, resolve);
    setReplyText('');
  };

  return (
    <BackOfficeLayout title="Tiket Bantuan">
      <div className="space-y-3">
        <div className="flex gap-1.5">
          <button
            onClick={() => setFilter('attention')}
            className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
              filter === 'attention'
                ? 'bg-[#FF6B00] text-white font-semibold'
                : 'bg-[#121218] text-zinc-400 border border-white/6'
            }`}
          >
            Perlu Tindak Lanjut
          </button>
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
              filter === 'all'
                ? 'bg-[#FF6B00] text-white font-semibold'
                : 'bg-[#121218] text-zinc-400 border border-white/6'
            }`}
          >
            Semua ({db.support_tickets.length})
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 min-h-[460px]">
          <div className="md:col-span-5 rounded-xl bg-[#121218] border border-white/8 overflow-hidden divide-y divide-white/6 max-h-[540px] overflow-y-auto">
            {tickets.map((t) => (
              <button
                key={t.id_ticket}
                onClick={() => setSelectedId(t.id_ticket)}
                className={`w-full p-3.5 text-left cursor-pointer ${
                  activeTicket?.id_ticket === t.id_ticket
                    ? 'bg-white/[0.05]'
                    : 'hover:bg-white/[0.02]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-[11px] font-medium text-zinc-300">
                    {userMap.get(t.id_customer)?.full_name}
                  </span>
                  <StatusBadge status={t.ticket_status} context="ticket" />
                </div>
                <p className="text-xs font-semibold text-white line-clamp-1">{t.subject}</p>
                <p className="text-[11px] text-zinc-500 mt-0.5">{formatDateTime(t.created_at)}</p>
              </button>
            ))}
          </div>

          <div className="md:col-span-7 rounded-xl bg-[#121218] border border-white/8 p-4 flex flex-col justify-between gap-3.5">
            {!activeTicket ? (
              <p className="text-xs text-zinc-500 m-auto">Pilih tiket.</p>
            ) : (
              <>
                <div className="space-y-3 overflow-y-auto max-h-[380px]">
                  <div className="pb-3 border-b border-white/8 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-white">{activeTicket.subject}</h2>
                    <div className="flex items-center gap-1.5">
                      <select
                        value={activeTicket.ticket_status}
                        onChange={(e) =>
                          adminUpdateTicketStatus(
                            activeTicket.id_ticket,
                            e.target.value as TicketStatus
                          )
                        }
                        className="h-7 px-2 rounded-lg bg-[#191922] border border-white/10 text-[11px] text-zinc-200 cursor-pointer"
                        aria-label="Ubah status tiket"
                      >
                        <option value="open">Open</option>
                        <option value="answered_by_ai">Dijawab AI</option>
                        <option value="escalated">Eskalasi</option>
                        <option value="resolved">Selesai</option>
                        <option value="closed">Ditutup</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          deleteSupportTicket(activeTicket.id_ticket);
                          setSelectedId(null);
                        }}
                        className="p-1.5 rounded-lg bg-white/6 hover:bg-rose-500/20 text-zinc-400 hover:text-rose-400 cursor-pointer"
                        title="Hapus Tiket"
                        aria-label="Hapus Tiket"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#191922] p-3 text-xs text-zinc-200">
                    {activeTicket.question}
                  </div>
                  {responses.map((r) => (
                    <div
                      key={r.id_response}
                      className={`rounded-xl p-3 text-xs border ${
                        r.responder_type === 'ai'
                          ? 'bg-sky-500/8 border-sky-500/20 text-zinc-200'
                          : 'bg-[#FF6B00]/10 border-[#FF6B00]/25 text-zinc-100'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold mb-1">
                        {r.responder_type === 'ai' ? (
                          <>
                            <Bot className="w-3.5 h-3.5 text-sky-400" />
                            <span className="text-sky-300">AI Simulasi</span>
                          </>
                        ) : (
                          <>
                            <UserCheck className="w-3.5 h-3.5 text-[#FF6B00]" />
                            <span className="text-[#FF6B00]">Admin</span>
                          </>
                        )}
                      </div>
                      <p>{r.response_text}</p>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-white/8 space-y-2">
                  <textarea
                    rows={2}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Tulis balasan Admin..."
                    className="w-full p-2.5 rounded-xl bg-[#191922] border border-white/10 text-xs text-white focus:outline-none focus:border-[#FF6B00]"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => sendReply(true)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#FF8224] text-white text-xs font-bold cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Balas & Selesaikan
                    </button>
                    <button
                      onClick={() => sendReply(false)}
                      className="px-4 py-2 rounded-xl bg-[#191922] text-zinc-200 text-xs font-medium cursor-pointer"
                    >
                      Balas Saja
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </BackOfficeLayout>
  );
};
