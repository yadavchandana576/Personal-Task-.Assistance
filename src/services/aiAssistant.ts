import type { AiExtractionResult, AiExtractedTask, AiExtractedEvent, Priority } from '@/types';

const API_KEY_STORAGE = 'ptm-openai-key';

export function getStoredApiKey(): string | null {
  try {
    return localStorage.getItem(API_KEY_STORAGE) || (import.meta.env.VITE_OPENAI_API_KEY as string | undefined) || null;
  } catch {
    return (import.meta.env.VITE_OPENAI_API_KEY as string | undefined) || null;
  }
}

export function setStoredApiKey(key: string | null) {
  try {
    if (key) localStorage.setItem(API_KEY_STORAGE, key);
    else localStorage.removeItem(API_KEY_STORAGE);
  } catch {
    // storage unavailable
  }
}

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

function iso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}

function parseDatePhrase(text: string): string | null {
  const t = text.toLowerCase();
  const now = new Date();

  if (/\btoday\b/.test(t)) return iso(now);
  if (/\btomorrow\b/.test(t)) { const d = new Date(now); d.setDate(d.getDate() + 1); return iso(d); }
  const inDays = t.match(/in (\d{1,2}) days?/);
  if (inDays) { const d = new Date(now); d.setDate(d.getDate() + parseInt(inDays[1], 10)); return iso(d); }

  const explicit = t.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* (\d{1,2})(?:st|nd|rd|th)?(?:,? (\d{4}))?/);
  if (explicit) {
    const m = MONTHS.indexOf(explicit[1].slice(0, 3));
    const day = parseInt(explicit[2], 10);
    const year = explicit[3] ? parseInt(explicit[3], 10) : now.getFullYear();
    const candidate = new Date(year, m, day);
    if (!explicit[3] && candidate < now) candidate.setFullYear(year + 1);
    return iso(candidate);
  }

  const numeric = t.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (numeric) return numeric[0];

  for (let i = 0; i < WEEKDAYS.length; i++) {
    if (new RegExp('\\b' + WEEKDAYS[i] + '\\b').test(t)) {
      const diff = (i - now.getDay() + 7) % 7 || 7;
      const d = new Date(now); d.setDate(d.getDate() + diff);
      return iso(d);
    }
  }
  return null;
}

function parseTimePhrase(text: string): { start: string; end: string } {
  const t = text.toLowerCase().replace(/\u202f/g, ' ');
  const times: number[] = [];
  const re = /(\d{1,2}(:\d{2})?\s*(a\.?m\.?|p\.?m\.?)|at\s+\d{1,2}(:\d{2})\b)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(t)) !== null) {
    const raw = m[0];
    const hourMatch = raw.match(/(\d{1,2})(?::(\d{2}))?/);
    if (!hourMatch) continue;
    const hours = parseInt(hourMatch[1], 10);
    if (hours > 24) continue;
    let mins = hours * 60 + (hourMatch[2] ? parseInt(hourMatch[2], 10) : 0);
    if (/p/i.test(raw) && hours < 12) mins += 12 * 60;
    if (/a/i.test(raw) && hours === 12) mins -= 12 * 60;
    times.push(mins);
  }
  const fmt = (total: number) => String(Math.floor(total / 60) % 24).padStart(2, '0') + ':' + String(total % 60).padStart(2, '0');
  if (times.length >= 2) return { start: fmt(times[0]), end: fmt(times[1]) };
  if (times.length === 1) return { start: fmt(times[0]), end: fmt(times[0] + 60) };
  return { start: '09:00', end: '10:00' };
}

function parsePriority(text: string): Priority {
  const t = text.toLowerCase();
  if (/\b(high|urgent|important|asap|critical)\b/.test(t)) return 'high';
  if (/\b(low|someday|whenever|eventually)\b/.test(t)) return 'low';
  return 'medium';
}

function parseCategory(text: string): string {
  const t = text.toLowerCase();
  if (/\b(work|meeting|client|report|project|deadline)\b/.test(t)) return 'Work';
  if (/\b(health|gym|doctor|dentist|workout|yoga)\b/.test(t)) return 'Health';
  if (/\b(family|birthday|anniversary|dinner|lunch)\b/.test(t)) return 'Family';
  if (/\b(buy|grocery|shop|errand)\b/.test(t)) return 'Errands';
  return 'Personal';
}

