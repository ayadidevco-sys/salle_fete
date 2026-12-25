import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Check,
  EnvelopeSimple,
  IdentificationCard,
  MapPin,
  Phone,
} from '@phosphor-icons/react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { Client } from '@/types/database';
import { Button, Input, Modal, useToast } from '@/components/ui';
import { clientFormSchema, type ClientFormValues } from '../clients.schema';
import { formatTunisianPhone } from '@/utils/phone';
import { useSaveClient } from '../useClients';

export interface ClientFormModalProps {
  open: boolean;
  onClose: () => void;
  editingClient: Client | null;
  onSaved?: (client: Client) => void;
}

export function ClientFormModal({
  open,
  onClose,
  editingClient,
  onSaved,
}: ClientFormModalProps) {
  const { t } = useTranslation(['clients', 'common']);
  const { showToast } = useToast();
  const saveClient = useSaveClient();
  const isEdit = Boolean(editingClient);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ClientFormValues>({
    resolver: zodResolver(clientFormSchema),
    defaultValues: {
      full_name: '',
      phone: '',
      secondary_phone: '',
      cin: '',
      email: '',
      address: '',
      notes: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    reset({
      full_name: editingClient?.full_name ?? '',
      phone: editingClient?.phone ? formatTunisianPhone(editingClient.phone) : '',
      secondary_phone: editingClient?.secondary_phone
        ? formatTunisianPhone(editingClient.secondary_phone)
        : '',
      cin: editingClient?.cin ?? '',
      email: editingClient?.email ?? '',
      address: editingClient?.address ?? '',
      notes: editingClient?.notes ?? '',
    });
  }, [open, editingClient, reset]);

  const onSubmit = async (values: ClientFormValues) => {
    try {
      const saved = await saveClient.mutateAsync({
        values,
        editingId: editingClient?.id,
      });
      showToast(
        t(isEdit ? 'clients:toasts.updated' : 'clients:toasts.created', {
          name: saved.full_name,
        }),
        'success'
      );
      onSaved?.(saved);
      onClose();
    } catch {
      showToast(t('clients:toasts.saveFailed'), 'danger');
    }
  };

  const resolveError = (msg?: string) => (msg ? t(msg) : undefined);

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={isEdit ? t('clients:modal.editTitle') : t('clients:modal.createTitle')}
      subtitle={t('clients:modal.subtitle')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saveClient.isPending}>
            {t('common:actions.cancel')}
          </Button>
          <Button
            variant="primary"
            type="submit"
            form="client-crm-form"
            isLoading={saveClient.isPending}
            startIcon={<Check size={16} weight="regular" aria-hidden="true" />}
          >
            {saveClient.isPending
              ? t('clients:modal.saving')
              : isEdit
                ? t('clients:modal.submitEdit')
                : t('clients:modal.submitCreate')}
          </Button>
        </>
      }
    >
      <form
        id="client-crm-form"
        onSubmit={(e) => void handleSubmit(onSubmit)(e)}
        className="flex flex-col gap-md"
        noValidate
      >
        <Input
          id="client-full-name"
          label={`${t('clients:modal.fullName')} *`}
          placeholder={t('clients:modal.fullNamePlaceholder')}
          error={resolveError(errors.full_name?.message)}
          {...register('full_name')}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
          <div className="flex flex-col gap-1">
            <label
              htmlFor="client-phone"
              className="text-xs font-semibold text-text-secondary"
            >
              {t('clients:modal.phone')} <span className="text-danger">*</span>
            </label>
            <div className="relative">
              <Phone
                size={16}
                weight="regular"
                aria-hidden="true"
                className="text-text-muted absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                id="client-phone"
                type="tel"
                dir="ltr"
                placeholder={t('clients:modal.phonePlaceholder')}
                className={[
                  'w-full ps-9 pe-3 py-2 min-h-10 rounded-sm border bg-surface text-text-primary font-mono text-sm tabular-nums',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:border-accent-gold',
                  errors.phone ? 'border-danger' : 'border-border-default',
                ].join(' ')}
                {...register('phone', {
                  onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                    e.target.value = formatTunisianPhone(e.target.value);
                  },
                })}
              />
            </div>
            {errors.phone?.message && (
              <p role="alert" className="text-xs font-medium text-danger">
                {resolveError(errors.phone.message)}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="client-secondary-phone"
              className="text-xs font-semibold text-text-secondary"
            >
              {t('clients:modal.secondaryPhone')}
            </label>
            <div className="relative">
              <Phone
                size={16}
                weight="regular"
                aria-hidden="true"
                className="text-text-muted absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                id="client-secondary-phone"
                type="tel"
                dir="ltr"
                placeholder={t('clients:modal.secondaryPhonePlaceholder')}
                className="w-full ps-9 pe-3 py-2 min-h-10 rounded-sm border border-border-default bg-surface text-text-primary font-mono text-sm tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:border-accent-gold"
                {...register('secondary_phone', {
                  onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                    e.target.value = formatTunisianPhone(e.target.value);
                  },
                })}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
          <div className="flex flex-col gap-1">
            <label
              htmlFor="client-cin"
              className="text-xs font-semibold text-text-secondary"
            >
              {t('clients:modal.cin')}
            </label>
            <div className="relative">
              <IdentificationCard
                size={16}
                weight="regular"
                aria-hidden="true"
                className="text-text-muted absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                id="client-cin"
                type="text"
                dir="ltr"
                inputMode="numeric"
                maxLength={8}
                placeholder={t('clients:modal.cinPlaceholder')}
                className={[
                  'w-full ps-9 pe-3 py-2 min-h-10 rounded-sm border bg-surface text-text-primary font-mono text-sm tabular-nums',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:border-accent-gold',
                  errors.cin ? 'border-danger' : 'border-border-default',
                ].join(' ')}
                {...register('cin', {
                  onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 8);
                  },
                })}
              />
            </div>
            {errors.cin?.message && (
              <p role="alert" className="text-xs font-medium text-danger">
                {resolveError(errors.cin.message)}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="client-email"
              className="text-xs font-semibold text-text-secondary"
            >
              {t('clients:modal.email')}
            </label>
            <div className="relative">
              <EnvelopeSimple
                size={16}
                weight="regular"
                aria-hidden="true"
                className="text-text-muted absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                id="client-email"
                type="email"
                dir="ltr"
                placeholder={t('clients:modal.emailPlaceholder')}
                className={[
                  'w-full ps-9 pe-3 py-2 min-h-10 rounded-sm border bg-surface text-text-primary font-mono text-sm',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:border-accent-gold',
                  errors.email ? 'border-danger' : 'border-border-default',
                ].join(' ')}
                {...register('email')}
              />
            </div>
            {errors.email?.message && (
              <p role="alert" className="text-xs font-medium text-danger">
                {resolveError(errors.email.message)}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="client-address"
            className="text-xs font-semibold text-text-secondary"
          >
            {t('clients:modal.address')}
          </label>
          <div className="relative">
            <MapPin
              size={16}
              weight="regular"
              aria-hidden="true"
              className="text-text-muted absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              id="client-address"
              type="text"
              placeholder={t('clients:modal.addressPlaceholder')}
              className="w-full ps-9 pe-3 py-2 min-h-10 rounded-sm border border-border-default bg-surface text-text-primary text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:border-accent-gold"
              {...register('address')}
            />
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="client-notes"
            className="text-xs font-semibold text-text-secondary"
          >
            {t('clients:modal.notes')}
          </label>
          <textarea
            id="client-notes"
            rows={3}
            placeholder={t('clients:modal.notesPlaceholder')}
            className="w-full px-3 py-2 rounded-sm border border-border-default bg-surface text-text-primary text-sm resize-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:border-accent-gold"
            {...register('notes')}
          />
        </div>
      </form>
    </Modal>
  );
}
