import { useCallback, useEffect, useState } from 'react';
import type { Settings } from '@/types';

const STORAGE_KEY = 'ptm-settings';

const DEFAULT_SETTINGS: Settings = {
  userName: 'Alex',
  workDayStart: '09:00',
  workDayEnd: '17:00',
  defaultTaskCategory: 'General',
  notificationsEnabled: true,
  notifyOverdue: true,
  notifyUpcoming: true,
  upcomingWindowHours: 24,
  theme: 'light',
};

function load(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    // corrupted storage falls back to defaults
  }
  return DEFAULT_SETTINGS;
}

export function useSettings() {
  const [settings, setSettings] = useState<Settings>(load);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // storage full or unavailable; settings stay in memory
    }
  }, [settings]);

  const update = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const reset = useCallback(() => setSettings(DEFAULT_SETTINGS), []);

  return { settings, update, reset };
}