function stripLeading(text: string): string {
  return text
    .replace(/^(please\s+)?(add|create|schedule|set(\s+up)?|remind me( to)?|make|new)\s+(a|an|the)?\s*/i, '')
    .replace(/\s+(on |for |at )?\d{4}-\d{2}-\d{2}.*$/i, '')
    .replace(/\s+(tomorrow|today)\b.*$/i, '')
    .replace(/\s+(next |this )?(mon|tues|wednes|thurs|fri|satur|sun)day\b.*$/i, '')
    .replace(/\s+at \d{1,2}(:\d{2})?\s*(a\.?m\.?|p\.?m\.?)?.*$/i, '')
    .replace(/\s+\d{1,2}(:\d{2})?\s*(a\.?m\.?|p\.?m\.?).{0,10}$/i, '')
    .replace(/\s+(high|medium|low)([\s-]?priority)\b.*$/i, '')
    .replace(/[,;:-]\s*$/, '')
    .trim() || 'Untitled';
}

export function fallbackExtract(input: string): AiExtractionResult {
  const tasks: AiExtractedTask[] = [];
  const events: AiExtractedEvent[] = [];
  const suggestions: string[] = [];

  const parts = input.split(/(?:;|\band then\b|\balso\b|\n+)/i).map((p) => p.trim()).filter(Boolean);

  for (const part of parts) {
    const t = part.toLowerCase();
    const date = parseDatePhrase(part);
    const time = parseTimePhrase(part);
    const hasTimeWords = /\b\d{1,2}(:\d{2})?\s*(a\.?m\.?|p\.?m\.?)\b/.test(t) || /\bat\s+\d/.test(t);

    if (/\b(schedule|meeting|call|appointment|lunch|dinner|interview|stand-?up)\b/.test(t) || (hasTimeWords && /\b(schedule|at|from)\b/.test(t))) {
      events.push({
        title: stripLeading(part),
        event_date: date ?? iso(new Date()),
        start_time: time.start,
        end_time: time.end,
        description: '',
      });
    } else {
      tasks.push({
        title: stripLeading(part),
        priority: parsePriority(part),
        due_date: date,
        category: parseCategory(part),
        description: '',
      });
    }
  }

  if (tasks.length) suggestions.push('I matched these as tasks. Review the priority and due date before saving.');
  if (events.length) suggestions.push('These look like calendar events. Saving them will ask you to confirm first.');
  if (!tasks.length && !events.length) {
    suggestions.push("I couldn't find a task or event in that message. Try something like: Add a dentist appointment tomorrow at 2 PM.");
  }
  suggestions.push('Fallback parser (no AI key configured) - extraction is keyword-based and may need corrections.');

  return { tasks, events, suggestions, source: 'fallback' };
}

interface OpenAiResponse {
  choices?: { message?: { content?: string } }[];
}

export async function aiExtract(input: string): Promise<AiExtractionResult> {
  const key = getStoredApiKey();
  if (!key) return fallbackExtract(input);

  const today = iso(new Date());
  const prompt = [
    'You are a task and calendar assistant. Extract structured data from the user message.',
    'Return ONLY valid JSON matching this shape:',
    '{"tasks":[{"title":string,"description":string,"priority":"high"|"medium"|"low","due_date":string|null,"category":string}],',
    ' "events":[{"title":string,"description":string,"event_date":"YYYY-MM-DD","start_time":"HH:MM","end_time":"HH:MM","location":string}],',
    ' "suggestions":[string]}',
    "Today's date is " + today + '. Resolve relative dates. Use null due_date when absent. Empty arrays when none.',
    'User message: ' + JSON.stringify(input),
  ].join('\n');

  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
        temperature: 0.1,
      }),
    });
    if (!res.ok) {
      const fb = fallbackExtract(input);
      return { ...fb, suggestions: ['The AI request failed, so I used the fallback parser.'] };
    }
    const json: OpenAiResponse = await res.json();
    const content = json.choices?.[0]?.message?.content;
    if (!content) return fallbackExtract(input);
    const parsed = JSON.parse(content) as Partial<AiExtractionResult>;
    return {
      tasks: (parsed.tasks ?? []).map((t) => ({ ...t, priority: (t.priority || 'medium') as Priority, due_date: t.due_date ?? null })),
      events: (parsed.events ?? []).map((e) => ({ ...e })),
      suggestions: parsed.suggestions ?? [],
      source: 'openai',
    };
  } catch {
    const fb = fallbackExtract(input);
    return { ...fb, suggestions: ['The AI request failed, so I used the fallback parser.'] };
  }
}
