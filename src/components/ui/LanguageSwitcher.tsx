import { Globe } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/features/auth/AuthContext';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import type { AppLang } from '@/types/database';

export interface LanguageSwitcherProps {
  showGlobe?: boolean;
  className?: string;
}

/**
 * Bilingual FR (LTR) <-> العربية (RTL) toggle pill.
 * Immediately syncs i18next, localStorage, `<html lang dir>`, and (when signed in)
 * persists `preferred_lang` in Supabase `staff_profiles`.
 */
export function LanguageSwitcher({ showGlobe = false, className = '' }: LanguageSwitcherProps) {
  const { t, i18n } = useTranslation('auth');
  const { isAuthenticated, user } = useAuth();
  const currentLang: AppLang = i18n.language === 'ar' ? 'ar' : 'fr';

  const handleSelect = async (nextLang: AppLang) => {
    if (nextLang === currentLang) return;
    await i18n.changeLanguage(nextLang);

    // Persist preference server-side only when authenticated with a valid JWT
    if (isAuthenticated && user && isSupabaseConfigured) {
      try {
        const supabase = getSupabaseClient();
        await supabase
          .from('staff_profiles')
          .update({ preferred_lang: nextLang })
          .eq('firebase_uid', user.uid);
      } catch {
        // Non-blocking: localStorage keeps preference if network update fails
      }
    }
  };

  return (
    <div className={['inline-flex items-center gap-sm shrink-0', className].join(' ')}>
      {showGlobe && (
        <Globe size={16} weight="regular" aria-hidden="true" className="text-text-muted shrink-0" />
      )}
      <div
        role="group"
        aria-label={t('shell.languageAria')}
        className="inline-flex items-center p-xs rounded-sm bg-muted border border-border-default"
      >
        <button
          type="button"
          aria-pressed={currentLang === 'fr'}
          onClick={() => void handleSelect('fr')}
          className={[
            'px-sm py-xs rounded-sm text-xs font-semibold whitespace-nowrap cursor-pointer',
            'transition-colors duration-150 ease-out motion-reduce:transition-none',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold',
            currentLang === 'fr'
              ? 'bg-surface text-text-primary shadow-[0_1px_2px_rgba(12,10,9,0.04)]'
              : 'text-text-secondary hover:text-text-primary',
          ].join(' ')}
        >
          FR
        </button>
        <button
          type="button"
          lang="ar"
          dir="rtl"
          aria-pressed={currentLang === 'ar'}
          onClick={() => void handleSelect('ar')}
          className={[
            'px-sm py-xs rounded-sm text-xs font-semibold whitespace-nowrap cursor-pointer',
            'transition-colors duration-150 ease-out motion-reduce:transition-none',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold',
            currentLang === 'ar'
              ? 'bg-surface text-text-primary shadow-[0_1px_2px_rgba(12,10,9,0.04)]'
              : 'text-text-secondary hover:text-text-primary',
          ].join(' ')}
        >
          العربية
        </button>
      </div>
    </div>
  );
}
