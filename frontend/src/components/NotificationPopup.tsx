import { useEffect, useState } from 'react';
import { X, Bell } from 'lucide-react';
import { useAuth } from '@/store/auth';
import { useNotificationPopup, useMarkNotificationRead } from '@/lib/queries';
import { cn } from '@/lib/cn';

const TYPE_STYLES: Record<string, string> = {
  INFO: 'bg-primary-soft text-primary border-primary/20',
  SUCCESS: 'bg-success-soft text-success border-success/20',
  WARNING: 'bg-warning-soft text-warning border-warning/20',
  DANGER: 'bg-danger-soft text-danger border-danger/20',
};
const TYPE_BAR: Record<string, string> = {
  INFO: 'bg-primary',
  SUCCESS: 'bg-success',
  WARNING: 'bg-warning',
  DANGER: 'bg-danger',
};

export function NotificationPopup() {
  const authed = useAuth((s) => s.status === 'authenticated');
  const { data, isLoading } = useNotificationPopup(authed);
  const markRead = useMarkNotificationRead();
  const [visible, setVisible] = useState(false);

  // Show once when a notification loads (only on first fetch after login).
  useEffect(() => {
    if (!isLoading && data) setVisible(true);
  }, [isLoading, !!data]);

  if (!visible || !data) return null;

  async function dismiss(markAsRead: boolean) {
    setVisible(false);
    if (markAsRead) {
      await markRead.mutateAsync(data!.recipientId);
    }
  }

  const bar = TYPE_BAR[data.type] ?? TYPE_BAR.INFO;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/50 p-4 backdrop-blur-sm">
      <div
        className={cn(
          'relative w-full max-w-sm overflow-hidden rounded-2xl border bg-surface shadow-float',
          TYPE_STYLES[data.type] ?? TYPE_STYLES.INFO,
        )}
      >
        {/* Color bar */}
        <div className={cn('h-1 w-full', bar)} />

        {/* Close (dismiss without marking read) */}
        <button
          onClick={() => void dismiss(false)}
          className="absolute right-3 top-3 rounded-full p-1 text-muted/60 hover:bg-line/60 hover:text-muted"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Optional banner image */}
        {data.imageUrl && (
          <img
            src={data.imageUrl}
            alt=""
            className="w-full object-cover"
            style={{ maxHeight: 180 }}
          />
        )}

        <div className="p-5">
          <div className="mb-3 flex items-center gap-2">
            <div className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-full', bar, 'text-white')}>
              <Bell className="h-4 w-4" />
            </div>
            <h3 className="font-display text-base font-bold text-ink leading-tight pr-6">{data.title}</h3>
          </div>

          <p className="whitespace-pre-wrap text-sm text-ink/80 leading-relaxed">{data.body}</p>

          <button
            onClick={() => void dismiss(true)}
            className={cn(
              'mt-4 w-full rounded-xl py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90',
              bar,
            )}
          >
            OK, got it
          </button>
        </div>
      </div>
    </div>
  );
}
