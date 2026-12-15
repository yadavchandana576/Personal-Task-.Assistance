import { AlertTriangle, CalendarDays, Check, X } from 'lucide-react';
import { Modal } from './Modal';
import { formatDate, formatTime } from '@/utils/dateHelpers';
import type { EventInput } from '@/types';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: React.ReactNode;
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', destructive = false, onConfirm, onCancel, children }: ConfirmDialogProps) {
  return (
    <Modal open={open} onClose={onCancel} title={title} maxWidth="max-w-md">
      <div className="space-y-4">
        {destructive ? (
          <div className="flex items-start gap-3 rounded-xl bg-rose-50 border border-rose-100 p-3">
            <AlertTriangle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
            <p className="text-sm text-rose-700">{message}</p>
          </div>
        ) : (
          <p className="text-sm text-slate-600">{message}</p>
        )}
        {children}
        <div className="flex justify-end gap-3 pt-2">
          <button
            onClick={onCancel}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <X className="h-4 w-4" /> {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-md transition-all hover:shadow-lg active:scale-[0.98] ${destructive ? 'bg-rose-500 hover:bg-rose-600' : 'bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-600 hover:to-indigo-600'}`}
          >
            {destructive ? <X className="h-4 w-4" /> : <Check className="h-4 w-4" />} {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function EventPreviewCard({ event }: { event: EventInput }) {
  return (
    <div className="rounded-xl border border-indigo-100 bg-gradient-to-br from-purple-50/60 to-indigo-50/60 p-4 space-y-2">
      <div className="flex items-center gap-2">
        <CalendarDays className="h-4 w-4 text-indigo-500" />
        <span className="font-semibold text-slate-800">{event.title}</span>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        <dt className="text-slate-500">Date</dt>
        <dd className="text-slate-700 font-medium">{formatDate(event.event_date)}</dd>
        <dt className="text-slate-500">Time</dt>
        <dd className="text-slate-700 font-medium">{formatTime(event.start_time)} - {formatTime(event.end_time)}</dd>
        {event.location ? (
          <>
            <dt className="text-slate-500">Location</dt>
            <dd className="text-slate-700 font-medium">{event.location}</dd>
          </>
        ) : null}
        {event.description ? (
          <>
            <dt className="text-slate-500">Notes</dt>
            <dd className="text-slate-700">{event.description}</dd>
          </>
        ) : null}
      </dl>
    </div>
  );
}
