import { useRef, useState } from 'react';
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
  PowertrainType,
} from '../types/pdi';
import {
  ELECTRICAL_CHECK_GROUPS,
  ELECTRICAL_CHECK_ITEMS,
  EXTERIOR_SIDES,
  getElectricalDetail,
  getElectricalLabel,
  getFluidGuidance,
  getFluidItemsForPowertrain,
  getFluidLabel,
  getMechanicalGroupsForPowertrain,
  getMechanicalItemsForPowertrain,
  isElectricalFlagged,
  isFluidFlagged,
} from '../data/segmentsConfig';
import {
  CameraCaptureModal,
  CapturedCameraFrame,
} from './CameraCaptureModal';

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
  const [cameraSide, setCameraSide] = useState<ExteriorSideId | null>(null);

  const capturedCount = EXTERIOR_SIDES.filter((s) => Boolean(sides[s.id]?.photo)).length;
  const mismatchCount = EXTERIOR_SIDES.filter((s) => sides[s.id]?.hasColourMismatch).length;

  const activeSideMeta = EXTERIOR_SIDES.find((s) => s.id === cameraSide) ?? null;

  const handleCameraFrame = (frame: CapturedCameraFrame) => {
    if (!cameraSide) return;
    onCaptureSidePhoto(cameraSide, {
      localPath: frame.localPath,
      fileName: frame.fileName,
      previewUrl: frame.dataUrl,
      capturedAt: frame.capturedAt,
      source: frame.source,
    });
    setCameraSide(null);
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
            Capture full Left, Right, Front, and Rear exterior shots using the camera and mark any paint shade or repaint colour mismatch directly on each side.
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

              {/* Photo Slot — clicking slot opens camera directly */}
              <button
                type="button"
                onClick={() => setCameraSide(sideMeta.id)}
                className="relative aspect-[4/3] w-full rounded-lg overflow-hidden bg-slate-900 border border-slate-200 flex items-center justify-center cursor-pointer text-left group"
              >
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
                    <Camera className="w-6 h-6 text-slate-400 group-hover:text-white mx-auto transition-colors" aria-hidden="true" />
                    <p className="text-[11px] text-slate-300 mt-1.5 leading-snug">
                      {sideMeta.guidance}
                    </p>
                  </div>
                )}
              </button>

              {/* Capture & Upload Actions */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCameraSide(sideMeta.id)}
                  className="flex-1 min-h-[40px] px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{hasPhoto ? 'Retake Camera' : 'Open Camera'}</span>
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

              {/* Colour Mismatch Toggle & Note */}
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

      <CameraCaptureModal
        open={cameraSide !== null}
        title={activeSideMeta ? `Capture ${activeSideMeta.label}` : 'Capture Photo'}
        subtitle={activeSideMeta?.guidance}
        filePrefix={`SIDE_${cameraSide ?? 'EXT'}`}
        onCapture={handleCameraFrame}
        onClose={() => setCameraSide(null)}
      />
    </section>
  );
}

interface ElectricalsSegmentViewProps {
  powertrain: PowertrainType;
  electricals: InspectionSegmentsState['electricals'];
  onUpdateStatus: (id: string, status: CheckStatus) => void;
  onUpdateNote: (id: string, note: string) => void;
  onToggleDirection: (id: string, axis: keyof OrvmDirections) => void;
  onMarkAllPendingOk: () => void;
}

export function ElectricalsSegmentView({
  powertrain,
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
            Common across EV, ICE, and AMT: lights, horn, Left &amp; Right ORVM fold/4-way adjust, reverse sensors, infotainment, starting, steering buttons, master &amp; local power windows, remote/manual central locking, and openers.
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
                          {getElectricalLabel(item, powertrain)}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {getElectricalDetail(item, powertrain)}
                        </p>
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
  powertrain: PowertrainType;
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
  powertrain,
  fluids,
  mechanical,
  onUpdateFluidLevel,
  onToggleFluidLeak,
  onUpdateFluidNote,
  onUpdateMechanicalStatus,
  onSelectMechanicalTag,
  onUpdateMechanicalNote,
}: MechanicalSegmentViewProps) {
  const isEv = powertrain === 'EV';
  const activeFluids = getFluidItemsForPowertrain(powertrain);
  const activeMechanical = getMechanicalItemsForPowertrain(powertrain);
  const activeGroups = getMechanicalGroupsForPowertrain(powertrain);

  const fluidIssues = activeFluids.filter((f) => isFluidFlagged(fluids[f.id])).length;
  const mechIssues = activeMechanical.filter(
    (m) => mechanical[m.id]?.status === 'Issue'
  ).length;

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            {isEv ? (
              <Zap className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            ) : (
              <Wrench className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
            )}
            <span>
              {isEv
                ? 'EV High-Voltage Drivetrain, Fluids & Common Chassis (Suspension, Steering, Brakes)'
                : `${powertrain} Mechanical, Engine, Fluid Levels, Leaks, Clutch, Gearbox & Chassis`}
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            {isEv
              ? 'Combustion engine, clutch, and engine oil items are automatically excluded for EVs. Verify HV battery pack, charging port, orange HV looms, thermal coolant, plus common suspension, steering, and brakes.'
              : 'Log all engine/transmission fluid levels, flag visible leaks, and inspect engine noise, misfire, clutch feel, gear shifting, suspension, steering, and brakes.'}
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

      {/* Fluid Levels & Leak Matrix (Powertrain-Adaptive) */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 inline-flex items-center gap-2">
            <Droplets className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
            <span>
              {isEv
                ? 'EV Thermal Fluids, SoC & Leak Inspection'
                : 'Fluid Levels & Leak Inspection'}
            </span>
          </h3>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {activeFluids.filter((f) => fluids[f.id]?.level !== 'Pending').length}/
            {activeFluids.length} logged
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {activeFluids.map((item) => {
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
                      {getFluidLabel(item, powertrain)}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {getFluidGuidance(item, powertrain)}
                    </p>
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

      {/* Powertrain-Specific & Common Chassis Mechanical Groups */}
      {activeGroups.map((groupName) => {
        const items = activeMechanical.filter((i) => i.group === groupName);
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
