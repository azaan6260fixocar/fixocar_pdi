import { useRef } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Droplets,
  FolderOpen,
  Palette,
  Trash2,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  CheckStatus,
  ExteriorSideId,
  ExteriorSidePhoto,
  FluidLevelStatus,
  InspectionSegmentsState,
  OrvmDirections,
} from '../types/pdi';
import {
  ELECTRICAL_CHECK_GROUPS,
  ELECTRICAL_CHECK_ITEMS,
  EXTERIOR_SIDES,
  FLUID_CHECK_ITEMS,
  isElectricalFlagged,
  isFluidFlagged,
  MECHANICAL_CHECK_GROUPS,
  MECHANICAL_CHECK_ITEMS,
} from '../data/segmentsConfig';

interface FourSideOverviewCardProps {
  sides: InspectionSegmentsState['sides'];
  onCaptureSidePhoto: (side: ExteriorSideId, photo: ExteriorSidePhoto) => void;
  onRemoveSidePhoto: (side: ExteriorSideId) => void;
  onToggleColourMismatch: (side: ExteriorSideId) => void;
  onUpdateMismatchNote: (side: ExteriorSideId, note: string) => void;
}

export function FourSideOverviewCard({
  sides,
  onCaptureSidePhoto,
  onRemoveSidePhoto,
  onToggleColourMismatch,
  onUpdateMismatchNote,
}: FourSideOverviewCardProps) {
  const fileInputsRef = useRef<Record<ExteriorSideId, HTMLInputElement | null>>({
    left: null,
    right: null,
    front: null,
    rear: null,
  });

  const capturedCount = EXTERIOR_SIDES.filter((s) => Boolean(sides[s.id]?.photo)).length;
  const mismatchCount = EXTERIOR_SIDES.filter((s) => sides[s.id]?.hasColourMismatch).length;

  const handleSimulatedCapture = (sideId: ExteriorSideId, sampleUrl: string) => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const stamp = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
    const fileName = `SIDE_${sideId.toUpperCase()}_${stamp}.jpg`;
    onCaptureSidePhoto(sideId, {
      localPath: `/storage/emulated/0/DCIM/BayCheckPDI/${fileName}`,
      fileName,
      previewUrl: sampleUrl,
      capturedAt: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      source: 'camera_capture',
    });
  };

  const handleFileUpload = (
    sideId: ExteriorSideId,
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const previewUrl = typeof reader.result === 'string' ? reader.result : '';
      const sanitized = file.name.replace(/\s+/g, '_');
      onCaptureSidePhoto(sideId, {
        localPath: `/storage/emulated/0/DCIM/BayCheckPDI/${sanitized}`,
        fileName: sanitized,
        previewUrl,
        capturedAt: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        source: 'device_upload',
      });
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  return (
    <section
      aria-labelledby="four-side-overview-heading"
      className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200">
        <div>
          <h2
            id="four-side-overview-heading"
            className="text-base sm:text-lg font-bold tracking-tight text-slate-900"
          >
            4-Side Exterior Photos &amp; Colour Mismatch Check
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Capture full Left, Right, Front, and Rear exterior shots and mark any paint shade or repaint colour mismatch directly on each side.
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-600 flex items-center gap-2 shrink-0">
          <span>
            <strong className="text-slate-900">{capturedCount}/4</strong> captured
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className={mismatchCount > 0 ? 'text-red-700 font-semibold' : 'text-emerald-700 font-medium'}>
            {mismatchCount > 0 ? `${mismatchCount} Colour Mismatch` : 'No Mismatch'}
          </span>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {EXTERIOR_SIDES.map((sideMeta) => {
          const rec = sides[sideMeta.id];
          const hasPhoto = Boolean(rec?.photo);
          const mismatch = Boolean(rec?.hasColourMismatch);

          return (
            <div
              key={sideMeta.id}
              className={`rounded-xl border p-3.5 flex flex-col gap-3 transition-colors ${
                mismatch
                  ? 'border-red-300 bg-red-50/40'
                  : 'border-slate-200 bg-slate-50/50'
              }`}
            >
              <input
                ref={(el) => {
                  fileInputsRef.current[sideMeta.id] = el;
                }}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => handleFileUpload(sideMeta.id, e)}
                className="sr-only"
                aria-label={`Upload ${sideMeta.label}`}
              />

              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  {sideMeta.label}
                </h3>
                {hasPhoto && (
                  <button
                    type="button"
                    onClick={() => onRemoveSidePhoto(sideMeta.id)}
                    aria-label={`Remove ${sideMeta.label}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Photo Slot */}
              <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-slate-900 border border-slate-200 flex items-center justify-center">
                {rec?.photo ? (
                  <>
                    <img
                      src={rec.photo.previewUrl}
                      alt={sideMeta.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-2.5 py-2 flex items-center justify-between text-[11px] text-white">
                      <span className="truncate font-mono">{rec.photo.fileName}</span>
                      <span className="font-mono tabular-nums shrink-0 ml-1">
                        {rec.photo.capturedAt}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="px-3 text-center">
                    <Camera className="w-6 h-6 text-slate-400 mx-auto" aria-hidden="true" />
                    <p className="text-[11px] text-slate-300 mt-1.5 leading-snug">
                      {sideMeta.guidance}
                    </p>
                  </div>
                )}
              </div>

              {/* Capture & Upload Actions */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSimulatedCapture(sideMeta.id, sideMeta.sampleUrl)}
                  className="flex-1 min-h-[40px] px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{hasPhoto ? 'Retake' : 'Capture'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputsRef.current[sideMeta.id]?.click()}
                  aria-label={`Upload local file for ${sideMeta.label}`}
                  className="min-h-[40px] min-w-[40px] rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <FolderOpen className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {/* Colour Mismatch Toggle & Note right on the side card */}
              <button
                type="button"
                onClick={() => onToggleColourMismatch(sideMeta.id)}
                className={`min-h-[40px] w-full px-3 py-2 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  mismatch
                    ? 'bg-red-700 hover:bg-red-800 text-white border-red-700'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                }`}
              >
                {mismatch ? (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Colour Mismatch Marked</span>
                  </>
                ) : (
                  <>
                    <Palette className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Mark Colour Mismatch</span>
                  </>
                )}
              </button>

              {mismatch && (
                <input
                  type="text"
                  value={rec?.mismatchNote ?? ''}
                  onChange={(e) => onUpdateMismatchNote(sideMeta.id, e.target.value)}
                  placeholder="Note shade diff (e.g., bumper vs fender)"
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-red-300 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500/30"
                />
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

interface ElectricalsSegmentViewProps {
  electricals: InspectionSegmentsState['electricals'];
  onUpdateStatus: (id: string, status: CheckStatus) => void;
  onUpdateNote: (id: string, note: string) => void;
  onToggleDirection: (id: string, axis: keyof OrvmDirections) => void;
  onMarkAllPendingOk: () => void;
}

export function ElectricalsSegmentView({
  electricals,
  onUpdateStatus,
  onUpdateNote,
  onToggleDirection,
  onMarkAllPendingOk,
}: ElectricalsSegmentViewProps) {
  const checkedCount = ELECTRICAL_CHECK_ITEMS.filter(
    (item) => electricals[item.id]?.status && electricals[item.id].status !== 'Pending'
  ).length;
  const issueCount = ELECTRICAL_CHECK_ITEMS.filter((item) =>
    isElectricalFlagged(electricals[item.id])
  ).length;

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <Zap className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
            <span>Outer Electricals, Cabin Controls &amp; Body Openers</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Verify exterior lights, horn, Left &amp; Right ORVM fold/4-way adjustment, reverse sensors, infotainment, starting, steering buttons, master &amp; local power windows, remote/manual central locking, and all lid/boot/bonnet openers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="text-xs font-mono tabular-nums text-slate-600">
            <strong className="text-slate-900">
              {checkedCount}/{ELECTRICAL_CHECK_ITEMS.length}
            </strong>{' '}
            checked ·{' '}
            <span className={issueCount > 0 ? 'text-red-700 font-semibold' : 'text-emerald-700 font-medium'}>
              {issueCount} flagged
            </span>
          </div>
          <button
            type="button"
            onClick={onMarkAllPendingOk}
            className="min-h-[40px] px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Mark Remaining OK</span>
          </button>
        </div>
      </div>

      {ELECTRICAL_CHECK_GROUPS.map((groupName) => {
        const items = ELECTRICAL_CHECK_ITEMS.filter((i) => i.group === groupName);
        return (
          <section
            key={groupName}
            className="bg-white rounded-2xl border border-slate-200 overflow-hidden"
          >
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">{groupName}</h3>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {items.filter((i) => electricals[i.id]?.status !== 'Pending').length}/{items.length}
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {items.map((item) => {
                const rec = electricals[item.id] ?? {
                  id: item.id,
                  status: 'Pending' as CheckStatus,
                  note: '',
                };
                const flagged = isElectricalFlagged(rec);

                return (
                  <div
                    key={item.id}
                    className={`p-4 sm:px-5 transition-colors ${
                      flagged ? 'bg-red-50/40' : ''
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900">
                          {item.label}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">{item.detail}</p>
                      </div>

                      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0 self-start md:self-center">
                        {(['OK', 'Issue', 'N/A'] as CheckStatus[]).map((option) => {
                          const active = rec.status === option;
                          const activeClass =
                            option === 'OK'
                              ? 'bg-emerald-700 text-white shadow-sm'
                              : option === 'Issue'
                                ? 'bg-red-700 text-white shadow-sm'
                                : 'bg-slate-700 text-white shadow-sm';
                          return (
                            <button
                              key={option}
                              type="button"
                              onClick={() =>
                                onUpdateStatus(item.id, active ? 'Pending' : option)
                              }
                              className={`min-h-[38px] px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                                active
                                  ? activeClass
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {option}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 4-Way Directional ORVM Mirror Check (Up / Down / Left / Right) */}
                    {item.supportsDirections && rec.directions && (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className="text-xs font-medium text-slate-600 mr-1">
                          Mirror Movement Axes:
                        </span>
                        {(['up', 'down', 'left', 'right'] as (keyof OrvmDirections)[]).map(
                          (axis) => {
                            const works = rec.directions![axis];
                            return (
                              <button
                                key={axis}
                                type="button"
                                onClick={() => onToggleDirection(item.id, axis)}
                                className={`min-h-[36px] px-3 py-1 rounded-lg border text-xs font-semibold capitalize transition-colors cursor-pointer ${
                                  works
                                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                    : 'bg-red-100 border-red-400 text-red-900'
                                }`}
                              >
                                {axis}: {works ? 'OK' : 'Fault'}
                              </button>
                            );
                          }
                        )}
                      </div>
                    )}

                    {(flagged || rec.note.trim().length > 0) && (
                      <div className="mt-3">
                        <input
                          type="text"
                          value={rec.note}
                          onChange={(e) => onUpdateNote(item.id, e.target.value)}
                          placeholder="Enter specific electrical/control fault note..."
                          className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/25 focus:border-blue-600"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

interface MechanicalSegmentViewProps {
  fluids: InspectionSegmentsState['fluids'];
  mechanical: InspectionSegmentsState['mechanical'];
  onUpdateFluidLevel: (id: string, level: FluidLevelStatus) => void;
  onToggleFluidLeak: (id: string) => void;
  onUpdateFluidNote: (id: string, note: string) => void;
  onUpdateMechanicalStatus: (id: string, status: CheckStatus) => void;
  onSelectMechanicalTag: (id: string, tag: string) => void;
  onUpdateMechanicalNote: (id: string, note: string) => void;
}

export function MechanicalSegmentView({
  fluids,
  mechanical,
  onUpdateFluidLevel,
  onToggleFluidLeak,
  onUpdateFluidNote,
  onUpdateMechanicalStatus,
  onSelectMechanicalTag,
  onUpdateMechanicalNote,
}: MechanicalSegmentViewProps) {
  const fluidIssues = FLUID_CHECK_ITEMS.filter((f) => isFluidFlagged(fluids[f.id])).length;
  const mechIssues = MECHANICAL_CHECK_ITEMS.filter(
    (m) => mechanical[m.id]?.status === 'Issue'
  ).length;

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <Wrench className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
            <span>Mechanical, Fluid Levels, Leaks, Engine, Clutch &amp; Brakes</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Log every fluid level, mark any leaks, and evaluate engine noise, vibrations, misfire/missing, clutch feel, gear shifting, and brakes condition.
          </p>
        </div>

        <div className="text-xs font-mono tabular-nums text-slate-600 shrink-0">
          <span className={fluidIssues > 0 ? 'text-red-700 font-semibold' : 'text-emerald-700 font-medium'}>
            {fluidIssues} fluid/leak alerts
          </span>
          <span aria-hidden="true" className="mx-2 text-slate-300">
            ·
          </span>
          <span className={mechIssues > 0 ? 'text-red-700 font-semibold' : 'text-emerald-700 font-medium'}>
            {mechIssues} mechanical issues
          </span>
        </div>
      </div>

      {/* Fluid Levels & Leak Matrix */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 inline-flex items-center gap-2">
            <Droplets className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
            <span>Fluid Levels &amp; Leak Inspection</span>
          </h3>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {FLUID_CHECK_ITEMS.filter((f) => fluids[f.id]?.level !== 'Pending').length}/
            {FLUID_CHECK_ITEMS.length} logged
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {FLUID_CHECK_ITEMS.map((item) => {
            const rec = fluids[item.id] ?? {
              id: item.id,
              level: 'Pending' as FluidLevelStatus,
              leakNoted: false,
              note: '',
            };
            const flagged = isFluidFlagged(rec);

            return (
              <div
                key={item.id}
                className={`p-4 sm:px-5 transition-colors ${flagged ? 'bg-red-50/40' : ''}`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900">
                      {item.label}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{item.guidance}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                      {(['Normal', 'Low', 'Abnormal', 'N/A'] as FluidLevelStatus[]).map(
                        (lvl) => {
                          const active = rec.level === lvl;
                          const activeClass =
                            lvl === 'Normal'
                              ? 'bg-emerald-700 text-white shadow-sm'
                              : lvl === 'N/A'
                                ? 'bg-slate-700 text-white shadow-sm'
                                : 'bg-amber-600 text-white shadow-sm';
                          return (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() =>
                                onUpdateFluidLevel(item.id, active ? 'Pending' : lvl)
                              }
                              className={`min-h-[38px] px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                                active
                                  ? activeClass
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {lvl}
                            </button>
                          );
                        }
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleFluidLeak(item.id)}
                      className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        rec.leakNoted
                          ? 'bg-red-700 hover:bg-red-800 text-white border-red-700'
                          : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
                      }`}
                    >
                      {rec.leakNoted ? 'Leak Noted' : 'No Leak'}
                    </button>
                  </div>
                </div>

                {(flagged || rec.note.trim().length > 0) && (
                  <div className="mt-3">
                    <input
                      type="text"
                      value={rec.note}
                      onChange={(e) => onUpdateFluidNote(item.id, e.target.value)}
                      placeholder="Note low/abnormal level or leak location..."
                      className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/25 focus:border-blue-600"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Mechanical, Noise, Vibrations, Missing, Clutch, Gear Shifting & Brakes */}
      {MECHANICAL_CHECK_GROUPS.map((groupName) => {
        const items = MECHANICAL_CHECK_ITEMS.filter((i) => i.group === groupName);
        return (
          <section
            key={groupName}
            className="bg-white rounded-2xl border border-slate-200 overflow-hidden"
          >
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">{groupName}</h3>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {items.filter((i) => mechanical[i.id]?.status !== 'Pending').length}/{items.length}
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {items.map((item) => {
                const rec = mechanical[item.id] ?? {
                  id: item.id,
                  status: 'Pending' as CheckStatus,
                  conditionTag: '',
                  note: '',
                };
                const flagged = rec.status === 'Issue';

                return (
                  <div
                    key={item.id}
                    className={`p-4 sm:px-5 space-y-3 transition-colors ${
                      flagged ? 'bg-red-50/40' : ''
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900">
                          {item.label}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">{item.detail}</p>
                      </div>

                      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0 self-start md:self-center">
                        {(['OK', 'Issue', 'N/A'] as CheckStatus[]).map((option) => {
                          const active = rec.status === option;
                          const label = option === 'OK' ? 'Normal' : option;
                          const activeClass =
                            option === 'OK'
                              ? 'bg-emerald-700 text-white shadow-sm'
                              : option === 'Issue'
                                ? 'bg-red-700 text-white shadow-sm'
                                : 'bg-slate-700 text-white shadow-sm';
                          return (
                            <button
                              key={option}
                              type="button"
                              onClick={() =>
                                onUpdateMechanicalStatus(
                                  item.id,
                                  active ? 'Pending' : option
                                )
                              }
                              className={`min-h-[38px] px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                                active
                                  ? activeClass
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Quick Condition Selector Buttons */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.quickTags.map((tag) => {
                        const selected = rec.conditionTag === tag;
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => onSelectMechanicalTag(item.id, tag)}
                            className={`min-h-[34px] px-3 py-1 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                              selected
                                ? 'bg-blue-700 border-blue-700 text-white'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {tag}
                          </button>
                        );
                      })}
                    </div>

                    <input
                      type="text"
                      value={rec.note}
                      onChange={(e) => onUpdateMechanicalNote(item.id, e.target.value)}
                      placeholder="Add detailed technician observation..."
                      className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/25 focus:border-blue-600"
                    />
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
