import { useEffect, useState, type ChangeEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { FloppyDisk } from '@phosphor-icons/react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { BiDiText, Button, Input, useToast } from '@/components/ui';
import { formatTunisianPhone } from '@/utils/phone';
import {
  venueSettingsSchema,
  type VenueSettingsFormValues,
} from '../settings.schema';
import { useSaveVenueSettings, useVenueSettingsQuery } from '../useSettings';

export interface VenueIdentityTabProps {
  onSavedBadge?: () => void;
}

export function VenueIdentityTab({ onSavedBadge }: VenueIdentityTabProps) {
  const { t } = useTranslation('settings');
  const { showToast } = useToast();
  const venueQuery = useVenueSettingsQuery();
  const saveVenue = useSaveVenueSettings();
  const [previewLang, setPreviewLang] = useState<'fr' | 'ar'>('fr');

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<VenueSettingsFormValues>({
    resolver: zodResolver(venueSettingsSchema),
    defaultValues: {
      name: 'Dar El Fête',
      name_ar: '',
      tagline: '',
      tagline_ar: '',
      address: '',
      address_ar: '',
      phone: '',
      email: '',
      matricule_fiscal: '',
      contract_prefix: 'CTR-',
      receipt_prefix: 'REC-',
      contract_terms_fr: '',
      contract_terms_ar: '',
    },
  });

  useEffect(() => {
    const s = venueQuery.data;
    if (!s) return;
    reset({
      name: s.name,
      name_ar: s.name_ar ?? '',
      tagline: s.tagline ?? '',
      tagline_ar: s.tagline_ar ?? '',
      address: s.address,
      address_ar: s.address_ar ?? '',
      phone: formatTunisianPhone(s.phone),
      email: s.email ?? '',
      matricule_fiscal: s.matricule_fiscal ?? '',
      contract_prefix: s.contract_prefix,
      receipt_prefix: s.receipt_prefix,
      contract_terms_fr: s.contract_terms_fr ?? '',
      contract_terms_ar: s.contract_terms_ar ?? '',
    });
  }, [venueQuery.data, reset]);

  const w = watch();

  const onSubmit = async (values: VenueSettingsFormValues) => {
    try {
      await saveVenue.mutateAsync(values);
      showToast(t('toasts.venueSaved'), 'success');
      onSavedBadge?.();
    } catch {
      showToast(t('toasts.saveFailed'), 'danger');
    }
  };

  const previewName = previewLang === 'ar' ? w.name_ar || w.name : w.name;
  const previewTagline = previewLang === 'ar' ? w.tagline_ar || w.tagline : w.tagline;
  const previewAddress = previewLang === 'ar' ? w.address_ar || w.address : w.address;
  const monogram = (w.name || 'DF')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start">
      {/* Left 7 cols: Form */}
      <form
        onSubmit={(e) => void handleSubmit(onSubmit)(e)}
        className="lg:col-span-7 bg-surface border border-border-default rounded-md p-lg shadow-[0_1px_2px_rgba(12,10,9,0.04)] flex flex-col gap-md"
        noValidate
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
          <Input
            id="venue-name-fr"
            label={`${t('venue.nameFr')} *`}
            error={errors.name ? t('venue.nameFr') : undefined}
            {...register('name')}
          />
          <Input id="venue-name-ar" label={t('venue.nameAr')} dir="rtl" {...register('name_ar')} />
          <Input id="venue-tagline-fr" label={t('venue.taglineFr')} {...register('tagline')} />
          <Input id="venue-tagline-ar" label={t('venue.taglineAr')} dir="rtl" {...register('tagline_ar')} />
          <Input
            id="venue-address-fr"
            label={`${t('venue.addressFr')} *`}
            error={errors.address ? t('venue.addressFr') : undefined}
            {...register('address')}
          />
          <Input id="venue-address-ar" label={t('venue.addressAr')} dir="rtl" {...register('address_ar')} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
          <Input
            id="venue-phone"
            type="tel"
            label={`${t('venue.phone')} *`}
            placeholder="+216 27 422 459"
            dir="ltr"
            className="font-mono"
            error={errors.phone ? t('venue.phone') : undefined}
            {...register('phone', {
              onChange: (e: ChangeEvent<HTMLInputElement>) => {
                e.target.value = formatTunisianPhone(e.target.value);
              },
            })}
          />
          <Input
            id="venue-email"
            type="email"
            label={t('venue.email')}
            dir="ltr"
            {...register('email')}
          />
          <Input
            id="venue-mf"
            label={t('venue.matriculeFiscal')}
            dir="ltr"
            className="font-mono"
            {...register('matricule_fiscal')}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
          <Input
            id="venue-pref-ctr"
            label={`${t('venue.contractPrefix')} *`}
            dir="ltr"
            className="font-mono"
            {...register('contract_prefix')}
          />
          <Input
            id="venue-pref-rec"
            label={`${t('venue.receiptPrefix')} *`}
            dir="ltr"
            className="font-mono"
            {...register('receipt_prefix')}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
          <div className="flex flex-col gap-1">
            <label htmlFor="venue-terms-fr" className="text-xs font-semibold text-text-secondary">
              {t('venue.termsFr')}
            </label>
            <textarea
              id="venue-terms-fr"
              rows={4}
              className="w-full px-3 py-2 rounded-sm border border-border-default bg-surface text-text-primary text-sm focus:border-accent-gold focus:outline-none focus:ring-1 focus:ring-accent-gold"
              {...register('contract_terms_fr')}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="venue-terms-ar" className="text-xs font-semibold text-text-secondary">
              {t('venue.termsAr')}
            </label>
            <textarea
              id="venue-terms-ar"
              rows={4}
              dir="rtl"
              className="w-full px-3 py-2 rounded-sm border border-border-default bg-surface text-text-primary text-sm focus:border-accent-gold focus:outline-none focus:ring-1 focus:ring-accent-gold"
              {...register('contract_terms_ar')}
            />
          </div>
        </div>

        <div className="pt-sm flex justify-end">
          <Button
            variant="primary"
            type="submit"
            isLoading={saveVenue.isPending}
            startIcon={<FloppyDisk size={16} weight="regular" aria-hidden="true" />}
          >
            {t('venue.save')}
          </Button>
        </div>
      </form>

      {/* Right 5 cols: Live Document Header Preview */}
      <div className="lg:col-span-5 flex flex-col gap-md">
        <div className="flex items-center justify-between gap-sm">
          <h2 className="text-base font-semibold text-text-primary">{t('venue.previewTitle')}</h2>
          <div className="inline-flex items-center p-xs rounded-sm bg-muted border border-border-default">
            <button
              type="button"
              onClick={() => setPreviewLang('fr')}
              className={[
                'px-sm py-xs rounded-sm text-xs font-semibold cursor-pointer',
                previewLang === 'fr' ? 'bg-surface text-text-primary' : 'text-text-secondary',
              ].join(' ')}
            >
              FR
            </button>
            <button
              type="button"
              onClick={() => setPreviewLang('ar')}
              className={[
                'px-sm py-xs rounded-sm text-xs font-semibold cursor-pointer',
                previewLang === 'ar' ? 'bg-surface text-text-primary' : 'text-text-secondary',
              ].join(' ')}
            >
              AR
            </button>
          </div>
        </div>

        <div
          dir={previewLang === 'ar' ? 'rtl' : 'ltr'}
          className="bg-surface border border-border-default rounded-md p-lg shadow-[0_1px_2px_rgba(12,10,9,0.04)]"
        >
          <div className="flex items-start justify-between gap-md pb-md border-b-2 border-accent-gold">
            <div className="flex items-center gap-sm min-w-0">
              <div className="w-11 h-11 rounded-sm bg-primary text-on-primary border border-accent-gold flex items-center justify-center shrink-0">
                <span className="font-display text-base font-bold text-accent-gold-soft">
                  {monogram || 'DF'}
                </span>
              </div>
              <div className="min-w-0">
                <h3 className="font-display-bilingual text-lg font-bold text-text-primary leading-tight">
                  {previewName || 'Dar El Fête'}
                </h3>
                {previewTagline && (
                  <p className="text-xs font-semibold text-accent-gold">{previewTagline}</p>
                )}
                {previewAddress && (
                  <p className="text-xs text-text-secondary mt-0.5">{previewAddress}</p>
                )}
              </div>
            </div>
            <div className="text-end shrink-0 text-xs font-mono text-text-muted space-y-0.5">
              {w.phone && <BiDiText className="block text-text-primary">{w.phone}</BiDiText>}
              {w.matricule_fiscal && (
                <span className="block">
                  MF : <BiDiText>{w.matricule_fiscal}</BiDiText>
                </span>
              )}
            </div>
          </div>
          <p className="text-xs text-text-muted pt-md">{t('venue.previewNote')}</p>
        </div>
      </div>
    </section>
  );
}
