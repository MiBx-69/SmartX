import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Lock, Save, Wallet, ChevronDown, Plus } from 'lucide-react';
import { Card, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/toast';
import { CHANNEL_LABELS } from '@/components/ChannelPicker';
import { useWithdrawalAccounts, useSaveWithdrawalAccount, useWithdrawalSecurity } from '@/lib/queries';
import { apiError } from '@/lib/api';

const CHANNELS = ['BKASH', 'NAGAD', 'CRYPTO'];

/** Profile section: collapsible manager for the payout accounts withdrawals are locked to. */
export function WithdrawalAccounts() {
  const { t } = useTranslation();
  const toast = useToast();
  const { data } = useWithdrawalAccounts(true);
  const { data: sec } = useWithdrawalSecurity(true);
  const save = useSaveWithdrawalAccount();

  const [open, setOpen] = useState(false);
  const [channel, setChannel] = useState('BKASH');
  const [value, setValue] = useState('');
  const [name, setName] = useState('');
  const [wpassword, setWpassword] = useState('');

  const canEdit = data?.canEdit ?? true;
  const hasWp = sec?.hasWithdrawalPassword ?? false;
  const count = data?.accounts.length ?? 0;

  async function onSave() {
    try {
      await save.mutateAsync({
        channel,
        accountValue: value,
        accountName: name || undefined,
        withdrawalPassword: wpassword,
      });
      toast(t('tx.accountSaved'), 'success');
      setValue(''); setName(''); setWpassword('');
    } catch (e) {
      toast(apiError(e), 'error');
    }
  }

  return (
    <Card className="space-y-3">
      {/* Collapsible header / option button */}
      <button onClick={() => setOpen((v) => !v)} className="flex w-full items-center gap-3 text-left">
        <Wallet className="h-5 w-5 text-primary" />
        <span className="flex-1">
          <CardTitle>{t('tx.withdrawAccounts')}</CardTitle>
          <span className="text-xs text-muted">
            {count > 0 ? t('tx.accountsSaved', { count }) : t('tx.noWithdrawAccount')}
          </span>
        </span>
        <ChevronDown className={`h-5 w-5 text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="space-y-3 border-t border-line pt-3">
          {/* Saved accounts */}
          {count > 0 && (
            <div className="space-y-2">
              {data!.accounts.map((a) => (
                <div key={a.id} className="flex items-center gap-3 rounded-xl bg-bg p-3">
                  <Wallet className="h-4 w-4 text-primary" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-ink">{a.accountValue}</div>
                    <div className="text-xs text-muted">
                      {CHANNEL_LABELS[a.channel] ?? a.channel}
                      {a.accountName ? ` · ${a.accountName}` : ''}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* No withdrawal password yet → must set one first */}
          {!hasWp ? (
            <p className="flex items-start gap-1.5 rounded-lg bg-warning-soft p-2.5 text-xs text-warning">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {t('tx.needWithdrawalPassword')}
            </p>
          ) : !canEdit && data?.nextEditableAt ? (
            <p className="flex items-start gap-1.5 rounded-lg bg-warning-soft p-2.5 text-xs text-warning">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {t('tx.cooldownNote', {
                days: data.cooldownDays,
                date: new Date(data.nextEditableAt).toLocaleString(),
              })}
            </p>
          ) : (
            <div className="space-y-2">
              <div className="flex gap-1.5">
                {CHANNELS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setChannel(c)}
                    className={`flex-1 rounded-lg border py-2 text-xs font-semibold ${
                      channel === c ? 'border-primary bg-primary-soft text-primary' : 'border-line text-muted'
                    }`}
                  >
                    {CHANNEL_LABELS[c] ?? c}
                  </button>
                ))}
              </div>
              <Input
                placeholder={channel === 'CRYPTO' ? t('tx.walletAddress') : t('tx.recipientNumber')}
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
              <Input placeholder={t('tx.accountName')} value={name} onChange={(e) => setName(e.target.value)} />
              <Input
                type="password"
                placeholder={t('tx.withdrawalPasswordPrompt')}
                value={wpassword}
                onChange={(e) => setWpassword(e.target.value)}
              />
              <Button fullWidth loading={save.isPending} disabled={!value || !wpassword} onClick={onSave}>
                {count > 0 ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />} {t('common.save')}
              </Button>
              <p className="text-[11px] text-muted">{t('tx.cooldownHint', { days: data?.cooldownDays ?? 3 })}</p>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
