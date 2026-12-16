import React, { useState, useMemo } from 'react';
import { Plus, Bot, UserCheck, ArrowUpRight } from 'lucide-react';
import { useDb } from '../../store/dbStore';
import { TopNav } from '../../components/TopNav';
import { StatusBadge } from '../../components/StatusBadge';
import { AmbientBackground } from '../../components/AmbientBackground';
import { formatDateTime } from '../../utils/format';

export const SupportPage: React.FC = () => {
  const { db, currentUser, createSupportTicket, escalateTicket } = useDb();

  const myTickets = useMemo(
    () =>
      db.support_tickets
        .filter((t) => t.id_customer === currentUser.id_user)
        .sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [db.support_tickets, currentUser.id_user]
  );

  const myOrders = useMemo(
    () => db.orders.filter((o) => o.id_customer === currentUser.id_user),
    [db.orders, currentUser.id_user]
  );

  const [selectedId, setSelectedId] = useState<number | null>(myTickets[0]?.id_ticket ?? null);
  const [modalOpen, setModalOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [question, setQuestion] = useState('');
  const [orderId, setOrderId] = useState<string>('');

  const activeTicket = myTickets.find((t) => t.id_ticket === selectedId) ?? myTickets[0] ?? null;

  const responses = useMemo(() => {
    if (!activeTicket) return [];
    return db.ai_responses
      .filter((r) => r.id_ticket === activeTicket.id_ticket)
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
  }, [db.ai_responses, activeTicket]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !question.trim()) return;
    const res = createSupportTicket({
      orderId: orderId ? Number(orderId) : null,
      subject,
      question,
    });
    if (res.ticket) {
      setSelectedId(res.ticket.id_ticket);
      setSubject('');
      setQuestion('');
      setOrderId('');
      setModalOpen(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#141824] flex flex-col relative">
      <AmbientBackground />
      <TopNav />
      <main className="relative z-10 flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-8 space-y-5 animate-page-enter">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-white">Bantuan</h1>
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#FF8224] text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Buat Tiket
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 min-h-[460px]">
          {/* Left list */}
          <div className="md:col-span-4 rounded-2xl bg-[#121218] border border-white/8 overflow-hidden flex flex-col">
            {myTickets.length === 0 ? (
              <p className="p-6 text-xs text-zinc-500">Belum ada tiket.</p>
            ) : (
              <div className="divide-y divide-white/6">
                {myTickets.map((t) => (
                  <button
                    key={t.id_ticket}
                    onClick={() => setSelectedId(t.id_ticket)}
                    className={`w-full p-4 text-left transition-colors cursor-pointer ${
                      activeTicket?.id_ticket === t.id_ticket ? 'bg-white/[0.05]' : 'hover:bg-white/[0.02]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[11px] font-mono text-zinc-500">#{t.id_ticket}</span>
                      <StatusBadge status={t.ticket_status} context="ticket" />
                    </div>
                    <p className="text-xs font-semibold text-white line-clamp-1">{t.subject}</p>
                    <p className="text-[11px] text-zinc-500 mt-1">{formatDateTime(t.created_at)}</p>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right thread */}
          <div className="md:col-span-8 rounded-2xl bg-[#121218] border border-white/8 p-5 flex flex-col justify-between">
            {!activeTicket ? (
              <p className="text-xs text-zinc-500 m-auto">Pilih tiket untuk melihat percakapan.</p>
            ) : (
              <div className="space-y-4">
                <div className="pb-3 border-b border-white/8 flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold text-white">{activeTicket.subject}</h2>
                    <p className="text-[11px] text-zinc-500 mt-0.5">{formatDateTime(activeTicket.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={activeTicket.ticket_status} context="ticket" />
                    {['open', 'answered_by_ai'].includes(activeTicket.ticket_status) && (
                      <button
                        onClick={() => escalateTicket(activeTicket.id_ticket)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/6 hover:bg-white/12 text-[11px] font-medium text-zinc-200 cursor-pointer"
                      >
                        Eskalasi
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Customer Question */}
                <div className="rounded-xl bg-[#191922] border border-white/6 p-3.5 text-xs text-zinc-200">
                  {activeTicket.question}
                </div>

                {/* Responses */}
                <div className="space-y-3">
                  {responses.map((r) => (
                    <div
                      key={r.id_response}
                      className={`rounded-xl p-3.5 text-xs border ${
                        r.responder_type === 'ai'
                          ? 'bg-sky-500/8 border-sky-500/20 text-zinc-200'
                          : 'bg-[#FF6B00]/10 border-[#FF6B00]/25 text-zinc-100'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold">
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
                        </span>
                        <span className="text-[10px] text-zinc-500">{formatDateTime(r.created_at)}</span>
                      </div>
                      <p className="leading-relaxed">{r.response_text}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {modalOpen && (
        <div className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-md rounded-2xl bg-[#121218] border border-white/10 p-6 space-y-4"
          >
            <h3 className="text-base font-bold text-white">Buat Tiket Bantuan</h3>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Order Terkait (opsional)</label>
              <select
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white focus:outline-none focus:border-[#FF6B00]"
              >
                <option value="">Pertanyaan Umum</option>
                {myOrders.map((o) => (
                  <option key={o.id_order} value={o.id_order}>
                    {o.order_code} · {o.product_name_snapshot}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Subjek *</label>
              <input
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Contoh: Status pengiriman top-up"
                className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white focus:outline-none focus:border-[#FF6B00]"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Pertanyaan *</label>
              <textarea
                required
                rows={3}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Tuliskan kendala singkat..."
                className="w-full p-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white focus:outline-none focus:border-[#FF6B00]"
              />
            </div>
            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#FF8224] text-white text-xs font-bold cursor-pointer"
              >
                Kirim
              </button>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2.5 rounded-xl bg-[#191922] text-zinc-300 text-xs cursor-pointer"
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
