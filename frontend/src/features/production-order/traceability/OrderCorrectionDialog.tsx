import { useState } from 'react';
import { X, ShieldAlert, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface OrderCorrectionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: number;
  orderNumber: string;
  onApplyCorrection: (data: any) => Promise<any>;
  isApplying?: boolean;
}

export function OrderCorrectionDialog({
  isOpen,
  onClose,
  orderId,
  orderNumber,
  onApplyCorrection,
  isApplying = false
}: OrderCorrectionDialogProps) {
  const [entityType, setEntityType] = useState<'ORDER' | 'BUNDLE' | 'QC'>('ORDER');
  const [fieldName, setFieldName] = useState<string>('remarks');
  const [previousValue, setPreviousValue] = useState<string>('');
  const [updatedValue, setUpdatedValue] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [modifiedBy, setModifiedBy] = useState<string>('Admin Supervisor');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason || reason.trim().length < 8) {
      toast.error('A detailed, auditable correction reason (min 8 characters) is mandatory.');
      return;
    }

    try {
      await onApplyCorrection({
        entityType,
        entityId: orderId,
        fieldName,
        previousValue,
        updatedValue,
        reason,
        modifiedBy
      });
      toast.success('Authorized correction applied and logged to immutable audit trail.');
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Failed to apply authorized correction.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-lg bg-zinc-950 border border-white/10 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/10 bg-zinc-900/60">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                Authorized Historical Data Correction
              </h2>
              <p className="text-xs text-white/50">
                Order {orderNumber} • Audit Trail Guaranteed
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-white/50 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div className="p-3 rounded-lg bg-amber-500/5 border border-amber-500/20 text-amber-300">
            Per factory ISO/compliance policy, historical corrections do not delete raw records.
            The audit engine records previous and replacement values with your supervisor ID.
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-white/60 block mb-1">Target Entity</label>
              <select
                value={entityType}
                onChange={(e) => setEntityType(e.target.value as any)}
                className="w-full h-9 px-2.5 bg-zinc-900 border border-white/10 rounded-lg text-white"
              >
                <option value="ORDER">Production Order Header</option>
                <option value="BUNDLE">Bundle Record</option>
                <option value="QC">QC Inspection Session</option>
              </select>
            </div>

            <div>
              <label className="text-white/60 block mb-1">Field Name to Correct</label>
              <input
                type="text"
                value={fieldName}
                onChange={(e) => setFieldName(e.target.value)}
                placeholder="e.g. remarks, completedQuantity"
                className="w-full h-9 px-2.5 bg-zinc-900 border border-white/10 rounded-lg text-white"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-white/60 block mb-1">Previous / Existing Value</label>
              <input
                type="text"
                value={previousValue}
                onChange={(e) => setPreviousValue(e.target.value)}
                placeholder="Current value"
                className="w-full h-9 px-2.5 bg-zinc-900 border border-white/10 rounded-lg text-white/70"
              />
            </div>

            <div>
              <label className="text-white/60 block mb-1">Corrected Value</label>
              <input
                type="text"
                value={updatedValue}
                onChange={(e) => setUpdatedValue(e.target.value)}
                placeholder="New validated value"
                className="w-full h-9 px-2.5 bg-zinc-900 border border-white/10 rounded-lg text-white font-semibold"
                required
              />
            </div>
          </div>

          <div>
            <label className="text-white/60 block mb-1">Authorizing Supervisor / User</label>
            <input
              type="text"
              value={modifiedBy}
              onChange={(e) => setModifiedBy(e.target.value)}
              className="w-full h-9 px-2.5 bg-zinc-900 border border-white/10 rounded-lg text-white"
              required
            />
          </div>

          <div>
            <label className="text-white/60 block mb-1">
              Mandatory Reason for Correction <span className="text-amber-400">*</span>
            </label>
            <textarea
              rows={3}
              placeholder="Explain why this historical correction is needed (e.g. sensor count misread, manual count verified by shift supervisor)..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full p-2.5 bg-zinc-900 border border-white/10 rounded-lg text-white resize-none"
              required
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="border-white/10 text-white/70 hover:text-white"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isApplying}
              className="bg-amber-600 hover:bg-amber-500 text-white font-semibold"
            >
              {isApplying ? 'Applying...' : 'Authorize & Log Correction'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
