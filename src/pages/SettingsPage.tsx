import { useState } from 'react';
import { Bell, KeyRound, Moon, RotateCcw, Save, Settings as SettingsIcon, Sun, User } from 'lucide-react';
import { useSettings } from '@/hooks/useSettings';
import { getStoredApiKey, setStoredApiKey } from '@/services/aiAssistant';

const THEMES = [
  { id: 'light', label: 'Light', icon: Sun, preview: 'bg-white' },
  { id: 'lavender', label: 'Lavender', icon: Moon, preview: 'bg-purple-100' },
  { id: 'indigo', label: 'Indigo', icon: Moon, preview: 'bg-indigo-200' },
] as const;

export function SettingsPage() {
  const { settings, update, reset } = useSettings();
  const [apiKey, setApiKey] = useState('');
  const [saved, setSaved] = useState(false);

  const flashSaved = () => {
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-800">Settings</h1>
        <p className="mt-1 text-sm text-slate-500">Personalize how the app works for you.</p>
      </header>

      {saved && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-100 px-4 py-3 text-sm text-emerald-700">
          Settings saved.
        </div>
      )}

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100 sm:p-6">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <User className="h-4 w-4 text-indigo-500" /> Profile
        </h2>
        <div className="mt-4 space-y-4">
          <div>
            <label htmlFor="set-name" className="mb-1 block text-sm font-medium text-slate-600">Your name</label>
            <input
              id="set-name"
              type="text"
              value={settings.userName}
              onChange={(e) => update({ userName: e.target.value })}
              placeholder="What should we call you?"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-700 outline-none transition-all focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100 sm:max-w-sm"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="set-ws" className="mb-1 block text-sm font-medium text-slate-600">Workday starts</label>
              <input id="set-ws" type="time" value={settings.workDayStart} onChange={(e) => update({ workDayStart: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100" />
            </div>
            <div>
              <label htmlFor="set-we" className="mb-1 block text-sm font-medium text-slate-600">Workday ends</label>
              <input id="set-we" type="time" value={settings.workDayEnd} onChange={(e) => update({ workDayEnd: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100" />
            </div>
            <div>
              <label htmlFor="set-cat" className="mb-1 block text-sm font-medium text-slate-600">Default category</label>
              <input id="set-cat" type="text" value={settings.defaultTaskCategory} onChange={(e) => update({ defaultTaskCategory: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100" />
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100 sm:p-6">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <Bell className="h-4 w-4 text-indigo-500" /> Notifications
        </h2>
        <div className="mt-4 space-y-3">
          {[
            { key: 'notificationsEnabled' as const, label: 'Enable notifications', desc: 'Show in-app reminders for your schedule.' },
            { key: 'notifyOverdue' as const, label: 'Overdue task alerts', desc: 'Highlight tasks that slipped past their due date.' },
            { key: 'notifyUpcoming' as const, label: 'Upcoming event reminders', desc: 'Remind me shortly before an event starts.' },
          ].map((item) => (
            <label key={item.key} className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-slate-100 p-3.5 transition-colors hover:bg-indigo-50/40">
              <span>
                <span className="block text-sm font-medium text-slate-700">{item.label}</span>
                <span className="mt-0.5 block text-xs text-slate-400">{item.desc}</span>
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={settings[item.key]}
                onClick={(e) => { e.preventDefault(); update({ [item.key]: !settings[item.key] }); }}
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${settings[item.key] ? 'bg-gradient-to-r from-purple-500 to-indigo-500' : 'bg-slate-200'}`}
              >
                <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${settings[item.key] ? 'left-[22px]' : 'left-0.5'}`} />
              </button>
            </label>
          ))}
          {settings.notifyUpcoming && (
            <div className="pl-1">
              <label htmlFor="set-window" className="mb-1 block text-sm font-medium text-slate-600">Remind me this long before events</label>
              <select
                id="set-window"
                value={settings.upcomingWindowHours}
                onChange={(e) => update({ upcomingWindowHours: Number(e.target.value) })}
                className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100"
              >
                <option value={1}>1 hour before</option>
                <option value={3}>3 hours before</option>
                <option value={24}>24 hours before</option>
              </select>
            </div>
          )}
        </div>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100 sm:p-6">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <SettingsIcon className="h-4 w-4 text-indigo-500" /> Theme
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {THEMES.map((t) => (
            <button
              key={t.id}
              onClick={() => update({ theme: t.id })}
              className={`flex items-center gap-3 rounded-xl border-2 p-3.5 text-left transition-all ${
                settings.theme === t.id ? 'border-indigo-400 bg-indigo-50/60' : 'border-slate-100 hover:border-indigo-200'
              }`}
            >
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${t.preview} ring-1 ring-slate-200`}>
                <t.icon className="h-4 w-4 text-slate-500" />
              </span>
              <span className="text-sm font-medium text-slate-700">{t.label}</span>
              {settings.theme === t.id && <span className="ml-auto h-2.5 w-2.5 rounded-full bg-indigo-500" />}
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100 sm:p-6">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <KeyRound className="h-4 w-4 text-indigo-500" /> AI assistant
        </h2>
        <p className="mt-2 text-sm text-slate-500">
          {getStoredApiKey()
            ? 'An OpenAI key is configured in this browser. The assistant will use AI extraction.'
            : 'No AI key configured. The assistant runs in demo mode with a clearly labelled fallback parser.'}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="Paste an OpenAI API key (optional)"
            className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100 sm:max-w-sm"
          />
          <button
            onClick={() => { setStoredApiKey(apiKey.trim() || null); setApiKey(''); flashSaved(); }}
            className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-medium text-indigo-600 transition-colors hover:bg-indigo-100"
          >
            Save key
          </button>
          <button
            onClick={() => { setStoredApiKey(null); flashSaved(); }}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-500 transition-colors hover:bg-slate-50"
          >
            Remove key
          </button>
        </div>
      </section>

      <div className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-purple-50 to-indigo-50 p-5 ring-1 ring-indigo-100">
        <p className="text-sm text-slate-600">Reset everything back to the recommended defaults.</p>
        <button
          onClick={() => { reset(); flashSaved(); }}
          className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-2 text-sm font-medium text-indigo-600 shadow-sm transition-all hover:shadow active:scale-[0.98]"
        >
          <RotateCcw className="h-4 w-4" /> Reset defaults
        </button>
      </div>
    </div>
  );
}
