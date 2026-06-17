import { useState, useEffect, useRef, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { HelpCircle } from 'lucide-react';
import { AuthLayout } from '@/components/AuthLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/store/auth';
import { apiError } from '@/lib/api';
import { usePublicSettings } from '@/lib/queries';
import {
  saveCredentials,
  loadCredentials,
  clearCredentials,
  clearLoggedOutMark,
  wasExplicitlyLoggedOut,
} from '@/lib/rememberMe';

export default function Login() {
  const { t } = useTranslation();
  const navigate  = useNavigate();
  const login     = useAuth((s) => s.login);

  const { data: settings } = usePublicSettings();
  const [phone,    setPhone]    = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);

  const autoSubmitted = useRef(false);

  useEffect(() => {
    // If the user explicitly logged out, never auto-login — wait for manual input.
    if (wasExplicitlyLoggedOut()) return;

    const saved = loadCredentials();
    if (!saved) return;

    setPhone(saved.phone);
    setPassword(saved.password);
    setRemember(true);

    if (autoSubmitted.current) return;
    autoSubmitted.current = true;

    setLoading(true);
    login(saved.phone, saved.password)
      .then(() => {
        saveCredentials(saved.phone, saved.password); // refresh the timer
        navigate('/dashboard', { replace: true });
      })
      .catch(() => {
        // Credentials no longer valid — clear and let the user log in manually.
        clearCredentials();
        setPassword('');
        setRemember(false);
        setLoading(false);
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(phone, password);
      clearLoggedOutMark(); // user manually logged in — re-enable future auto-login
      if (remember) {
        saveCredentials(phone, password);
      } else {
        clearCredentials();
      }
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(apiError(err, t('errors.generic')));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout title={t('auth.loginTitle')}>
      <form onSubmit={onSubmit} className="space-y-4">
        <Input
          label={t('auth.phone')}
          inputMode="tel"
          autoComplete="tel"
          placeholder={t('auth.phonePlaceholder')}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          required
        />
        <Input
          label={t('auth.password')}
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        {/* Remember me — clicking box OR text both toggle */}
        <div
          className="flex cursor-pointer items-center gap-2.5 select-none"
          onClick={() => setRemember((v) => !v)}
        >
          <span
            role="checkbox"
            aria-checked={remember}
            tabIndex={0}
            onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && setRemember((v) => !v)}
            className={`relative flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors ${
              remember ? 'border-primary bg-primary' : 'border-line bg-surface'
            }`}
          >
            {remember && (
              <svg viewBox="0 0 12 10" fill="none" className="h-3 w-3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="1,5 4.5,8.5 11,1" />
              </svg>
            )}
          </span>
          <span className="text-sm text-ink">{t('auth.rememberMe')}</span>
        </div>

        {error && <p className="text-sm text-danger">{error}</p>}

        <Button type="submit" fullWidth size="lg" loading={loading}>
          {t('auth.loginCta')}
        </Button>
      </form>

      {/* Forgot password → support link from admin settings */}
      <div className="mt-4 text-center">
        {settings?.supportTelegramUrl ? (
          <a
            href={settings.supportTelegramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            <HelpCircle className="h-4 w-4" />
            {t('auth.forgotPasswordBtn')}
          </a>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-sm text-muted">
            <HelpCircle className="h-4 w-4" />
            {t('auth.forgotPasswordBtn')}
          </span>
        )}
      </div>

      <p className="mt-3 text-center text-sm text-muted">
        {t('auth.noAccount')}{' '}
        <Link to="/register" className="font-semibold text-primary">
          {t('auth.registerCta')}
        </Link>
      </p>
    </AuthLayout>
  );
}
