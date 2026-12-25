import { useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  ArrowRight,
  ArrowsClockwise,
  EnvelopeSimple,
  Eye,
  EyeSlash,
  Lock,
  LockSimple,
  ShieldCheck,
  WarningCircle,
} from '@phosphor-icons/react';
import brandEmblem from '@/assets/icons/ic_custom_03_509639bc.svg';
import { LanguageSwitcher } from '@/components/ui';
import { useAuth } from './AuthContext';
import { requestPasswordReset } from '@/lib/firebase';

function mapFirebaseError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  if (code === 'auth/too-many-requests') return 'errors.tooManyRequests';
  if (code === 'notConfigured' || error instanceof Error && error.message === 'notConfigured') {
    return 'errors.notConfigured';
  }
  return 'errors.invalidCredentials';
}

export function LoginPage() {
  const { t } = useTranslation('auth');
  const { isAuthenticated, isConfigured, authError, signIn } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState<'login' | 'reset'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitErrorKey, setSubmitErrorKey] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const loginSchema = z.object({
    email: z.string().email(t('validation.emailRequired')),
    password: z.string().min(1, t('validation.passwordRequired')),
  });

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  if (isAuthenticated) {
    const redirect = searchParams.get('redirect');
    const safeTarget = redirect && redirect.startsWith('/') && !redirect.startsWith('/login')
      ? redirect
      : '/dashboard';
    return <Navigate to={safeTarget} replace />;
  }

  const onSubmitLogin = async (values: z.infer<typeof loginSchema>) => {
    setSubmitErrorKey(null);
    try {
      await signIn(values.email, values.password, rememberMe);
      const redirect = searchParams.get('redirect');
      const safeTarget = redirect && redirect.startsWith('/') && !redirect.startsWith('/login')
        ? redirect
        : '/dashboard';
      navigate(safeTarget, { replace: true });
    } catch (err) {
      setSubmitErrorKey(mapFirebaseError(err));
    }
  };

  const handleResetSubmit = async () => {
    setSubmitErrorKey(null);
    setResetSent(false);
    const email = getValues('email').trim();
    if (!z.string().email().safeParse(email).success) {
      setSubmitErrorKey('validation.emailRequired');
      return;
    }
    if (!isConfigured) {
      setSubmitErrorKey('errors.notConfigured');
      return;
    }
    setIsResetting(true);
    try {
      await requestPasswordReset(email);
      setResetSent(true);
    } catch (err) {
      setSubmitErrorKey(mapFirebaseError(err));
    } finally {
      setIsResetting(false);
    }
  };

  const activeBannerKey =
    submitErrorKey ??
    (authError === 'missingClaim'
      ? 'errors.missingClaim'
      : authError === 'inactiveProfile'
        ? 'errors.inactiveProfile'
        : authError === 'notConfigured'
          ? 'errors.notConfigured'
          : null);

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-canvas text-on-canvas antialiased">
      {/* Start Brand Panel (45% width on desktop, Obsidian Stone) */}
      <aside className="w-full lg:w-[45%] bg-sidebar text-on-sidebar relative overflow-hidden flex flex-col justify-between p-lg lg:p-xl min-h-[300px] lg:min-h-screen shrink-0">
        <img
          src="/images/image_1.jpg"
          alt={t('brand.imageAlt')}
          width={896}
          height={1200}
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-sidebar via-sidebar/75 to-sidebar/85"
        />
        <div
          aria-hidden="true"
          className="absolute inset-6 border border-accent-gold/30 rounded-md pointer-events-none"
        />

        {/* Top Gold Line Emblem & Brand Mark */}
        <div className="relative z-10 p-sm flex items-center gap-md">
          <div className="w-11 h-11 rounded-sm border border-accent-gold/60 bg-sidebar/80 flex items-center justify-center shrink-0">
            <img src={brandEmblem} alt="" aria-hidden="true" className="w-6 h-6" />
          </div>
          <span className="font-display-bilingual text-[22px] font-semibold text-on-sidebar tracking-wide">
            {t('brand.title')}
          </span>
        </div>

        {/* Editorial Headline & Subtitle */}
        <div className="relative z-10 p-sm my-auto py-lg flex flex-col gap-md max-w-[28rem]">
          <div aria-hidden="true" className="w-12 h-0.5 bg-accent-gold" />
          <h1 className="font-display-bilingual text-[36px] font-bold text-on-sidebar leading-tight">
            {t('brand.title')}
          </h1>
          <p className="text-sm text-border-default leading-relaxed">{t('brand.subtitle')}</p>
        </div>

        {/* Quiet Footer */}
        <div className="relative z-10 p-sm border-t border-text-secondary/60 pt-md flex items-center gap-sm">
          <ShieldCheck
            size={16}
            weight="regular"
            aria-hidden="true"
            className="text-accent-gold-border shrink-0"
          />
          <p className="text-xs font-semibold text-border-default">{t('brand.footer')}</p>
        </div>
      </aside>

      {/* End Sign-In Workspace (55% width on desktop, Warm Alabaster) */}
      <main className="w-full lg:w-[55%] bg-canvas flex flex-col justify-between p-lg lg:p-xl lg:min-h-screen">
        {/* Top-End Language Switcher */}
        <header className="flex items-center justify-end">
          <LanguageSwitcher showGlobe />
        </header>

        {/* Centered Login Card */}
        <section aria-label={t('form.heading')} className="my-auto py-lg flex items-center justify-center">
          <div className="w-full max-w-[420px] bg-surface border border-border-default rounded-md p-xl shadow-[0_1px_2px_rgba(12,10,9,0.04)] flex flex-col gap-lg">
            <div className="flex flex-col gap-xs">
              <h2 className="text-[22px] font-semibold leading-snug text-text-primary">
                {mode === 'login' ? t('form.heading') : t('reset.heading')}
              </h2>
              <p className="text-sm text-text-muted">
                {mode === 'login' ? t('form.subtitle') : t('reset.subtitle')}
              </p>
            </div>

            {activeBannerKey && (
              <div
                role="alert"
                className="flex items-start gap-sm px-md py-3 rounded-sm bg-danger-soft border border-danger-border text-danger text-xs font-medium"
              >
                <WarningCircle size={16} weight="fill" aria-hidden="true" className="shrink-0 mt-0.5" />
                <span>{t(activeBannerKey)}</span>
              </div>
            )}

            {mode === 'reset' && resetSent && (
              <div
                role="status"
                className="px-md py-3 rounded-sm bg-success-soft border border-success-border text-success text-xs font-medium"
              >
                {t('reset.success')}
              </div>
            )}

            <form
              onSubmit={mode === 'login' ? handleSubmit(onSubmitLogin) : (e) => { e.preventDefault(); void handleResetSubmit(); }}
              className="flex flex-col gap-md"
              noValidate
            >
              {/* Email Input */}
              <div className="flex flex-col gap-xs">
                <label htmlFor="email-input" className="text-xs font-semibold text-text-primary">
                  {t('form.emailLabel')}
                </label>
                <div className="relative flex items-center">
                  <span
                    aria-hidden="true"
                    className="absolute start-3 text-text-muted pointer-events-none flex items-center"
                  >
                    <EnvelopeSimple size={16} weight="regular" />
                  </span>
                  <input
                    id="email-input"
                    type="email"
                    dir="ltr"
                    autoComplete="email"
                    placeholder={t('form.emailPlaceholder')}
                    {...register('email')}
                    className="w-full min-h-10 ps-10 pe-md py-sm rounded-sm bg-surface text-text-primary placeholder:text-text-muted border border-border-default hover:border-text-muted focus:border-accent-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold text-sm text-start transition-colors duration-150 ease-out motion-reduce:transition-none"
                  />
                </div>
                {errors.email && (
                  <p role="alert" className="text-xs font-medium text-danger">
                    {errors.email.message}
                  </p>
                )}
              </div>

              {mode === 'login' && (
                <>
                  {/* Password Input */}
                  <div className="flex flex-col gap-xs">
                    <label htmlFor="password-input" className="text-xs font-semibold text-text-primary">
                      {t('form.passwordLabel')}
                    </label>
                    <div className="relative flex items-center">
                      <span
                        aria-hidden="true"
                        className="absolute start-3 text-text-muted pointer-events-none flex items-center"
                      >
                        <LockSimple size={16} weight="regular" />
                      </span>
                      <input
                        id="password-input"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        placeholder={t('form.passwordPlaceholder')}
                        {...register('password')}
                        className="w-full min-h-10 ps-10 pe-11 py-sm rounded-sm bg-surface text-text-primary placeholder:text-text-muted border border-border-default hover:border-text-muted focus:border-accent-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold text-sm transition-colors duration-150 ease-out motion-reduce:transition-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? t('form.hidePassword') : t('form.showPassword')}
                        className="absolute end-1 inline-flex items-center justify-center w-9 h-9 rounded-sm text-text-muted hover:text-text-primary hover:bg-muted cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold transition-colors duration-150 ease-out motion-reduce:transition-none"
                      >
                        {showPassword ? (
                          <EyeSlash size={16} weight="regular" aria-hidden="true" />
                        ) : (
                          <Eye size={16} weight="regular" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    {errors.password && (
                      <p role="alert" className="text-xs font-medium text-danger">
                        {errors.password.message}
                      </p>
                    )}
                  </div>

                  {/* Remember Me & Forgot Password */}
                  <div className="flex items-center justify-between gap-sm pt-xs">
                    <label className="inline-flex items-center gap-sm cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="w-4 h-4 rounded border-border-default text-accent-gold focus:ring-accent-gold accent-accent-gold"
                      />
                      <span className="text-xs font-semibold text-text-secondary">
                        {t('form.rememberMe')}
                      </span>
                    </label>

                    <button
                      type="button"
                      onClick={() => {
                        setSubmitErrorKey(null);
                        setResetSent(false);
                        setMode('reset');
                      }}
                      className="text-xs font-semibold text-accent-gold hover:text-accent-gold-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold rounded-sm"
                    >
                      {t('form.forgotPassword')}
                    </button>
                  </div>
                </>
              )}

              {/* Primary CTA */}
              <button
                type="submit"
                disabled={isSubmitting || isResetting}
                className="mt-sm w-full inline-flex items-center justify-center gap-sm px-lg py-sm min-h-11 rounded-sm bg-accent-gold text-on-accent-gold hover:bg-accent-gold-hover disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:ring-offset-2 transition-colors duration-150 ease-out motion-reduce:transition-none text-sm font-semibold"
              >
                {(isSubmitting || isResetting) && (
                  <ArrowsClockwise
                    size={16}
                    weight="regular"
                    aria-hidden="true"
                    className="animate-spin motion-reduce:animate-none"
                  />
                )}
                <span>{mode === 'login' ? t('form.submit') : t('reset.submit')}</span>
                {!isSubmitting && !isResetting && (
                  <ArrowRight size={16} weight="regular" aria-hidden="true" className="rtl:scale-x-[-1]" />
                )}
              </button>

              {mode === 'reset' && (
                <button
                  type="button"
                  onClick={() => {
                    setSubmitErrorKey(null);
                    setMode('login');
                  }}
                  className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer py-1"
                >
                  <ArrowLeft size={14} weight="regular" aria-hidden="true" className="rtl:scale-x-[-1]" />
                  <span>{t('reset.backToLogin')}</span>
                </button>
              )}
            </form>

            {/* Security Footer */}
            <div className="pt-md border-t border-border-subtle flex items-start gap-sm">
              <Lock size={16} weight="regular" aria-hidden="true" className="text-text-muted shrink-0 mt-0.5" />
              <p className="text-xs font-semibold text-text-muted leading-relaxed">
                {t('form.securityNote')}
              </p>
            </div>
          </div>
        </section>

        {/* Quiet Workspace Footer */}
        <footer className="text-center">
          <p className="text-xs font-semibold text-text-muted">{t('form.workspaceFooter')}</p>
        </footer>
      </main>
    </div>
  );
}
