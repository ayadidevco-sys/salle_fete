import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Building,
  Check,
  CheckSquare,
  CurrencyDollar,
  Moon,
  Palette,
  Plus,
  Sparkle,
  Sun,
  Users,
} from '@phosphor-icons/react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import {
  HALL_COLOR_SWATCHES,
  type Amenity,
  type AppLang,
  type HallWithDetails,
} from '@/types/database';
import { Button, Drawer, Input, useToast } from '@/components/ui';
import { millimesToTnd } from '@/utils/currency';
import { getLocalizedField } from '@/utils/i18nHelpers';
import {
  defaultHallColorHex,
  hallFormSchema,
  makeRateKey,
  RATE_TIERS,
  TIME_SLOTS,
  type HallFormValues,
  type RateMatrixKey,
} from '../halls.schema';
import { useCreateAmenity, useSaveHall } from '../useHalls';

export interface HallEditorDrawerProps {
  open: boolean;
  onClose: () => void;
  editingHall: HallWithDetails | null;
  amenities: Amenity[];
  nextSortOrder: number;
}

function buildInitialRateMatrix(hall: HallWithDetails | null): Record<RateMatrixKey, string> {
  const matrix = {} as Record<RateMatrixKey, string>;
  const existing = new Map<string, number>(
    (hall?.rate_cards ?? []).map((r) => [`${r.tier}_${r.time_slot}`, r.price_millimes])
  );
  for (const tier of RATE_TIERS) {
    for (const slot of TIME_SLOTS) {
      const key = makeRateKey(tier, slot);
      const val = existing.get(key);
      matrix[key] = val !== undefined && val !== 0 ? String(millimesToTnd(val)) : '';
    }
  }
  return matrix;
}

