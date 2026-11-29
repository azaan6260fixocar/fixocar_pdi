import { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { DefectSeverity, DefectType, ImperfectionPin } from '../types/pdi';
import { DEFECT_SEVERITIES, DEFECT_TYPES } from '../data/panelsConfig';

interface ImperfectionBottomSheetProps {
  open: boolean;
  panelLabel: string;
  pinNumber: number;
  nx: number;
  ny: number;
  existingPin: ImperfectionPin | null;
  onClose: () => void;
  onSave: (payload: {
    defectType: DefectType;
    severity: DefectSeverity;
    note: string;
  }) => void;
  onDelete?: (pinId: string) => void;
}

export function ImperfectionBottomSheet({
  open,
  panelLabel,
  pinNumber,
  nx,
  ny,
  existingPin,
  onClose,
  onSave,
  onDelete,
}: ImperfectionBottomSheetProps) {
  const [defectType, setDefectType] = useState<DefectType>('Scratch');
  const [severity, setSeverity] = useState<DefectSeverity>('Minor');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!open) return;
    if (existingPin) {
      setDefectType(existingPin.defectType);
      setSeverity(existingPin.severity);
      setNote(existingPin.note);
    } else {
      setDefectType('Scratch');
      setSeverity('Minor');
      setNote('');
    }
  }, [open, existingPin]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onSave({
      defectType,
      severity,
      note: note.trim(),
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="imperfection-sheet-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        {/* Drag Handle Affordance (Mobile) */}
        <div className="pt-3 pb-1 flex justify-center sm:hidden" aria-hidden="true">
          <div className="w-10 h-1.5 rounded-full bg-slate-300" />
        </div>

        {/* Sheet Header */}
        <div className="px-5 pt-3 pb-4 sm:pt-5 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-semibold text-slate-800">
                Pin #{pinNumber}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{panelLabel}</span>
            </div>
            <h3
              id="imperfection-sheet-title"
              className="text-base font-semibold text-slate-900 mt-0.5"
            >
              {existingPin ? 'Edit Marked Imperfection' : 'Tag Panel Imperfection'}
            </h3>
            <p className="text-xs font-mono tabular-nums text-slate-500 mt-1">
              Normalized coords: nx {nx.toFixed(4)} · ny {ny.toFixed(4)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close imperfection sheet"
            className="min-h-[40px] min-w-[40px] rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Sheet Body */}
        <div className="px-5 py-4 overflow-y-auto space-y-5">
          {/* Defect Type */}
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-2">
              Defect Type
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {DEFECT_TYPES.map((type) => {
                const selected = defectType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setDefectType(type)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-lg text-left text-xs sm:text-sm font-medium border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                      selected
                        ? 'bg-blue-50 border-blue-700 text-blue-900'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Severity */}
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-2">
              Severity
            </span>
            <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-slate-100 border border-slate-200/80">
              {DEFECT_SEVERITIES.map((level) => {
                const selected = severity === level;
                const activeClasses =
                  level === 'Major'
                    ? 'bg-red-700 text-white shadow-sm'
                    : level === 'Moderate'
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'bg-slate-900 text-white shadow-sm';

                return (
                  <button
                    key={level}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setSeverity(level)}
                    className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                      selected
                        ? activeClasses
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                    }`}
                  >
                    {level}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Short Note */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="imperfection-note-input"
                className="text-xs font-semibold text-slate-700"
              >
                Short Note
              </label>
              <span className="text-[11px] font-mono tabular-nums text-slate-400">
                {note.length}/180
              </span>
            </div>
            <textarea
              id="imperfection-note-input"
              rows={3}
              maxLength={180}
              placeholder="e.g. 2cm clearcoat scuff near wheel arch lip; OEM thickness 114 µm."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 resize-none focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-600/15"
            />
          </div>
        </div>

        {/* Fixed Bottom Action Row */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
          {existingPin && onDelete ? (
            <button
              type="button"
              onClick={() => onDelete(existingPin.id)}
              className="min-h-[44px] px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium text-red-700 hover:bg-red-50 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Remove Pin</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-lg text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cancel
            </button>
          )}

          <div className="flex items-center gap-2">
            {existingPin && (
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-3.5 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-200/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              {existingPin ? 'Update Pin' : `Save Pin #${pinNumber}`}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
