import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type {
  AppLang,
  BookingExtra,
  BookingWithBalance,
  Client,
  Hall,
  Payment,
  VenueSettings,
} from '@/types/database';
import { Button, Modal } from '@/components/ui';
import {
  PrintableContractA4,
  PrintLanguageToggle,
  type PrintLangMode,
} from '@/components/print';

export interface ContractPrintModalProps {
  open: boolean;
  onClose: () => void;
  booking: BookingWithBalance;
  client: Client | null;
  hall: Hall | null;
  extras: BookingExtra[];
  payments: Payment[];
  venueSettings: VenueSettings | null;
}

export function ContractPrintModal({
  open,
  onClose,
  booking,
  client,
  hall,
  extras,
  payments,
  venueSettings,
}: ContractPrintModalProps) {
  const { t, i18n } = useTranslation(['print', 'common']);
  const defaultMode: PrintLangMode = (i18n.language === 'ar' ? 'ar' : 'fr') as AppLang;
  const [langMode, setLangMode] = useState<PrintLangMode>(defaultMode);

  if (!open) return null;

  const sheet = (
    <PrintableContractA4
      booking={booking}
      client={client}
      hall={hall}
      extras={extras}
      payments={payments}
      venueSettings={venueSettings}
      langMode={langMode}
    />
  );

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        size="xl"
        title={t('print:contract.modalTitle')}
        subtitle={booking.reference_code}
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
              {t('print:contract.printAction')}
            </Button>
          </>
        }
      >
        {sheet}
      </Modal>

      {/* Dedicated print portal so window.print() renders ONLY the A4 contract safely */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div className="hidden print:block print-portal">{sheet}</div>,
          document.body
        )}
    </>
  );
}
