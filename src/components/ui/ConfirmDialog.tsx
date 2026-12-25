import { Warning } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Modal } from './Modal';
import { Button } from './Button';

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'warning';
  isLoading?: boolean;
}

/**
 * Accessible replacement for native window.confirm() / window.alert().
 */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  cancelLabel,
  tone = 'danger',
  isLoading = false,
}: ConfirmDialogProps) {
  const { t } = useTranslation('common');

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isLoading}>
            {cancelLabel ?? t('actions.cancel')}
          </Button>
          <Button
            variant={tone === 'danger' ? 'danger' : 'primary'}
            onClick={onConfirm}
            isLoading={isLoading}
          >
            {confirmLabel ?? t('actions.confirm')}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-md">
        <div
          className={[
            'w-10 h-10 rounded-sm border flex items-center justify-center shrink-0',
            tone === 'danger'
              ? 'bg-danger-soft border-danger-border text-danger'
              : 'bg-warning-soft border-warning-border text-warning',
          ].join(' ')}
        >
          <Warning size={20} weight="regular" aria-hidden="true" />
        </div>
        <p className="text-sm text-text-secondary leading-relaxed">{description}</p>
      </div>
    </Modal>
  );
}