export function HallEditorDrawer({
  open,
  onClose,
  editingHall,
  amenities,
  nextSortOrder,
}: HallEditorDrawerProps) {
  const { t, i18n } = useTranslation(['halls', 'common']);
  const lang: AppLang = i18n.language === 'ar' ? 'ar' : 'fr';
  const { showToast } = useToast();
  const saveHall = useSaveHall();
  const createAmenity = useCreateAmenity();
  const isEdit = Boolean(editingHall);

  const [rateMatrix, setRateMatrix] = useState<Record<RateMatrixKey, string>>(() =>
    buildInitialRateMatrix(editingHall)
  );
  const [selectedAmenityIds, setSelectedAmenityIds] = useState<string[]>([]);
  const [customAmenity, setCustomAmenity] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<HallFormValues>({
    resolver: zodResolver(hallFormSchema),
    defaultValues: {
      name: '',
      name_ar: '',
      capacity: 300,
      color_hex: defaultHallColorHex,
      description: '',
      description_ar: '',
      is_active: true,
    },
  });

  const colorHex = watch('color_hex');
  const isActive = watch('is_active');

  useEffect(() => {
    if (!open) return;
    reset({
      name: editingHall?.name ?? '',
      name_ar: editingHall?.name_ar ?? '',
      capacity: editingHall?.capacity ?? 300,
      color_hex: editingHall?.color_hex ?? defaultHallColorHex,
      description: editingHall?.description ?? '',
      description_ar: editingHall?.description_ar ?? '',
      is_active: editingHall?.is_active ?? true,
    });
    setRateMatrix(buildInitialRateMatrix(editingHall));
    setSelectedAmenityIds((editingHall?.amenities ?? []).map((a) => a.id));
    setCustomAmenity('');
  }, [open, editingHall, reset]);

  const toggleAmenity = (id: string) => {
    setSelectedAmenityIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAddCustomAmenity = async () => {
    const trimmed = customAmenity.trim();
    if (!trimmed) return;
    try {
      const created = await createAmenity.mutateAsync({ name: trimmed });
      setSelectedAmenityIds((prev) => [...prev, created.id]);
      setCustomAmenity('');
      showToast(t('halls:toasts.amenityAdded'), 'success');
    } catch {
      showToast(t('common:errors.generic'), 'danger');
    }
  };

  const onSubmit = async (values: HallFormValues) => {
    try {
      const saved = await saveHall.mutateAsync({
        values,
        rateMatrixTnd: rateMatrix,
        selectedAmenityIds,
        editingHallId: editingHall?.id,
        nextSortOrder,
      });
      showToast(
        t(isEdit ? 'halls:toasts.updated' : 'halls:toasts.created', { name: saved.name }),
        'success'
      );
      onClose();
    } catch {
      showToast(t('halls:toasts.saveFailed'), 'danger');
    }
  };

  const resolveError = (msg?: string) => (msg ? t(msg) : undefined);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      size="lg"
      title={isEdit ? t('halls:editor.editTitle') : t('halls:editor.createTitle')}
      subtitle={t('halls:editor.subtitle')}
      headerBadge={
        <button
          type="button"
          onClick={() => setValue('is_active', !isActive)}
          aria-pressed={isActive}
          className={[
            'inline-flex items-center gap-xs px-sm py-xs min-h-8 rounded-full border text-xs font-semibold whitespace-nowrap cursor-pointer',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold',
            isActive
              ? 'bg-success-soft text-success border-success-border'
              : 'bg-muted text-text-muted border-border-default',
          ].join(' ')}
        >
          <span
            aria-hidden="true"
            className={['w-2 h-2 rounded-full', isActive ? 'bg-success' : 'bg-text-muted'].join(' ')}
          />
          <span>{isActive ? t('halls:status.active') : t('halls:status.archived')}</span>
        </button>
      }
      footer={
        <div className="flex items-center justify-end gap-sm w-full">
          <Button variant="secondary" onClick={onClose} disabled={saveHall.isPending}>
            {t('common:actions.cancel')}
          </Button>
          <Button
            variant="primary"
            type="submit"
            form="hall-editor-form"
            isLoading={saveHall.isPending}
            startIcon={<Check size={16} weight="regular" aria-hidden="true" />}
          >
            {saveHall.isPending ? t('halls:editor.saving') : t('halls:editor.save')}
          </Button>
        </div>
      }
    >
      <form
        id="hall-editor-form"
        onSubmit={(e) => void handleSubmit(onSubmit)(e)}
        className="flex flex-col gap-lg"
        noValidate
      >
        {/* Section 1: Identity & Color */}
        <section className="bg-muted border border-border-subtle rounded-md p-md flex flex-col gap-md">
          <div className="flex items-center gap-sm border-b border-border-default pb-sm">
            <Building size={18} weight="regular" aria-hidden="true" className="text-accent-gold" />
            <h3 className="text-sm font-semibold text-text-primary">
              {t('halls:editor.secIdentity')}
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
            <Input
              id="hall-name-fr"
              label={`${t('halls:editor.nameFr')} *`}
              placeholder={t('halls:editor.nameFrPlaceholder')}
              error={resolveError(errors.name?.message)}
              {...register('name')}
            />
            <Input
              id="hall-name-ar"
              label={t('halls:editor.nameAr')}
              dir="rtl"
              placeholder={t('halls:editor.nameArPlaceholder')}
              {...register('name_ar')}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-md items-start">
            <div className="sm:col-span-4 flex flex-col gap-1">
              <label
                htmlFor="hall-capacity"
                className="text-xs font-semibold text-text-secondary flex items-center gap-xs"
              >
                <Users size={15} weight="regular" aria-hidden="true" className="text-text-muted" />
                <span>{t('halls:editor.capacity')} *</span>
              </label>
              <input
                id="hall-capacity"
                type="number"
                dir="ltr"
                min={1}
                className={[
                  'w-full min-h-10 px-3 py-2 rounded-sm border bg-surface text-text-primary font-mono text-sm tabular-nums',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold',
                  errors.capacity ? 'border-danger' : 'border-border-default',
                ].join(' ')}
                {...register('capacity')}
              />
              {errors.capacity?.message && (
                <p role="alert" className="text-xs font-medium text-danger">
                  {resolveError(errors.capacity.message)}
                </p>
              )}
            </div>

            <div className="sm:col-span-8 flex flex-col gap-xs">
              <span className="text-xs font-semibold text-text-secondary flex items-center gap-xs">
                <Palette size={15} weight="regular" aria-hidden="true" className="text-text-muted" />
                <span>{t('halls:editor.colorLabel')}</span>
              </span>
              <div className="flex flex-wrap items-center gap-sm pt-xs">
                {HALL_COLOR_SWATCHES.map((swatch) => {
                  const selected = colorHex.toLowerCase() === swatch.hex.toLowerCase();
                  return (
                    <button
                      key={swatch.key}
                      type="button"
                      onClick={() => setValue('color_hex', swatch.hex)}
                      aria-label={lang === 'ar' ? swatch.labelAr : swatch.labelFr}
                      aria-pressed={selected}
                      style={{ backgroundColor: swatch.hex }}
                      className={[
                        'w-8 h-8 rounded-full flex items-center justify-center text-on-primary cursor-pointer',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold',
                        selected ? 'ring-2 ring-offset-2 ring-text-primary' : '',
                      ].join(' ')}
                    >
                      {selected && <Check size={14} weight="bold" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
            <Input
              id="hall-desc-fr"
              label={t('halls:editor.descFr')}
              {...register('description')}
            />
            <Input
              id="hall-desc-ar"
              label={t('halls:editor.descAr')}
              dir="rtl"
              {...register('description_ar')}
            />
          </div>
        </section>

        {/* Section 2: 4x3 Rate Matrix */}
        <section className="flex flex-col gap-sm">
          <div className="flex flex-wrap items-center justify-between gap-sm">
            <div className="flex items-center gap-sm">
              <CurrencyDollar size={18} weight="regular" aria-hidden="true" className="text-accent-gold" />
              <h3 className="text-sm font-semibold text-text-primary">
                {t('halls:editor.secRates')}
              </h3>
            </div>
            <span className="text-xs text-text-muted">{t('halls:editor.ratesHint')}</span>
          </div>

          <div className="border border-border-default rounded-md overflow-x-auto bg-surface">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="bg-muted border-b border-border-default text-xs font-semibold text-text-muted">
                  <th className="py-sm px-md text-start uppercase tracking-wider whitespace-nowrap">
                    {t('halls:editor.tierCol')}
                  </th>
                  <th className="py-sm px-sm text-end whitespace-nowrap">
                    <span className="inline-flex items-center gap-xs text-text-primary">
                      <Sun size={14} weight="regular" aria-hidden="true" className="text-warning" />
                      <span>{t('common:timeSlots.DAY')}</span>
                    </span>
                  </th>
                  <th className="py-sm px-sm text-end whitespace-nowrap">
                    <span className="inline-flex items-center gap-xs text-text-primary">
                      <Moon size={14} weight="regular" aria-hidden="true" className="text-accent-navy" />
                      <span>{t('common:timeSlots.NIGHT')}</span>
                    </span>
                  </th>
                  <th className="py-sm px-sm text-end whitespace-nowrap">
                    <span className="inline-flex items-center gap-xs text-text-primary">
                      <Sparkle size={14} weight="regular" aria-hidden="true" className="text-accent-gold" />
                      <span>{t('common:timeSlots.FULL_DAY')}</span>
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {RATE_TIERS.map((tier) => (
                  <tr key={tier}>
                    <td className="py-sm px-md text-xs font-semibold text-text-primary whitespace-nowrap">
                      {t(`common:rateTiers.${tier}`)}
                    </td>
                    {TIME_SLOTS.map((slot) => {
                      const key = makeRateKey(tier, slot);
                      return (
                        <td key={slot} className="py-xs px-sm">
                          <input
                            type="text"
                            dir="ltr"
                            inputMode="decimal"
                            placeholder="0"
                            aria-label={`${t(`common:rateTiers.${tier}`)} ${t(`common:timeSlots.${slot}`)}`}
                            value={rateMatrix[key]}
                            onFocus={(e) => e.currentTarget.select()}
                            onChange={(e) => {
                              const cleaned = e.target.value.replace(/^0+(?=\d)/, '');
                              setRateMatrix((prev) => ({ ...prev, [key]: cleaned }));
                            }}
                            className="w-full min-w-[84px] min-h-9 px-sm py-xs text-end rounded-sm border border-border-default bg-canvas font-mono text-sm text-text-primary tabular-nums focus:bg-surface focus:border-accent-gold focus:outline-none focus:ring-1 focus:ring-accent-gold"
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 3: Amenities Checklist + Custom Input */}
        <section className="flex flex-col gap-sm">
          <div className="flex items-center justify-between gap-sm">
            <div className="flex items-center gap-sm">
              <CheckSquare size={18} weight="regular" aria-hidden="true" className="text-accent-gold" />
              <h3 className="text-sm font-semibold text-text-primary">
                {t('halls:editor.secAmenities')}
              </h3>
            </div>
            <span className="px-sm py-xs rounded-full bg-accent-gold-soft text-accent-gold border border-accent-gold-border text-xs font-semibold whitespace-nowrap">
              {t('halls:editor.selectedCount', { count: selectedAmenityIds.length })}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
            {amenities.map((amenity) => {
              const checked = selectedAmenityIds.includes(amenity.id);
              return (
                <label
                  key={amenity.id}
                  className="flex items-center gap-sm p-sm rounded-sm border border-border-default bg-surface hover:bg-muted cursor-pointer text-sm"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleAmenity(amenity.id)}
                    className="rounded-sm border-border-default accent-accent-gold"
                  />
                  <span className="text-text-primary truncate">
                    {getLocalizedField(amenity.name, amenity.name_ar, lang)}
                  </span>
                </label>
              );
            })}
          </div>

          <div className="flex items-center gap-sm pt-xs">
            <input
              type="text"
              value={customAmenity}
              onChange={(e) => setCustomAmenity(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleAddCustomAmenity();
                }
              }}
              placeholder={t('halls:editor.customAmenityPlaceholder')}
              aria-label={t('halls:editor.customAmenityPlaceholder')}
              className="flex-1 min-h-10 px-3 py-2 rounded-sm border border-border-default bg-surface text-text-primary text-sm focus:border-accent-gold focus:outline-none focus:ring-1 focus:ring-accent-gold"
            />
            <Button
              variant="secondary"
              type="button"
              onClick={() => void handleAddCustomAmenity()}
              isLoading={createAmenity.isPending}
              startIcon={<Plus size={16} weight="regular" aria-hidden="true" />}
            >
              {t('halls:actions.addAmenity')}
            </Button>
          </div>
        </section>
      </form>
    </Drawer>
  );
}
