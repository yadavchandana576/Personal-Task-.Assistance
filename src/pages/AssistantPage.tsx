import { useEffect, useRef, useState } from 'react';
import { Bot, CalendarPlus, Check, KeyRound, ListPlus, RefreshCw, Send, Sparkles, User, X } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog, EventPreviewCard } from '@/components/ui/ConfirmDialog';
import { useTasks } from '@/hooks/useTasks';
import { useEvents } from '@/hooks/useEvents';
import { aiExtract, getStoredApiKey, setStoredApiKey } from '@/services/aiAssistant';
import type { AiExtractionResult, AiExtractedTask, AiExtractedEvent, Priority } from '@/types';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  extraction?: AiExtractionResult;
  dismissed?: boolean;
}

const EXAMPLES = [
  'Add prepare slides for the client meeting tomorrow, high priority',
  'Schedule lunch with Maria on Friday at 1 PM',
  'Remind me to pay the electricity bill in 3 days',
  'Create team stand-up Monday 9:30 AM to 10 AM',
];

export function AssistantPage() {
  const { add: addTask } = useTasks();
  const { add: addEvent } = useEvents();

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: "Hi! I'm your personal assistant. Tell me what you'd like to do in plain language - for example \"add a task\" or \"schedule a meeting\" - and I'll prepare it for your approval.",
    },
  ]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [taskEdits, setTaskEdits] = useState<Record<number, AiExtractedTask>>({});
  const [eventEdits, setEventEdits] = useState<Record<number, AiExtractedEvent>>({});
  const [eventConfirm, setEventConfirm] = useState<{ event: AiExtractedEvent; msgIdx: number } | null>(null);

  const [keyModalOpen, setKeyModalOpen] = useState(false);
  const [keyInput, setKeyInput] = useState('');
  const [hasKey, setHasKey] = useState(() => getStoredApiKey() !== null);

  const bottomRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, thinking]);

  const resetExtractionState = () => {
    setTaskEdits({});
    setEventEdits({});
    setSaveError(null);
  };

  const handleSend = async (raw?: string) => {
    const text = (raw ?? input).trim();
    if (!text || thinking) return;
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text }]);
    setThinking(true);
    resetExtractionState();
    try {
      const result = await aiExtract(text);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text:
            result.tasks.length || result.events.length
              ? 'Here is what I understood. Please review the details and approve each item before anything is saved.'
              : "I couldn't extract a task or event from that.",
          extraction: result,
        },
      ]);
    } catch {
      setMessages((prev) => [...prev, { role: 'assistant', text: 'Something went wrong while processing that. Please try again.' }]);
    } finally {
      setThinking(false);
    }
  };

  const getTask = (msgIdx: number, i: number): AiExtractedTask =>
    taskEdits[i] ?? messages[msgIdx].extraction!.tasks[i];

  const getEvent = (msgIdx: number, i: number): AiExtractedEvent =>
    eventEdits[i] ?? messages[msgIdx].extraction!.events[i];

  const approveTask = async (msgIdx: number, i: number) => {
    const t = getTask(msgIdx, i);
    if (!t.title.trim()) {
      setSaveError('The task needs a title before saving.');
      return;
    }
    setSaveError(null);
    try {
      await addTask({
        title: t.title.trim(),
        description: t.description ?? '',
        priority: t.priority,
        due_date: t.due_date,
        category: t.category ?? 'General',
        status: 'pending',
      });
      markSaved(msgIdx, 'task', i);
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'Could not save the task.');
    }
  };

  const approveEvent = async () => {
    if (!eventConfirm) return;
    const e = eventConfirm.event;
    setSaveError(null);
    try {
      await addEvent({
        title: e.title.trim(),
        description: e.description ?? '',
        event_date: e.event_date,
        start_time: e.start_time,
        end_time: e.end_time,
        location: e.location ?? '',
      });
      markSaved(eventConfirm.msgIdx, 'event', eventIdx(eventConfirm.msgIdx, e));
      setEventConfirm(null);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save the event.');
      setEventConfirm(null);
    }
  };

  const eventIdx = (msgIdx: number, e: AiExtractedEvent) =>
    messages[msgIdx].extraction!.events.indexOf(e);

  const markSaved = (msgIdx: number, kind: 'task' | 'event', i: number) => {
    setMessages((prev) =>
      prev.map((m, idx) => {
        if (idx !== msgIdx || !m.extraction) return m;
        if (kind === 'task') {
          const tasks = m.extraction.tasks.filter((_, ti) => ti !== i);
          return { ...m, extraction: { ...m.extraction, tasks } };
        }
        const events = m.extraction.events.filter((_, ei) => ei !== i);
        return { ...m, extraction: { ...m.extraction, events } };
      })
    );
  };

  const discardAll = (msgIdx: number) => {
    setMessages((prev) => prev.map((m, idx) => (idx === msgIdx ? { ...m, dismissed: true } : m)));
  };

  const saveKey = () => {
    setStoredApiKey(keyInput.trim() || null);
    setHasKey(getStoredApiKey() !== null);
    setKeyModalOpen(false);
    setKeyInput('');
  };

  return (
    <div className="flex h-[calc(100vh-9rem)] flex-col space-y-4 lg:h-[calc(100vh-8rem)]">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-800">
            <Bot className="h-6 w-6 text-indigo-500" /> AI Personal Assistant
          </h1>
          <p className="mt-1 text-sm text-slate-500">Describe tasks or events naturally. Nothing is saved until you approve it.</p>
        </div>
        <button
          onClick={() => setKeyModalOpen(true)}
          className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${
            hasKey
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
              : 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100'
          }`}
        >
          <KeyRound className="h-3.5 w-3.5" />
          {hasKey ? 'AI mode: OpenAI key configured' : 'Demo mode: fallback parser'}
        </button>
      </header>

      <div className="flex min-h-0 flex-1 flex-col rounded-2xl bg-white shadow-sm ring-1 ring-slate-100">
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
          {messages.map((msg, msgIdx) => (
            <div key={msgIdx} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : ''}`}>
              {msg.role === 'assistant' && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-indigo-500 shadow-md">
                  <Bot className="h-4 w-4 text-white" />
                </div>
              )}
              <div className={`max-w-[85%] sm:max-w-[75%]`}>
                <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'rounded-br-md bg-gradient-to-r from-purple-500 to-indigo-500 text-white shadow-md'
                    : 'rounded-bl-md bg-indigo-50/70 text-slate-700 ring-1 ring-indigo-100'
                }`}>
                  {msg.text}
                </div>

                {msg.extraction && !msg.dismissed && (
                  <div className="mt-3 space-y-3">
                    <div className="flex items-center gap-2 text-xs">
                      {msg.extraction.source === 'fallback' ? (
                        <span className="rounded-full bg-amber-50 px-2.5 py-1 font-medium text-amber-600 ring-1 ring-inset ring-amber-200">
                          Fallback parser (no AI key configured)
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-medium text-emerald-600 ring-1 ring-inset ring-emerald-200">
                          Extracted with OpenAI
                        </span>
                      )}
                    </div>

                    {saveError && <p className="rounded-xl bg-rose-50 border border-rose-100 px-3 py-2 text-xs text-rose-600">{saveError}</p>}

                    {msg.extraction.tasks.map((_, i) => {
                      const t = getTask(msgIdx, i);
                      return (
                        <div key={`t-${i}`} className="rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm">
                          <div className="mb-3 flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-indigo-500">
                              <ListPlus className="h-3.5 w-3.5" /> Proposed task
                            </span>
                          </div>
                          <div className="space-y-2.5">
                            <input
                              value={t.title}
                              onChange={(e) => setTaskEdits({ ...taskEdits, [i]: { ...t, title: e.target.value } })}
                              placeholder="Task title"
                              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100"
                            />
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                              <select
                                value={t.priority}
                                onChange={(e) => setTaskEdits({ ...taskEdits, [i]: { ...t, priority: e.target.value as Priority } })}
                                className="rounded-xl border border-slate-200 px-2.5 py-2 text-sm text-slate-600 outline-none focus:border-indigo-300"
                              >
                                <option value="high">High priority</option>
                                <option value="medium">Medium priority</option>
                                <option value="low">Low priority</option>
                              </select>
                              <input
                                type="date"
                                value={t.due_date ?? ''}
                                onChange={(e) => setTaskEdits({ ...taskEdits, [i]: { ...t, due_date: e.target.value || null } })}
                                className="rounded-xl border border-slate-200 px-2.5 py-2 text-sm text-slate-600 outline-none focus:border-indigo-300"
                              />
                              <input
                                value={t.category ?? ''}
                                onChange={(e) => setTaskEdits({ ...taskEdits, [i]: { ...t, category: e.target.value } })}
                                placeholder="Category"
                                className="rounded-xl border border-slate-200 px-2.5 py-2 text-sm text-slate-600 outline-none focus:border-indigo-300"
                              />
                            </div>
                            <div className="flex justify-end gap-2 pt-1">
                              <button
                                onClick={() => markSaved(msgIdx, 'task', i)}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-50 transition-colors"
                              >
                                <X className="h-3.5 w-3.5" /> Discard
                              </button>
                              <button
                                onClick={() => approveTask(msgIdx, i)}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-500 px-3.5 py-1.5 text-xs font-semibold text-white shadow-md transition-all hover:shadow-lg active:scale-[0.98]"
                              >
                                <Check className="h-3.5 w-3.5" /> Approve & save
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    {msg.extraction.events.map((_, i) => {
                      const ev = getEvent(msgIdx, i);
                      return (
                        <div key={`e-${i}`} className="rounded-2xl border border-purple-100 bg-white p-4 shadow-sm">
                          <span className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-purple-500">
                            <CalendarPlus className="h-3.5 w-3.5" /> Proposed event
                          </span>
                          <EventPreviewCard event={{ ...ev, description: ev.description ?? '', location: ev.location ?? '' }} />
                          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <input
                              type="date"
                              value={ev.event_date}
                              onChange={(e) => setEventEdits({ ...eventEdits, [i]: { ...ev, event_date: e.target.value } })}
                              className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-600 outline-none focus:border-indigo-300"
                            />
                            <div className="flex items-center gap-2">
                              <input
                                type="time"
                                value={ev.start_time}
                                onChange={(e) => setEventEdits({ ...eventEdits, [i]: { ...ev, start_time: e.target.value } })}
                                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-600 outline-none focus:border-indigo-300"
                              />
                              <span className="text-xs text-slate-400">to</span>
                              <input
                                type="time"
                                value={ev.end_time}
                                onChange={(e) => setEventEdits({ ...eventEdits, [i]: { ...ev, end_time: e.target.value } })}
                                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-600 outline-none focus:border-indigo-300"
                              />
                            </div>
                            <input
                              value={ev.title}
                              onChange={(e) => setEventEdits({ ...eventEdits, [i]: { ...ev, title: e.target.value } })}
                              placeholder="Event title"
                              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-indigo-300 sm:col-span-2"
                            />
                            <input
                              value={ev.location ?? ''}
                              onChange={(e) => setEventEdits({ ...eventEdits, [i]: { ...ev, location: e.target.value } })}
                              placeholder="Location (optional)"
                              className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-600 outline-none focus:border-indigo-300 sm:col-span-2"
                            />
                          </div>
                          <div className="mt-3 flex justify-end gap-2">
                            <button
                              onClick={() => markSaved(msgIdx, 'event', i)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-50 transition-colors"
                            >
                              <X className="h-3.5 w-3.5" /> Discard
                            </button>
                            <button
                              onClick={() => setEventConfirm({ event: ev, msgIdx })}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-500 px-3.5 py-1.5 text-xs font-semibold text-white shadow-md transition-all hover:shadow-lg active:scale-[0.98]"
                            >
                              <Check className="h-3.5 w-3.5" /> Review & confirm
                            </button>
                          </div>
                        </div>
                      );
                    })}

                    {(msg.extraction.tasks.length > 0 || msg.extraction.events.length > 0) && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-indigo-50/60 px-3 py-2">
                        <p className="text-xs text-slate-500">Nothing is saved until you approve each item.</p>
                        <button onClick={() => discardAll(msgIdx)} className="text-xs font-medium text-slate-400 hover:text-slate-600">
                          Discard all
                        </button>
                      </div>
                    )}

                    {msg.extraction.suggestions.length > 0 && (
                      <ul className="space-y-1 rounded-xl bg-slate-50 px-3 py-2.5">
                        {msg.extraction.suggestions.map((s, si) => (
                          <li key={si} className="text-xs text-slate-500">{s}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
              {msg.role === 'user' && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
                  <User className="h-4 w-4 text-slate-500" />
                </div>
              )}
            </div>
          ))}

          {thinking && (
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <RefreshCw className="h-4 w-4 animate-spin" /> Assistant is thinking...
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="border-t border-slate-100 p-3 sm:p-4">
          <div className="mb-2 flex flex-wrap gap-1.5">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                onClick={() => handleSend(ex)}
                disabled={thinking}
                className="rounded-full bg-indigo-50 px-3 py-1 text-xs text-indigo-600 ring-1 ring-inset ring-indigo-100 transition-colors hover:bg-indigo-100 disabled:opacity-50"
              >
                {ex}
              </button>
            ))}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} className="flex items-center gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. Add a dentist appointment tomorrow at 2 PM, high priority"
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm text-slate-700 placeholder:text-slate-400 outline-none transition-all focus:border-indigo-300 focus:bg-white focus:ring-4 focus:ring-indigo-100"
            />
            <button
              type="submit"
              disabled={thinking || !input.trim()}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-purple-500 to-indigo-500 text-white shadow-md transition-all hover:shadow-lg active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Event save confirmation - required before any event is created */}
      <ConfirmDialog
        open={eventConfirm !== null}
        title="Confirm event creation"
        message="Do you want to add this event to your calendar?"
        confirmLabel="Yes, create event"
        onConfirm={approveEvent}
        onCancel={() => setEventConfirm(null)}
      >
        {eventConfirm && <EventPreviewCard event={{ ...eventConfirm.event, description: eventConfirm.event.description ?? '', location: eventConfirm.event.location ?? '' }} />}
      </ConfirmDialog>

      {/* API key modal */}
      <Modal open={keyModalOpen} onClose={() => setKeyModalOpen(false)} title="AI connection" maxWidth="max-w-md">
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            To use OpenAI-powered extraction, paste an OpenAI API key. It is stored only in this browser. Without a key, the
            assistant runs in <strong>demo mode</strong> with a clearly labelled fallback parser that works offline.
          </p>
          <input
            type="password"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            placeholder="sk-..."
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100"
          />
          <div className="flex justify-between gap-3">
            <button
              onClick={() => { setStoredApiKey(null); setHasKey(false); setKeyModalOpen(false); }}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-500 hover:bg-slate-50 transition-colors"
            >
              Use demo mode
            </button>
            <button
              onClick={saveKey}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-500 px-5 py-2 text-sm font-semibold text-white shadow-md transition-all hover:shadow-lg active:scale-[0.98]"
            >
              <Sparkles className="h-4 w-4" /> Save key
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
