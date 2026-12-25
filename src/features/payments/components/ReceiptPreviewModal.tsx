import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { AppLang, Payment, VenueSettings } from '@/types/database';
import { Button, Modal } from '@/components/ui';
import {
  PrintableCashReceipt,
  PrintLanguageToggle,
  type PrintLangMode,
} from '@/components/print';
import { computeReceiptCumulativeTotals } from '@/utils/receiptTotals';
import type { EnrichedPayment } from '../usePayments';

export interface ReceiptPreviewModalProps {
  payment: EnrichedPayment | null;
  venueSettings: VenueSettings | null;
  /** All payments for the booking (or workspace) so historical balance as of this receipt is exact. */
  bookingPayments?: Payment[];
  onClose: () => void;
}

export function ReceiptPreviewModal({
  payment,
  venueSettings,
  bookingPayments,
  onClose,
}: ReceiptPreviewModalProps) {
  const { t, i18n } = useTranslation(['print', 'common']);
  const defaultMode: PrintLangMode = (i18n.language === 'ar' ? 'ar' : 'fr') as AppLang;
  const [langMode, setLangMode] = useState<PrintLangMode>(defaultMode);

  const cumulativeTotals = useMemo(() => {
    if (!payment || !payment.booking) return undefined;
    return computeReceiptCumulativeTotals(
      payment,
      bookingPayments ?? [],
      payment.booking.total_price_millimes
    );
  }, [payment, bookingPayments]);

  if (!payment) return null;

  const isRefund = payment.tx_type === 'REFUND';

  const sheet = (
    <PrintableCashReceipt
      payment={payment}
      booking={payment.booking}
      client={payment.booking?.client ?? null}
      hall={payment.booking?.hall ?? null}
      venueSettings={venueSettings}
      langMode={langMode}
      cumulativeTotals={cumulativeTotals}
    />
  );

  return (
    <>
      <Modal
        open={Boolean(payment)}
        onClose={onClose}
        size="md"
        title={isRefund ? t('print:receipt.refundModalTitle') : t('print:receipt.modalTitle')}
        headerAction={<PrintLanguageToggle value={langMode} onChange={setLangMode} />}
        footer={
          <>
            <Button variant="secondary" onClick={onClose}>
              {t('common:actions.close')}
            </Button>
            <Button
              variant="primary"
              startIcon={<Printer size={16} weight="regular" aria-hidden="true" />}
              onClick={() => window.print()}
            >
              {t('print:receipt.printAction')}
            </Button>
          </>
        }
      >
        {sheet}
      </Modal>

      {/* Dedicated print portal so window.print() renders ONLY the receipt safely */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div className="hidden print:block print-portal">{sheet}</div>,
          document.body
        )}
    </>
  );
}
