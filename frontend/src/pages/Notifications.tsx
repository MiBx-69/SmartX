import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Bell } from 'lucide-react';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  type: string;
  readAt: string | null;
  createdAt: string;
}

export default function Notifications() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => (await api.get('/notifications')).data.data as NotificationItem[],
  });

  // Mark all read on view, then refresh the unread badge.
  useEffect(() => {
    void api.post('/notifications/read-all').then(() => {
      void qc.invalidateQueries({ queryKey: ['summary'] });
    });
  }, [qc]);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-ink">{t('nav.home') && 'Notifications'}</h1>
      {isLoading ? (
        <Skeleton className="h-20 w-full" />
      ) : !data?.length ? (
        <div className="flex flex-col items-center gap-2 py-16 text-muted">
          <Bell className="h-8 w-8" />
          <p className="text-sm">No notifications yet</p>
        </div>
      ) : (
        data.map((n) => (
          <Card key={n.id} className={n.readAt ? '' : 'border-primary/30 bg-primary-soft/40'}>
            <h3 className="font-semibold text-ink">{n.title}</h3>
            <p className="mt-1 text-sm text-muted">{n.body}</p>
            <p className="mt-2 text-[11px] text-muted">
              {new Date(n.createdAt).toLocaleString()}
            </p>
          </Card>
        ))
      )}
    </div>
  );
}
