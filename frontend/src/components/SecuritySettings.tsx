import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyRound, Lock, ShieldAlert, ChevronRight } from 'lucide-react';
import { Card, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/toast';
import { useChangePassword, useSetWithdrawalPassword, useWithdrawalSecurity } from '@/lib/queries';
import { apiError } from '@/lib/api';

/** Profile → account security: login password + withdrawal password (with 24h freeze notice). */
export function SecuritySettings() {
  const { t } = useTranslation();
  const toast = useToast();
  const { data: sec } = useWithdrawalSecurity(true);
  const changePassword = useChangePassword();
  const setWithdrawalPassword = useSetWithdrawalPassword();

  const [pwOpen, setPwOpen] = useState(false);
  const [wpOpen, setWpOpen] = useState(false);

  // login password form
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');

  // withdrawal password form
  const [wCur, setWCur] = useState('');
  const [wNext, setWNext] = useState('');
  const [wConfirm, setWConfirm] = useState('');

  const hasWp = sec?.hasWithdrawalPassword ?? false;
  const frozenUntil = sec?.frozenUntil ? new Date(sec.frozenUntil) : null;

  function resetPw() { setCur(''); setNext(''); setConfirm(''); }
  function resetWp() { setWCur(''); setWNext(''); setWConfirm(''); }

  async function submitPassword() {
    if (next !== confirm) return toast(t('auth.passwordMismatch'), 'error');
    try {
      await changePassword.mutateAsync({ currentPassword: cur, newPassword: next });
      toast(t('security.passwordChanged'), 'success');
      setPwOpen(false); resetPw();
    } catch (e) { toast(apiError(e), 'error'); }
  }

  async function submitWithdrawalPassword() {
    if (wNext !== wConfirm) return toast(t('auth.passwordMismatch'), 'error');
    try {
      await setWithdrawalPassword.mutateAsync({
        currentPassword: hasWp ? wCur : undefined,
        withdrawalPassword: wNext,
      });
      toast(t('security.withdrawalPasswordSet'), 'success');
      setWpOpen(false); resetWp();
    } catch (e) { toast(apiError(e), 'error'); }
  }

  return (
    <Card className="space-y-3">
      <CardTitle>{t('security.title')}</CardTitle>

      {frozenUntil && (
        <p className="flex items-start gap-1.5 rounded-lg bg-warning-soft p-2.5 text-xs text-warning">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {t('security.frozenUntil', { date: frozenUntil.toLocaleString() })}
        </p>
      )}

      <button
        onClick={() => setPwOpen(true)}
        className="flex w-full items-center gap-3 rounded-xl bg-bg p-3 text-left hover:bg-line/40"
      >
        <KeyRound className="h-5 w-5 text-primary" />
        <span className="flex-1 text-sm font-medium text-ink">{t('security.changePassword')}</span>
        <ChevronRight className="h-4 w-4 text-muted" />
      </button>

      <button
        onClick={() => setWpOpen(true)}
        className="flex w-full items-center gap-3 rounded-xl bg-bg p-3 text-left hover:bg-line/40"
      >
        <ShieldAlert className={`h-5 w-5 ${hasWp ? 'text-primary' : 'text-warning'}`} />
        <span className="flex-1">
          <span className="block text-sm font-medium text-ink">{t('security.withdrawalPassword')}</span>
          {!hasWp && <span className="block text-[11px] text-warning">{t('security.notSet')}</span>}
        </span>
        <ChevronRight className="h-4 w-4 text-muted" />
      </button>

      {/* Change login password */}
      <Modal
        open={pwOpen}
        onClose={() => setPwOpen(false)}
        title={t('security.changePassword')}
        footer={
          <>
            <Button variant="ghost" fullWidth onClick={() => setPwOpen(false)}>{t('common.cancel')}</Button>
            <Button fullWidth loading={changePassword.isPending} onClick={() => void submitPassword()}>{t('common.save')}</Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input label={t('security.currentPassword')} type="password" value={cur} onChange={(e) => setCur(e.target.value)} />
          <Input label={t('security.newPassword')} type="password" hint="Min 8 chars, a letter and a number" value={next} onChange={(e) => setNext(e.target.value)} />
          <Input label={t('auth.confirmPassword')} type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </div>
      </Modal>

      {/* Set / change withdrawal password */}
      <Modal
        open={wpOpen}
        onClose={() => setWpOpen(false)}
        title={hasWp ? t('security.changeWithdrawalPassword') : t('security.setWithdrawalPassword')}
        footer={
          <>
            <Button variant="ghost" fullWidth onClick={() => setWpOpen(false)}>{t('common.cancel')}</Button>
            <Button fullWidth loading={setWithdrawalPassword.isPending} onClick={() => void submitWithdrawalPassword()}>{t('common.save')}</Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="flex items-start gap-1.5 rounded-lg bg-warning-soft p-2.5 text-xs text-warning">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {t('security.freezeWarning')}
          </p>
          {hasWp && (
            <Input label={t('security.currentWithdrawalPassword')} type="password" value={wCur} onChange={(e) => setWCur(e.target.value)} />
          )}
          <Input label={t('security.newWithdrawalPassword')} type="password" hint={t('security.wpHint')} value={wNext} onChange={(e) => setWNext(e.target.value)} />
          <Input label={t('auth.confirmPassword')} type="password" value={wConfirm} onChange={(e) => setWConfirm(e.target.value)} />
        </div>
      </Modal>
    </Card>
  );
}
