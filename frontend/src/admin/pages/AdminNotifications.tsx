import { useState } from 'react';
import { Send, Pin, Users, User, Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/toast';
import { useBroadcast, useSendUserNotification, useAdminUsers } from '../adminApi';
import { apiError } from '@/lib/api';
import { cn } from '@/lib/cn';

const TYPES = ['INFO', 'SUCCESS', 'WARNING', 'DANGER'] as const;
type NotifType = typeof TYPES[number];

const TYPE_STYLE: Record<NotifType, string> = {
  INFO: 'border-primary/40 bg-primary/8 text-primary',
  SUCCESS: 'border-emerald/40 bg-emerald/8 text-emerald',
  WARNING: 'border-warning/40 bg-warning/8 text-warning',
  DANGER: 'border-danger/40 bg-danger/8 text-danger',
};
const TYPE_BG: Record<NotifType, string> = {
  INFO: 'bg-primary', SUCCESS: 'bg-emerald', WARNING: 'bg-warning', DANGER: 'bg-danger',
};

type Audience = 'all' | 'user';

export default function AdminNotifications() {
  const toast = useToast();
  const broadcast = useBroadcast();
  const sendUser = useSendUserNotification();

  const [audience, setAudience] = useState<Audience>('all');
  const [userSearch, setUserSearch] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedUserPhone, setSelectedUserPhone] = useState('');

  const { data: searchResults } = useAdminUsers(userSearch, '');

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [type, setType] = useState<NotifType>('INFO');
  const [priority, setPriority] = useState('0');
  const [imageUrl, setImageUrl] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [pinned, setPinned] = useState(false);

  const isPending = audience === 'all' ? broadcast.isPending : sendUser.isPending;

  async function send() {
    try {
      if (audience === 'all') {
        const payload: Parameters<typeof broadcast.mutateAsync>[0] = {
          title, body, type, recipient: 'ALL',
          priority: Number(priority), pinned,
        };
        if (imageUrl.trim()) payload.imageUrl = imageUrl.trim();
        if (expiresAt) payload.expiresAt = new Date(expiresAt).toISOString();
        const res = await broadcast.mutateAsync(payload);
        toast(`Sent to ${(res.data as { data: { sent: number } }).data.sent} users`, 'success');
      } else {
        if (!selectedUserId) { toast('Select a user first', 'error'); return; }
        await sendUser.mutateAsync({ userId: selectedUserId, title, body, type, recipient: 'SELECTED', priority: Number(priority), pinned });
        toast(`Notification sent to ${selectedUserPhone}`, 'success');
      }
      setTitle('');
      setBody('');
      setImageUrl('');
      setExpiresAt('');
      setPriority('0');
      setPinned(false);
    } catch (e) {
      toast(apiError(e), 'error');
    }
  }

  const canSend = !!title && !!body && (audience === 'all' || !!selectedUserId);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-ink">Broadcast</h1>
        <p className="text-sm text-muted mt-0.5">Send notifications to all users or a specific user</p>
      </div>

      {/* Audience selector */}
      <div className="flex gap-2">
        <button
          onClick={() => setAudience('all')}
          className={cn(
            'flex flex-1 items-center gap-2.5 rounded-2xl border p-4 text-left transition-all',
            audience === 'all'
              ? 'border-primary/30 bg-primary/5 ring-1 ring-primary/20'
              : 'border-line bg-surface hover:bg-bg',
          )}
        >
          <div className={cn('rounded-xl p-2', audience === 'all' ? 'bg-primary/15' : 'bg-line')}>
            <Users className={cn('h-5 w-5', audience === 'all' ? 'text-primary' : 'text-muted')} />
          </div>
          <div>
            <div className={cn('text-sm font-semibold', audience === 'all' ? 'text-primary' : 'text-ink')}>
              All Users
            </div>
            <div className="text-xs text-muted">Broadcast to all active users</div>
          </div>
        </button>

        <button
          onClick={() => setAudience('user')}
          className={cn(
            'flex flex-1 items-center gap-2.5 rounded-2xl border p-4 text-left transition-all',
            audience === 'user'
              ? 'border-primary/30 bg-primary/5 ring-1 ring-primary/20'
              : 'border-line bg-surface hover:bg-bg',
          )}
        >
          <div className={cn('rounded-xl p-2', audience === 'user' ? 'bg-primary/15' : 'bg-line')}>
            <User className={cn('h-5 w-5', audience === 'user' ? 'text-primary' : 'text-muted')} />
          </div>
          <div>
            <div className={cn('text-sm font-semibold', audience === 'user' ? 'text-primary' : 'text-ink')}>
              Specific User
            </div>
            <div className="text-xs text-muted">Send to one user by phone</div>
          </div>
        </button>
      </div>

      {/* User search (when targeting specific user) */}
      {audience === 'user' && (
        <div className="rounded-2xl border border-line bg-surface p-4 space-y-3">
          <p className="text-sm font-semibold text-ink">Find User</p>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={userSearch}
              onChange={(e) => { setUserSearch(e.target.value); setSelectedUserId(''); setSelectedUserPhone(''); }}
              placeholder="Search by phone or name…"
              className="h-11 w-full rounded-xl border border-line bg-bg pl-9 pr-3 text-sm focus-ring"
            />
          </div>

          {selectedUserId && (
            <div className="flex items-center gap-2 rounded-xl bg-primary/8 border border-primary/20 px-3 py-2.5">
              <User className="h-4 w-4 text-primary shrink-0" />
              <span className="text-sm font-semibold text-primary">{selectedUserPhone}</span>
              <button onClick={() => { setSelectedUserId(''); setSelectedUserPhone(''); setUserSearch(''); }} className="ml-auto text-xs text-muted hover:text-danger">
                Clear
              </button>
            </div>
          )}

          {!selectedUserId && userSearch.length >= 3 && searchResults && (
            <div className="rounded-xl border border-line overflow-hidden divide-y divide-line max-h-48 overflow-y-auto">
              {searchResults.length === 0 ? (
                <p className="px-3 py-3 text-sm text-muted">No users found.</p>
              ) : (
                searchResults.slice(0, 10).map((u) => (
                  <button
                    key={u.id}
                    onClick={() => { setSelectedUserId(u.id); setSelectedUserPhone(u.phone); setUserSearch(''); }}
                    className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-bg transition-colors"
                  >
                    <div className="h-8 w-8 shrink-0 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
                      {(u.displayName ?? u.phone)[0].toUpperCase()}
                    </div>
                    <div>
                      <div className="text-sm font-medium text-ink">{u.displayName ?? u.phone}</div>
                      <div className="text-xs text-muted">{u.phone}</div>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* Message form */}
      <div className="rounded-2xl border border-line bg-surface p-4 space-y-3">
        <p className="text-sm font-semibold text-ink">Message</p>
        <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-ink">Body</label>
          <textarea
            rows={4}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="w-full rounded-xl border border-line bg-bg p-3 text-sm focus-ring resize-none"
            placeholder="Notification message…"
          />
        </div>

        {/* Type */}
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-ink">Type</label>
          <div className="grid grid-cols-4 gap-1.5">
            {TYPES.map((tp) => (
              <button
                key={tp}
                onClick={() => setType(tp)}
                className={cn(
                  'rounded-xl border py-2 text-xs font-semibold transition-colors',
                  type === tp ? TYPE_STYLE[tp] : 'border-line text-muted hover:bg-line/60',
                )}
              >
                {tp}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Advanced options */}
      <div className="rounded-2xl border border-line bg-surface p-4 space-y-3">
        <p className="text-sm font-semibold text-ink">Advanced</p>
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Priority (0–100)"
            type="number"
            min={0}
            max={100}
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            hint="Higher = shown first"
          />
          <div className="flex flex-col justify-end">
            <label className="block text-sm font-medium text-ink mb-2">Pinned notification</label>
            <button
              onClick={() => setPinned(!pinned)}
              className={cn(
                'flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors',
                pinned ? 'border-primary/40 bg-primary/8 text-primary' : 'border-line text-muted',
              )}
            >
              <Pin className="h-4 w-4" />
              {pinned ? 'Pinned' : 'Not pinned'}
            </button>
          </div>
        </div>
        <Input
          label="Banner image URL (optional)"
          placeholder="https://…/image.jpg"
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
          hint="Shown at top of popup"
        />
        <Input
          label="Expires at (optional)"
          type="datetime-local"
          value={expiresAt}
          onChange={(e) => setExpiresAt(e.target.value)}
          hint="Notification won't show after this time"
        />
      </div>

      {/* Preview */}
      {title && body && (
        <div className="rounded-2xl border border-line bg-surface p-4 space-y-2">
          <p className="text-xs font-semibold text-muted uppercase tracking-wide">Preview</p>
          <div className="rounded-xl border border-line bg-bg p-3 flex gap-3">
            <div className={cn('h-2 w-2 shrink-0 rounded-full mt-1', TYPE_BG[type])} />
            <div>
              <p className="text-sm font-semibold text-ink">{title}</p>
              <p className="text-xs text-muted mt-0.5">{body}</p>
            </div>
          </div>
        </div>
      )}

      {/* Send button */}
      <Button
        fullWidth
        size="lg"
        loading={isPending}
        disabled={!canSend}
        onClick={() => void send()}
      >
        <Send className="h-4 w-4" />
        {audience === 'all' ? 'Send to All Users' : `Send to ${selectedUserPhone || 'Selected User'}`}
      </Button>
    </div>
  );
}
