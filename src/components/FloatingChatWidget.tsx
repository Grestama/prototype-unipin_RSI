import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle, X, Send, Bot, ExternalLink, ArrowUpRight } from 'lucide-react';
import { useDb } from '../store/dbStore';

interface FloatingChatWidgetProps {
  aboveBottomBar?: boolean;
}

export const FloatingChatWidget: React.FC<FloatingChatWidgetProps> = ({ aboveBottomBar = false }) => {
  const { db, currentUser, createSupportTicket, escalateTicket } = useDb();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);

  const latestTicket = useMemo(() => {
    return db.support_tickets
      .filter((t) => t.id_customer === currentUser.id_user)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  }, [db.support_tickets, currentUser.id_user]);

  const responses = useMemo(() => {
    if (!latestTicket) return [];
    return db.ai_responses
      .filter((r) => r.id_ticket === latestTicket.id_ticket)
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
  }, [db.ai_responses, latestTicket]);

  const sendQuickPrompt = (subject: string, question: string) => {
    setTyping(true);
    setTimeout(() => {
      createSupportTicket({ orderId: null, subject, question });
      setTyping(false);
    }, 360);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const clean = text.trim();
    setText('');
    setTyping(true);
    setTimeout(() => {
      createSupportTicket({
        orderId: null,
        subject: clean.slice(0, 60),
        question: clean,
      });
      setTyping(false);
    }, 360);
  };

  const posClass = aboveBottomBar ? 'bottom-20 sm:bottom-24 right-4 sm:right-6' : 'bottom-5 right-5';

  return (
    <div className={`fixed z-50 flex flex-col items-end ${posClass}`}>
      {open && (
        <div className="mb-3 w-[340px] sm:w-[360px] rounded-2xl bg-[#1C2232] border border-white/12 shadow-2xl overflow-hidden animate-modal-pop">
          {/* Header */}
          <div className="px-4 py-3 bg-[#141824] border-b border-white/8 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#FF6B00]/15 text-[#FF6B00] flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">Bantuan UniPin</p>
                <p className="text-[10px] text-zinc-400">AI Simulasi · Siap Bantu</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => {
                  setOpen(false);
                  navigate('/support');
                }}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/6 cursor-pointer"
                title="Buka halaman Bantuan"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/6 cursor-pointer"
                aria-label="Tutup chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick Prompt Chips */}
          <div className="px-3.5 py-2.5 border-b border-white/6 flex flex-wrap gap-1.5 bg-[#141824]/50">
            {[
              { label: 'Cara cari User ID', q: 'Di mana letak User ID dan Server ID gim?' },
              { label: 'Cek status top-up', q: 'Berapa lama pengiriman top-up setelah bayar?' },
              { label: 'Info refund', q: 'Bagaimana alur refund jika pengiriman gagal?' },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => sendQuickPrompt(item.label, item.q)}
                className="text-[10px] font-medium px-2.5 py-1 rounded-full bg-white/6 hover:bg-[#FF6B00]/20 hover:text-[#FF6B00] text-zinc-300 transition-colors cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Thread Preview */}
          <div className="p-3.5 space-y-2.5 max-h-60 overflow-y-auto">
            {!latestTicket ? (
              <p className="text-xs text-zinc-400 text-center py-6">
                Tanyakan kendala top-up, pembayaran, atau pilih topik cepat di atas.
              </p>
            ) : (
              <>
                <div className="rounded-xl bg-[#141824] px-3 py-2 text-xs text-zinc-200 ml-6">
                  {latestTicket.question}
                </div>
                {responses.map((r) => (
                  <div
                    key={r.id_response}
                    className={`rounded-xl px-3 py-2 text-xs mr-4 border ${
                      r.responder_type === 'ai'
                        ? 'bg-sky-500/10 border-sky-500/20 text-zinc-100'
                        : 'bg-[#FF6B00]/12 border-[#FF6B00]/25 text-white'
                    }`}
                  >
                    <p className="text-[10px] font-semibold mb-0.5 text-sky-300">
                      {r.responder_type === 'ai' ? 'AI Simulasi' : 'Admin'}
                    </p>
                    {r.response_text}
                  </div>
                ))}
                {typing && (
                  <div className="inline-flex items-center gap-1 rounded-xl px-3 py-2 bg-sky-500/10 border border-sky-500/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-300 animate-typing-dot" />
                    <span
                      style={{ animationDelay: '150ms' }}
                      className="w-1.5 h-1.5 rounded-full bg-sky-300 animate-typing-dot"
                    />
                    <span
                      style={{ animationDelay: '300ms' }}
                      className="w-1.5 h-1.5 rounded-full bg-sky-300 animate-typing-dot"
                    />
                  </div>
                )}
                {latestTicket.ticket_status === 'answered_by_ai' && !typing && (
                  <button
                    onClick={() => escalateTicket(latestTicket.id_ticket)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#FF6B00] hover:underline cursor-pointer"
                  >
                    Eskalasi ke Admin
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                )}
              </>
            )}
          </div>

          {/* Input */}
          <form onSubmit={handleSubmit} className="p-3 border-t border-white/8 flex gap-2 bg-[#141824]">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Tulis pertanyaan..."
              className="flex-1 h-9 px-3 rounded-xl bg-[#1C2232] border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#FF6B00]"
            />
            <button
              type="submit"
              className="h-9 px-3 rounded-xl bg-[#FF6B00] hover:bg-[#FF8224] text-white flex items-center justify-center cursor-pointer"
              aria-label="Kirim"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Pill Trigger */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="ml-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#FF6B00] hover:bg-[#FF8224] text-white text-xs font-bold shadow-xl shadow-[#FF6B00]/30 hover:scale-105 active:scale-95 transition-all cursor-pointer"
      >
        <MessageCircle className="w-4 h-4 fill-white/20" />
        Chat
      </button>
    </div>
  );
};
