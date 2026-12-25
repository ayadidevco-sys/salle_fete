import { Plus, Trash } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Button, MoneyAmount } from '@/components/ui';
import { tndToMillimes } from '@/utils/currency';
import type { BookingExtraInput } from '../bookings.schema';

export interface BookingExtrasEditorProps {
  extras: BookingExtraInput[];
  onChange: (next: BookingExtraInput[]) => void;
}

export function BookingExtrasEditor({ extras, onChange }: BookingExtrasEditorProps) {
  const { t } = useTranslation('bookings');

  const handleAdd = () => {
    onChange([...extras, { label: '', quantity: 1, unitPriceTnd: 0 }]);
  };

  const handleUpdate = (index: number, patch: Partial<BookingExtraInput>) => {
    onChange(extras.map((item, idx) => (idx === index ? { ...item, ...patch } : item)));
  };

  const handleRemove = (index: number) => {
    onChange(extras.filter((_, idx) => idx !== index));
  };

  return (
    <div className="bg-surface border border-border-default rounded-md p-md flex flex-col gap-sm">
      <div className="flex items-center justify-between gap-sm">
        <h3 className="text-sm font-semibold text-text-primary">{t('form.sectionExtras')}</h3>
        <Button
          variant="secondary"
          size="sm"
          startIcon={<Plus size={14} weight="regular" aria-hidden="true" />}
          onClick={handleAdd}
        >
          {t('form.addExtra')}
        </Button>
      </div>

      {extras.length === 0 ? (
        <p className="text-xs text-text-muted py-sm">{t('form.noExtras')}</p>
      ) : (
        <div className="overflow-x-auto -mx-1 px-1">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="text-text-muted uppercase tracking-wider border-b border-border-subtle">
                <th className="py-2 ps-0.5 pe-2 text-start font-semibold">{t('form.extraLabel')}</th>
                <th className="py-2 px-2 text-start font-semibold w-20">{t('form.extraQty')}</th>
                <th className="py-2 px-2 text-start font-semibold w-32">{t('form.extraUnitPrice')}</th>
                <th className="py-2 px-2 text-end font-semibold w-28">{t('form.extraSubtotal')}</th>
                <th className="py-2 ps-2 pe-0.5 w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {extras.map((item, idx) => {
                const subtotalMillimes = item.quantity * tndToMillimes(item.unitPriceTnd);
                return (
                  <tr key={idx}>
                    <td className="py-2 ps-0.5 pe-2">
                      <input
                        type="text"
                        value={item.label}
                        onChange={(e) => handleUpdate(idx, { label: e.target.value })}
                        placeholder={t('form.extraLabelPlaceholder')}
                        className="w-full min-h-9 px-2.5 rounded-sm border border-border-default bg-surface text-sm text-text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-accent-gold focus-visible:border-accent-gold"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="number"
                        min={1}
                        step={1}
                        placeholder="1"
                        value={item.quantity === 0 ? '' : item.quantity}
                        onFocus={(e) => e.currentTarget.select()}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/^0+(?=\d)/, '');
                          e.target.value = raw;
                          handleUpdate(idx, {
                            quantity: raw === '' ? 0 : Math.max(1, Number(raw) || 1),
                          });
                        }}
                        onBlur={() => {
                          if (!item.quantity || item.quantity < 1) {
                            handleUpdate(idx, { quantity: 1 });
                          }
                        }}
                        className="w-full min-h-9 px-2 rounded-sm border border-border-default bg-surface text-sm font-mono tabular-nums text-text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-accent-gold focus-visible:border-accent-gold"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="number"
                        min={0}
                        step="0.5"
                        placeholder="0"
                        value={item.unitPriceTnd === 0 ? '' : item.unitPriceTnd}
                        onFocus={(e) => e.currentTarget.select()}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/^0+(?=\d)/, '');
                          e.target.value = raw;
                          handleUpdate(idx, {
                            unitPriceTnd: raw === '' ? 0 : Math.max(0, Number(raw) || 0),
                          });
                        }}
                        className="w-full min-h-9 px-2 rounded-sm border border-border-default bg-surface text-sm font-mono tabular-nums text-text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-accent-gold focus-visible:border-accent-gold"
                      />
                    </td>
                    <td className="py-2 px-2 text-end">
                      <MoneyAmount
                        millimes={subtotalMillimes}
                        compact
                        className="text-xs font-semibold text-text-primary"
                      />
                    </td>
                    <td className="py-2 ps-2 pe-0.5 text-end">
                      <button
                        type="button"
                        onClick={() => handleRemove(idx)}
                        aria-label={t('form.removeExtra')}
                        className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-sm text-text-muted hover:bg-danger-soft hover:text-danger cursor-pointer"
                      >
                        <Trash size={15} weight="regular" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
