import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AuthLayout } from '@/components/AuthLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/store/auth';
import { apiError, apiErrorCode } from '@/lib/api';

export default function Register() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const register = useAuth((s) => s.register);

  const [form, setForm] = useState({
    displayName: '',
    phone: '',
    password: '',
    confirmPassword: '',
    referralCode: params.get('ref') ?? '',
  });
  const [accept, setAccept] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError(t('auth.passwordMismatch'));
      return;
    }
    setLoading(true);
    try {
      await register({
        phone: form.phone,
        password: form.password,
        displayName: form.displayName.trim(),
        referralCode: form.referralCode || undefined,
        acceptTerms: accept,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const code = apiErrorCode(err);
      if (code === 'PHONE_TAKEN') setError(t('auth.phoneTaken'));
      else if (code === 'INVALID_REFERRAL') setError(t('auth.invalidReferral'));
      else setError(apiError(err, t('errors.generic')));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout title={t('auth.registerTitle')}>
      <form onSubmit={onSubmit} className="space-y-4">
        <Input
          label={t('auth.displayName')}
          autoComplete="name"
          placeholder={t('auth.namePlaceholder')}
          value={form.displayName}
          onChange={set('displayName')}
          required
        />
        <Input
          label={t('auth.phone')}
          inputMode="tel"
          autoComplete="tel"
          placeholder={t('auth.phonePlaceholder')}
          value={form.phone}
          onChange={set('phone')}
          required
        />
        <Input
          label={t('auth.password')}
          type="password"
          autoComplete="new-password"
          hint="Min 8 chars, with a letter and a number"
          value={form.password}
          onChange={set('password')}
          required
        />
        <Input
          label={t('auth.confirmPassword')}
          type="password"
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={set('confirmPassword')}
          required
        />
        <Input label={t('auth.referralCode')} value={form.referralCode} onChange={set('referralCode')} />
        <label className="flex items-start gap-2.5 text-xs text-muted">
          <input
            type="checkbox"
            checked={accept}
            onChange={(e) => setAccept(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-line text-primary focus-ring"
          />
          <span>
            {t('auth.acceptPrefix')}{' '}
            <Link to="/legal/terms" className="font-semibold text-primary" target="_blank">
              {t('auth.terms')}
            </Link>{' '}
            &{' '}
            <Link to="/legal/risk" className="font-semibold text-primary" target="_blank">
              {t('auth.risk')}
            </Link>
          </span>
        </label>
        {error && <p className="text-sm text-danger">{error}</p>}
        <Button type="submit" fullWidth size="lg" loading={loading} disabled={!accept}>
          {t('auth.registerCta')}
        </Button>
      </form>
      <p className="mt-4 text-center text-sm text-muted">
        {t('auth.haveAccount')}{' '}
        <Link to="/login" className="font-semibold text-primary">
          {t('auth.loginCta')}
        </Link>
      </p>
    </AuthLayout>
  );
}
