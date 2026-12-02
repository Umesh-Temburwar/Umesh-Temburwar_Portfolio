import { useCallback, useEffect, useState } from 'react';
import { Check, Loader2, Mail, MailOpen, RefreshCw, Trash2 } from 'lucide-react';
import { inputCls, textareaCls, type PortfolioData } from '@/lib/adminApi';
import {
  deleteContactMessage,
  fetchContactMessages,
  updateContactMessageStatus,
  type ContactMessage,
} from '@/lib/supabase';
import { AdminCard, Field } from './AdminPrimitives';

interface Props {
  draft: PortfolioData;
  onChange: (next: PortfolioData) => void;
  mode?: 'contact-and-inbox' | 'inbox-only';
}

export function AdminContactInboxTab({
  draft,
  onChange,
  mode = 'contact-and-inbox',
}: Props) {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadMessages = useCallback(async () => {
    setLoading(true);
    const res = await fetchContactMessages();
    setMessages(res.messages || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    fetchContactMessages().then((res) => {
      if (!active) return;
      setMessages(res.messages || []);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleToggleStatus = async (msg: ContactMessage) => {
    const nextStatus = msg.status === 'unread' ? 'read' : 'unread';
    setBusyId(msg.id);
    const res = await updateContactMessageStatus(msg.id, nextStatus);
    setBusyId(null);
    if (res.success) {
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, status: nextStatus } : m))
      );
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    const res = await deleteContactMessage(id);
    setBusyId(null);
    if (res.success) {
      setMessages((prev) => prev.filter((m) => m.id !== id));
    }
  };

  const unreadCount = messages.filter((m) => m.status === 'unread').length;
  const filtered = messages.filter((m) => {
    if (filter === 'all') return true;
    return m.status === filter;
  });

  const updateContact = (patch: Partial<PortfolioData['contact']>) =>
    onChange({ ...draft, contact: { ...draft.contact, ...patch } });

  return (
    <div className="space-y-6">
      {mode === 'contact-and-inbox' && (
        <AdminCard
          title="07 / Contact Section Copy & Details"
          description="Edit your public email, phone number, and contact callout."
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Section Tag">
              <input
                type="text"
                value={draft.contact.tag}
                onChange={(e) => updateContact({ tag: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="Heading">
              <input
                type="text"
                value={draft.contact.heading}
                onChange={(e) => updateContact({ heading: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="Public Email">
              <input
                type="email"
                value={draft.contact.email}
                onChange={(e) => updateContact({ email: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="Phone">
              <input
                type="text"
                value={draft.contact.phone}
                onChange={(e) => updateContact({ phone: e.target.value })}
                className={inputCls}
              />
            </Field>
          </div>
          <Field label="Contact Intro Description">
            <textarea
              value={draft.contact.description}
              onChange={(e) => updateContact({ description: e.target.value })}
              className={textareaCls}
            />
          </Field>
          <Field label="Short Footer / Availability Message">
            <input
              type="text"
              value={draft.contact.message}
              onChange={(e) => updateContact({ message: e.target.value })}
              className={inputCls}
            />
          </Field>
        </AdminCard>
      )}

      <AdminCard
        title={`Contact Inbox (${unreadCount} unread / ${messages.length} total)`}
        description="Messages submitted through /contact and stored in Supabase contact_messages."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'unread', 'read'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                  filter === tab
                    ? 'bg-[#FF7A1A] text-black font-semibold'
                    : 'border border-white/10 text-zinc-400 hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
            <button
              type="button"
              onClick={() => void loadMessages()}
              className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2.5 py-1 text-xs text-zinc-300 hover:bg-white/5"
            >
              <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        }
      >
        {loading ? (
          <div className="flex items-center justify-center py-10 text-xs text-zinc-400 gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-[#FF7A1A]" />
            Loading messages...
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/10 p-8 text-center text-xs text-zinc-500">
            No {filter === 'all' ? '' : filter} contact messages found.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((msg) => {
              const isUnread = msg.status === 'unread';
              return (
                <div
                  key={msg.id}
                  className={`rounded-xl border p-4 space-y-2 transition-colors ${
                    isUnread
                      ? 'border-[#FF7A1A]/40 bg-[#FF7A1A]/[0.04]'
                      : 'border-white/10 bg-[#0A0A0B]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white">{msg.name}</span>
                        {isUnread && (
                          <span className="rounded-full bg-[#FF7A1A]/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#FF7A1A]">
                            Unread
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-400">
                        <a href={`mailto:${msg.email}`} className="hover:text-[#FF7A1A]">
                          {msg.email}
                        </a>{' '}
                        · {new Date(msg.created_at).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busyId === msg.id}
                        onClick={() => void handleToggleStatus(msg)}
                        className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-zinc-200 hover:bg-white/10"
                      >
                        {isUnread ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-400" />
                            Mark Read
                          </>
                        ) : (
                          <>
                            <Mail className="h-3 w-3 text-zinc-400" />
                            Mark Unread
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === msg.id}
                        onClick={() => void handleDelete(msg.id)}
                        className="rounded-md border border-white/10 p-1.5 text-zinc-400 hover:border-red-500/40 hover:text-red-400"
                        title="Delete message"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {msg.subject && (
                    <p className="text-xs font-medium text-zinc-200 flex items-center gap-1.5">
                      <MailOpen className="h-3.5 w-3.5 text-[#FF7A1A]" />
                      {msg.subject}
                    </p>
                  )}
                  <p className="whitespace-pre-wrap text-xs leading-relaxed text-zinc-300">
                    {msg.message}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </AdminCard>
    </div>
  );
}
