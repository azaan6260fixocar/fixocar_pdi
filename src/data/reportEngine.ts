import {
  ImperfectionPin,
  InspectionSegmentsState,
  Step1IntakeState,
  Step2PanelsState,
  Step3MetersState,
  Step4RoadTrialState,
} from '../types/pdi';
import {
  ELECTRICAL_CHECK_ITEMS,
  EXTERIOR_SIDES,
  getElectricalLabel,
  getFluidItemsForPowertrain,
  getFluidLabel,
  getMechanicalItemsForPowertrain,
  isElectricalFlagged,
  isFluidFlagged,
} from './segmentsConfig';
import {
  getPanelLabel,
  getPanelStatus,
  TWENTY_TWO_PANELS,
} from './panelsConfig';
import {
  analyzePaintPanel,
  analyzeTyreReading,
  METAL_BODY_PANELS,
  TYRE_POSITIONS,
} from './metersConfig';
import {
  formatRoadTimestamp,
  ROAD_TRIAL_PROMPTS,
} from './roadTrialConfig';
import { assessBaselineVoltage, TOOL_CHECKLIST_ITEMS } from './pdiConfig';
import {
  APP_BUILD_METADATA,
  TechnicianProfile,
} from '../config/appConfig';

export type PdiVerdictLabel =
  | 'Recommended for Delivery'
  | 'Minor Rectification Needed'
  | 'Hold Delivery — Major Issues'
  | 'Hold Delivery — Poor Car / High Risk';

export interface ScoreDeduction {
  id: string;
  category:
    | 'Panels'
    | 'Electricals'
    | 'Mechanical & Fluids'
    | 'Paint'
    | 'Tyres'
    | 'Battery & OBD'
    | 'Road Trial';
  points: number;
  isMajorTrigger: boolean;
  summary: string;
}

export interface ReportEvaluation {
  score: number;
  verdict: PdiVerdictLabel;
  verdictTone: 'emerald' | 'amber' | 'red';
  verdictSummary: string;
  majorTriggerCount: number;
  deductions: ScoreDeduction[];
  counts: {
    panelsClean: number;
    panelsFlagged: number;
    panelsPending: number;
    totalPanelPhotos: number;
    totalPanelVideos: number;
    totalDefectPins: number;
    colourMismatches: number;
    electricalIssues: number;
    fluidIssues: number;
    mechanicalIssues: number;
    paintLogged: number;
    paintAlerts: number;
    paintThickOrThin: number;
    tyresLogged: number;
    tyresFlagged: number;
    activeDtcs: number;
    totalDtcs: number;
    promptsCompleted: number;
    acousticEvents: number;
  };
}

export function evaluateFinalPdiReport(
  intake: Step1IntakeState,
  panels: Step2PanelsState,
  meters: Step3MetersState,
  roadTrial: Step4RoadTrialState,
  segments?: InspectionSegmentsState
): ReportEvaluation {
  const deductions: ScoreDeduction[] = [];

  const pdiType = intake.vehicle.pdiType || 'new_car';
  const mult = pdiType === 'new_car' ? 1.8 : 1.0;
  const pushDed = (
    id: string,
    category: ScoreDeduction['category'],
    basePts: number,
    isMajor: boolean,
    summary: string
  ) => {
    deductions.push({
      id,
      category,
      points: Math.max(1, Math.round(basePts * mult)),
      isMajorTrigger: isMajor,
      summary,
    });
  };

  // 1. Step 2 Panel Imperfection Pins
  let panelsClean = 0;
  let panelsFlagged = 0;
  let panelsPending = 0;
  let totalPanelPhotos = 0;
  let totalPanelVideos = 0;
  let totalDefectPins = 0;

  for (const panel of TWENTY_TWO_PANELS) {
    const rec = panels[panel.id];
    const st = getPanelStatus(rec);
    if (st === 'Clean') panelsClean += 1;
    else if (st === 'Flagged') panelsFlagged += 1;
    else panelsPending += 1;

    totalPanelPhotos += rec?.photos.length ?? 0;
    totalPanelVideos += rec?.videos.length ?? 0;

    const panelLabel = getPanelLabel(panel, intake.vehicle.powertrain);
    for (const pin of rec?.imperfections ?? []) {
      totalDefectPins += 1;
      const pts =
        pin.severity === 'Major' ? 14 : pin.severity === 'Moderate' ? 7 : 3;
      pushDed(
        `ded-pin-${pin.id}`,
        'Panels',
        pts,
        pin.severity === 'Major',
        `${panelLabel}: ${pin.defectType} (${pin.severity})`
      );
    }
  }

  // 1B. 4-Side Colour Mismatch, Outer Electricals, Fluids & Mechanical
  let colourMismatches = 0;
  let electricalIssues = 0;
  let fluidIssues = 0;
  let mechanicalIssues = 0;

  if (segments) {
    for (const side of EXTERIOR_SIDES) {
      const rec = segments.sides[side.id];
      if (rec?.hasColourMismatch) {
        colourMismatches += 1;
        pushDed(
          `ded-mismatch-${side.id}`,
          'Panels',
          8,
          false,
          `Colour mismatch on ${side.label}${rec.mismatchNote ? `: ${rec.mismatchNote}` : ''}`
        );
      }
    }

    const activeFluids = getFluidItemsForPowertrain(intake.vehicle.powertrain);
    const activeMechanical = getMechanicalItemsForPowertrain(
      intake.vehicle.powertrain
    );

    for (const item of ELECTRICAL_CHECK_ITEMS) {
      const rec = segments.electricals[item.id];
      if (isElectricalFlagged(rec)) {
        electricalIssues += 1;
        pushDed(
          `ded-elec-${item.id}`,
          'Electricals',
          4,
          false,
          `${getElectricalLabel(item, intake.vehicle.powertrain)}${rec?.note ? ` — ${rec.note}` : ''}`
        );
      }
    }

    for (const fluid of activeFluids) {
      const rec = segments.fluids[fluid.id];
      const fluidLabel = getFluidLabel(fluid, intake.vehicle.powertrain);
      if (isFluidFlagged(rec) && rec) {
        fluidIssues += 1;
        if (rec.leakNoted) {
          pushDed(
            `ded-fluid-leak-${fluid.id}`,
            'Mechanical & Fluids',
            10,
            true,
            `${fluidLabel}: Leak noted${rec.note ? ` — ${rec.note}` : ''}`
          );
        }
        if (rec.level === 'Low' || rec.level === 'Abnormal') {
          pushDed(
            `ded-fluid-lvl-${fluid.id}`,
            'Mechanical & Fluids',
            rec.level === 'Abnormal' ? 6 : 3,
            false,
            `${fluidLabel}: ${rec.level}${rec.note ? ` — ${rec.note}` : ''}`
          );
        }
      }
    }

    for (const mech of activeMechanical) {
      const rec = segments.mechanical[mech.id];
      if (rec?.status === 'Issue') {
        mechanicalIssues += 1;
        const isMajor = Boolean(mech.isMajorOnIssue);
        pushDed(
          `ded-mech-${mech.id}`,
          'Mechanical & Fluids',
          isMajor ? 10 : 6,
          isMajor,
          `${mech.label}${rec.conditionTag ? ` [${rec.conditionTag}]` : ''}${rec.note ? ` — ${rec.note}` : ''}`
        );
      }
    }
  }

  // 2. Step 3 Paint Thickness Anomalies
  let paintLogged = 0;
  let paintAlerts = 0;
  let paintThickOrThin = 0;

  for (const metalPanel of METAL_BODY_PANELS) {
    const analysis = analyzePaintPanel(meters.paint[metalPanel.id]);
    if (analysis.mean !== null) paintLogged += 1;

    if (analysis.status === 'Repaint / Filler Alert') {
      paintAlerts += 1;
      pushDed(
        `ded-paint-${metalPanel.id}`,
        'Paint',
        15,
        true,
        `${metalPanel.label}: Repaint / Filler Alert (mean ${analysis.mean} µm)`
      );
    } else if (
      analysis.status === 'Thick / Polish' ||
      analysis.status === 'Thin Clearcoat'
    ) {
      paintThickOrThin += 1;
      pushDed(
        `ded-paint-${metalPanel.id}`,
        'Paint',
        4,
        false,
        `${metalPanel.label}: ${analysis.status} (mean ${analysis.mean} µm)`
      );
    }
  }

  // 3. Step 3 Tyre Tread & Sidewall Flags
  let tyresLogged = 0;
  let tyresFlagged = 0;

  for (const pos of TYRE_POSITIONS) {
    const reading = meters.tyres[pos.id];
    const analysis = analyzeTyreReading(reading);
    if (analysis.isComplete) tyresLogged += 1;
    if (analysis.isFlagged) tyresFlagged += 1;

    if (analysis.sidewallFlag && reading) {
      pushDed(
        `ded-tyre-sw-${pos.id}`,
        'Tyres',
        16,
        true,
        `${pos.label}: Sidewall ${reading.sidewall} detected`
      );
    }
    if (analysis.lowTreadFlag) {
      pushDed(
        `ded-tyre-tr-${pos.id}`,
        'Tyres',
        12,
        true,
        `${pos.label}: Tread depth below 3.0 mm (min ${analysis.minTreadMm?.toFixed(1)} mm)`
      );
    }
  }

  // 4. Step 3 Battery, Multimeter & OBD2 Anomalies
  const effectiveRestingV =
    meters.batteryObd.restingVoltageV.trim() || intake.baselineVoltageV.trim();
  const restingEval = assessBaselineVoltage(effectiveRestingV);
  if (restingEval.status === 'critical_low') {
    pushDed(
      'ded-batt-resting',
      'Battery & OBD',
      12,
      true,
      `12V Battery critically discharged (${effectiveRestingV} V resting)`
    );
  } else if (restingEval.status === 'low') {
    pushDed(
      'ded-batt-resting-low',
      'Battery & OBD',
      4,
      false,
      `12V Battery below ideal resting range (${effectiveRestingV} V)`
    );
  }

  const sohRaw = meters.batteryObd.loadSohPercent.trim();
  if (sohRaw !== '' && !Number.isNaN(Number(sohRaw))) {
    const soh = Number(sohRaw);
    if (soh < 70) {
      pushDed(
        'ded-batt-soh',
        'Battery & OBD',
        12,
        true,
        `12V Battery Load/SOH critically low (${soh}%)`
      );
    } else if (soh < 85) {
      pushDed(
        'ded-batt-soh-warn',
        'Battery & OBD',
        4,
        false,
        `12V Battery Load/SOH marginal (${soh}%)`
      );
    }
  }

  const chgRaw = meters.batteryObd.chargingVoltageV.trim();
  if (chgRaw !== '' && !Number.isNaN(Number(chgRaw))) {
    const chg = Number(chgRaw);
    if (chg < 13.7 || chg > 14.7) {
      pushDed(
        'ded-batt-chg',
        'Battery & OBD',
        10,
        chg < 13.2 || chg > 15.0,
        `Charging voltage outside 13.7–14.7V nominal band (${chg.toFixed(2)} V)`
      );
    }
  }

  let activeDtcs = 0;
  const totalDtcs = meters.batteryObd.zeroDtcsFound
    ? 0
    : meters.batteryObd.dtcs.length;

  if (!meters.batteryObd.zeroDtcsFound) {
    for (const dtc of meters.batteryObd.dtcs) {
      if (dtc.status === 'Active') activeDtcs += 1;
      const pts =
        dtc.status === 'Active' ? 14 : dtc.status === 'Pending' ? 7 : 2;
      pushDed(
        `ded-dtc-${dtc.id}`,
        'Battery & OBD',
        pts,
        dtc.status === 'Active',
        `OBD ${dtc.code} (${dtc.module} · ${dtc.status})`
      );
    }
  }

  // 5. Step 4 Road Trial Acoustic Markers
  const promptsCompleted = ROAD_TRIAL_PROMPTS.filter((p) =>
    Boolean(roadTrial.prompts[p.id])
  ).length;

  for (const evt of roadTrial.events) {
    const isMechanicalNoise =
      evt.label === 'Suspension Clunk / Knock' ||
      evt.label === 'Steering Creak / Play' ||
      evt.label === 'Brake Squeal / Grind';
    pushDed(
      `ded-audio-${evt.id}`,
      'Road Trial',
      isMechanicalNoise ? 6 : 3,
      false,
      `${evt.label} at ${formatRoadTimestamp(evt.timestampSeconds)}`
    );
  }

  const totalDeductionPoints = deductions.reduce((acc, d) => acc + d.points, 0);
  const score = Math.max(0, Math.min(100, 100 - totalDeductionPoints));
  const majorTriggerCount = deductions.filter((d) => d.isMajorTrigger).length;

  let verdict: PdiVerdictLabel;
  let verdictTone: 'emerald' | 'amber' | 'red';
  let verdictSummary: string;

  if (pdiType === 'new_car') {
    if (score < 70 || majorTriggerCount > 0) {
      verdict = 'Hold Delivery — Major Issues';
      verdictTone = 'red';
      verdictSummary =
        majorTriggerCount > 0
          ? `${majorTriggerCount} major inspection finding(s) require dealer rectification before delivery on this new vehicle.`
          : 'New car score falls below 70; major defects identified.';
    } else if (score < 90 || deductions.length > 0) {
      verdict = 'Minor Rectification Needed';
      verdictTone = 'amber';
      verdictSummary =
        'New car score is below 90 (strict zero-tolerance threshold for delivery recommendation). Minor cosmetic or paint touch-ups needed.';
    } else {
      verdict = 'Recommended for Delivery';
      verdictTone = 'emerald';
      verdictSummary =
        'New vehicle meets strict >90 delivery score threshold across all factory inspections and paint checks.';
    }
  } else {
    // used_car
    // Above 70% means good to go, less than 50% score should show poor car
    if (score < 50 || majorTriggerCount > 0) {
      verdict = 'Hold Delivery — Poor Car / High Risk';
      verdictTone = 'red';
      verdictSummary =
        score < 50
          ? `Used car score is ${score}/100 (<50 indicates a Poor Car / High Risk vehicle requiring major overhaul or rejection).`
          : 'Major structural or mechanical defects identified on used car inspection.';
    } else if (score < 70) {
      verdict = 'Minor Rectification Needed';
      verdictTone = 'amber';
      verdictSummary =
        `Used car score is ${score}/100 (between 50 and 70; acceptable condition with minor service rectification required).`;
    } else {
      verdict = 'Recommended for Delivery';
      verdictTone = 'emerald';
      verdictSummary =
        `Used car score is ${score}/100 (>70 indicates Good to Go condition with normal wear and tear).`;
    }
  }

  return {
    score,
    verdict,
    verdictTone,
    verdictSummary,
    majorTriggerCount,
    deductions,
    counts: {
      panelsClean,
      panelsFlagged,
      panelsPending,
      totalPanelPhotos,
      totalPanelVideos,
      totalDefectPins,
      colourMismatches,
      electricalIssues,
      fluidIssues,
      mechanicalIssues,
      paintLogged,
      paintAlerts,
      paintThickOrThin,
      tyresLogged,
      tyresFlagged,
      activeDtcs,
      totalDtcs,
      promptsCompleted,
      acousticEvents: roadTrial.events.length,
    },
  };
}

export function buildWhatsAppSummaryText(
  intake: Step1IntakeState,
  panels: Step2PanelsState,
  meters: Step3MetersState,
  roadTrial: Step4RoadTrialState,
  evaluation: ReportEvaluation,
  technician?: TechnicianProfile,
  segments?: InspectionSegmentsState
): string {
  const { vehicle } = intake;
  const lines: string[] = [
    `*BAYCHECK PDI — FINAL INSPECTION REPORT*`,
    ...(vehicle.pdiId ? [`PDI ID: *${vehicle.pdiId}* | Customer ID: *${vehicle.customerId || '—'}*`] : []),
    `Verdict: *${evaluation.verdict}*`,
    `PDI Health Score: *${evaluation.score}/100*`,
    ``,
    `*1. VEHICLE & CUSTOMER*`,
    `Vehicle: ${vehicle.make} ${vehicle.model} ${vehicle.variant} (${vehicle.color})`,
    `Powertrain: ${vehicle.powertrain} | Odometer: ${vehicle.odometerKm} km`,
    `VIN / Chassis: ${vehicle.vinNumber}`,
    `Customer: ${vehicle.customerName} | ${vehicle.whatsappNumber}${vehicle.customerEmail ? ` | ${vehicle.customerEmail}` : ''}`,
    `Location: ${vehicle.inspectionLocation}`,
    ``,
    `*2. EXTERIOR 4-SIDE, PAINT & 22-PANEL CAPTURE*`,
    `4-Side Colour Mismatch Flags: ${evaluation.counts.colourMismatches}`,
    `Status: ${evaluation.counts.panelsClean} Clean · ${evaluation.counts.panelsFlagged} Flagged · ${evaluation.counts.panelsPending} Pending`,
    `Media: ${evaluation.counts.totalPanelPhotos} photos · ${evaluation.counts.totalPanelVideos} clips · ${evaluation.counts.totalDefectPins} tagged defects`,
  ];

  if (segments) {
    for (const side of EXTERIOR_SIDES) {
      const s = segments.sides[side.id];
      if (s?.hasColourMismatch) {
        lines.push(
          `• Colour Mismatch (${side.label})${s.mismatchNote ? `: ${s.mismatchNote}` : ''}`
        );
      }
    }
  }

  // Append flagged panel defects
  for (const panel of TWENTY_TWO_PANELS) {
    const rec = panels[panel.id];
    if (!rec || rec.imperfections.length === 0) continue;
    const label = getPanelLabel(panel, vehicle.powertrain);
    for (const pin of rec.imperfections) {
      const notePart = pin.note ? ` — ${pin.note}` : '';
      lines.push(
        `• ${label} [Pin #${pin.pinNumber}]: ${pin.defectType} (${pin.severity})${notePart}`
      );
    }
  }

  if (segments) {
    const activeFluids = getFluidItemsForPowertrain(vehicle.powertrain);
    const activeMechanical = getMechanicalItemsForPowertrain(vehicle.powertrain);

    lines.push(``);
    lines.push(`*2B. OUTER ELECTRICALS & CONTROLS*`);
    lines.push(`Issues Flagged: ${evaluation.counts.electricalIssues}`);
    for (const item of ELECTRICAL_CHECK_ITEMS) {
      const rec = segments.electricals[item.id];
      if (isElectricalFlagged(rec)) {
        lines.push(
          `• ${getElectricalLabel(item, vehicle.powertrain)}${rec?.note ? ` — ${rec.note}` : ''}`
        );
      }
    }

    lines.push(``);
    lines.push(
      vehicle.powertrain === 'EV'
        ? `*2C. EV DRIVETRAIN, THERMAL FLUIDS & COMMON CHASSIS*`
        : `*2C. MECHANICAL, FLUIDS, LEAKS & CHASSIS*`
    );
    lines.push(
      `Fluid / Leak Alerts: ${evaluation.counts.fluidIssues} | Mechanical Issues: ${evaluation.counts.mechanicalIssues}`
    );
    for (const fluid of activeFluids) {
      const rec = segments.fluids[fluid.id];
      if (isFluidFlagged(rec) && rec) {
        lines.push(
          `• ${getFluidLabel(fluid, vehicle.powertrain)}: ${rec.level}${rec.leakNoted ? ' [LEAK]' : ''}${rec.note ? ` — ${rec.note}` : ''}`
        );
      }
    }
    for (const mech of activeMechanical) {
      const rec = segments.mechanical[mech.id];
      if (rec?.status === 'Issue') {
        lines.push(
          `• ${mech.label}${rec.conditionTag ? ` [${rec.conditionTag}]` : ''}${rec.note ? ` — ${rec.note}` : ''}`
        );
      }
    }
  }

  lines.push(``);
  lines.push(`*3. PAINT THICKNESS & TYRES*`);
  lines.push(
    `Paint Gauge: ${evaluation.counts.paintLogged}/11 panels logged · ${evaluation.counts.paintAlerts} Repaint/Filler Alert(s) · ${evaluation.counts.paintThickOrThin} Thick/Polish`
  );
  for (const metal of METAL_BODY_PANELS) {
    const a = analyzePaintPanel(meters.paint[metal.id]);
    if (a.status !== 'Pending' && a.status !== 'Factory') {
      lines.push(`• ${metal.label}: ${a.mean} µm (${a.status})`);
    }
  }

  lines.push(
    `Tyre Matrix: ${evaluation.counts.tyresLogged}/5 logged · ${evaluation.counts.tyresFlagged} Flagged`
  );
  for (const pos of TYRE_POSITIONS) {
    const r = meters.tyres[pos.id];
    const a = analyzeTyreReading(r);
    if (a.isFlagged && r) {
      const reasons: string[] = [];
      if (a.lowTreadFlag) reasons.push(`Tread ${a.minTreadMm?.toFixed(1)} mm (<3.0 mm)`);
      if (a.sidewallFlag) reasons.push(`Sidewall ${r.sidewall}`);
      lines.push(`• ${pos.label}: ${reasons.join(' & ')} (${r.pressurePsi || '—'} PSI)`);
    }
  }

  lines.push(``);
  lines.push(`*4. BATTERY, MULTIMETER & OBD2*`);
  const restV = meters.batteryObd.restingVoltageV || intake.baselineVoltageV || '—';
  const soh = meters.batteryObd.loadSohPercent || '—';
  const chgV = meters.batteryObd.chargingVoltageV || '—';
  lines.push(`12V Resting: ${restV} V | SOH: ${soh}% | Charging: ${chgV} V`);
  if (meters.batteryObd.zeroDtcsFound) {
    lines.push(`OBD2 Scan: 0 DTCs Found (Verified Clean)`);
  } else if (meters.batteryObd.dtcs.length === 0) {
    lines.push(`OBD2 Scan: No DTCs entered`);
  } else {
    lines.push(`OBD2 DTCs (${meters.batteryObd.dtcs.length}):`);
    for (const dtc of meters.batteryObd.dtcs) {
      lines.push(
        `• ${dtc.code} [${dtc.module} · ${dtc.status}]${dtc.note ? ` — ${dtc.note}` : ''}`
      );
    }
  }

  lines.push(``);
  lines.push(`*5. ROAD TRIAL ACOUSTIC LOG*`);
  lines.push(
    `Maneuvers: ${evaluation.counts.promptsCompleted}/4 completed | Audio: ${
      roadTrial.durationSeconds > 0
        ? formatRoadTimestamp(roadTrial.durationSeconds)
        : 'Not recorded'
    } | Events: ${roadTrial.events.length}`
  );
  const sortedAudio = [...roadTrial.events].sort(
    (a, b) => a.timestampSeconds - b.timestampSeconds
  );
  for (const evt of sortedAudio) {
    lines.push(
      `• [${formatRoadTimestamp(evt.timestampSeconds)}] ${evt.label}${evt.note ? ` — ${evt.note}` : ''}`
    );
  }

  lines.push(``);
  lines.push(
    `— Generated by ${APP_BUILD_METADATA.appName} v${APP_BUILD_METADATA.fullVersion} [${APP_BUILD_METADATA.envBadgeLabel}]${
      technician?.name
        ? ` · Inspector: ${technician.name}${technician.inspectorId ? ` (${technician.inspectorId})` : ''}`
        : ''
    }`
  );

  return lines.join('\n');
}

export function buildUnifiedMlExportPayload(
  intake: Step1IntakeState,
  panels: Step2PanelsState,
  meters: Step3MetersState,
  roadTrial: Step4RoadTrialState,
  evaluation: ReportEvaluation,
  technician?: TechnicianProfile,
  segments?: InspectionSegmentsState
) {
  const defectAnnotations: Array<{
    panel_id: string;
    panel_order: number;
    panel_label: string;
    photo_local_path: string | null;
    pin_number: number;
    nx: number;
    ny: number;
    defect_type: ImperfectionPin['defectType'];
    severity: ImperfectionPin['severity'];
    note: string;
    created_at: string;
  }> = [];

  for (const panel of TWENTY_TWO_PANELS) {
    const rec = panels[panel.id];
    if (!rec || rec.imperfections.length === 0) continue;
    const panelLabel = getPanelLabel(panel, intake.vehicle.powertrain);
    for (const pin of rec.imperfections) {
      const photo = rec.photos.find((p) => p.id === pin.photoId);
      defectAnnotations.push({
        panel_id: panel.id,
        panel_order: panel.order,
        panel_label: panelLabel,
        photo_local_path: photo?.localPath ?? null,
        pin_number: pin.pinNumber,
        nx: pin.nx,
        ny: pin.ny,
        defect_type: pin.defectType,
        severity: pin.severity,
        note: pin.note,
        created_at: pin.createdAt,
      });
    }
  }

  const paintReadings = METAL_BODY_PANELS.map((panel) => {
    const r = meters.paint[panel.id];
    const analysis = analyzePaintPanel(r);
    return {
      panel_id: panel.id,
      panel_label: panel.label,
      top_um: r?.top ? Number(r.top) : null,
      mid_um: r?.mid ? Number(r.mid) : null,
      low_um: r?.low ? Number(r.low) : null,
      mean_um: analysis.mean,
      status: analysis.status,
    };
  });

  const tyreReadings = TYRE_POSITIONS.map((pos) => {
    const r = meters.tyres[pos.id];
    const analysis = analyzeTyreReading(r);
    return {
      position: pos.id,
      not_equipped: Boolean(r?.notEquipped),
      inner_mm: r?.innerMm ? Number(r.innerMm) : null,
      center_mm: r?.centerMm ? Number(r.centerMm) : null,
      outer_mm: r?.outerMm ? Number(r.outerMm) : null,
      min_tread_mm: analysis.minTreadMm,
      dot_code: r?.dotCode || null,
      pressure_psi: r?.pressurePsi ? Number(r.pressurePsi) : null,
      sidewall: r?.sidewall ?? 'OK',
      flagged: analysis.isFlagged,
    };
  });

  return {
    schema_version: 'baycheck_pdi_ml_export_v2',
    generated_at: new Date().toISOString(),
    coordinate_space: 'normalized_0_to_1',
    app_metadata: {
      app_name: APP_BUILD_METADATA.appName,
      package_name: APP_BUILD_METADATA.packageName,
      version_name: APP_BUILD_METADATA.versionName,
      version_code: APP_BUILD_METADATA.versionCode,
      full_version: APP_BUILD_METADATA.fullVersion,
      environment: APP_BUILD_METADATA.envName,
      technician_name: technician?.name || null,
      technician_id: technician?.inspectorId || null,
    },
    verdict: {
      health_score: evaluation.score,
      status: evaluation.verdict,
      major_triggers: evaluation.majorTriggerCount,
      deductions: evaluation.deductions.map((d) => ({
        category: d.category,
        points: d.points,
        major: d.isMajorTrigger,
        summary: d.summary,
      })),
    },
    vehicle: {
      pdi_id: intake.vehicle.pdiId || null,
      customer_id: intake.vehicle.customerId || null,
      customer_name: intake.vehicle.customerName,
      customer_email: intake.vehicle.customerEmail || null,
      whatsapp_number: intake.vehicle.whatsappNumber,
      inspection_location: intake.vehicle.inspectionLocation,
      make: intake.vehicle.make,
      model: intake.vehicle.model,
      variant: intake.vehicle.variant,
      color: intake.vehicle.color,
      odometer_km: Number(intake.vehicle.odometerKm) || 0,
      vin_chassis: intake.vehicle.vinNumber,
      powertrain: intake.vehicle.powertrain,
      vin_odometer_photo_path: intake.vinPhoto?.localPath ?? null,
      tools_verified: TOOL_CHECKLIST_ITEMS.map((t) => ({
        id: t.id,
        name: t.name,
        ready: Boolean(intake.tools[t.id]),
      })),
    },
    exterior_four_sides: segments
      ? EXTERIOR_SIDES.map((s) => ({
          side: s.id,
          photo_local_path: segments.sides[s.id]?.photo?.localPath ?? null,
          colour_mismatch: Boolean(segments.sides[s.id]?.hasColourMismatch),
          mismatch_note: segments.sides[s.id]?.mismatchNote ?? '',
        }))
      : [],
    panel_defects: defectAnnotations,
    outer_electricals: segments
      ? ELECTRICAL_CHECK_ITEMS.map((item) => ({
          id: item.id,
          group: item.group,
          label: getElectricalLabel(item, intake.vehicle.powertrain),
          status: segments.electricals[item.id]?.status ?? 'Pending',
          directions: segments.electricals[item.id]?.directions ?? null,
          note: segments.electricals[item.id]?.note ?? '',
        }))
      : [],
    mechanical_and_fluids: segments
      ? {
          powertrain_checklist_mode: intake.vehicle.powertrain,
          fluids: getFluidItemsForPowertrain(intake.vehicle.powertrain).map((f) => ({
            id: f.id,
            label: getFluidLabel(f, intake.vehicle.powertrain),
            level: segments.fluids[f.id]?.level ?? 'Pending',
            leak_noted: Boolean(segments.fluids[f.id]?.leakNoted),
            note: segments.fluids[f.id]?.note ?? '',
          })),
          checks: getMechanicalItemsForPowertrain(intake.vehicle.powertrain).map((m) => ({
            id: m.id,
            group: m.group,
            label: m.label,
            status: segments.mechanical[m.id]?.status ?? 'Pending',
            condition_tag: segments.mechanical[m.id]?.conditionTag ?? '',
            note: segments.mechanical[m.id]?.note ?? '',
          })),
        }
      : null,
    paint_thickness_um: paintReadings,
    tyre_condition_matrix: tyreReadings,
    battery_and_obd: {
      resting_voltage_v: Number(
        meters.batteryObd.restingVoltageV || intake.baselineVoltageV
      ) || null,
      load_soh_percent: meters.batteryObd.loadSohPercent
        ? Number(meters.batteryObd.loadSohPercent)
        : null,
      charging_voltage_v: meters.batteryObd.chargingVoltageV
        ? Number(meters.batteryObd.chargingVoltageV)
        : null,
      zero_dtcs_found: meters.batteryObd.zeroDtcsFound,
      dtcs: meters.batteryObd.dtcs.map((d) => ({
        code: d.code,
        module: d.module,
        status: d.status,
        note: d.note,
      })),
    },
    road_trial_audio: {
      audio_file_path: roadTrial.audioFilePath,
      duration_seconds: roadTrial.durationSeconds,
      driving_prompts_completed: ROAD_TRIAL_PROMPTS.filter(
        (p) => roadTrial.prompts[p.id]
      ).map((p) => p.title),
      acoustic_events: [...roadTrial.events]
        .sort((a, b) => a.timestampSeconds - b.timestampSeconds)
        .map((evt) => ({
          id: evt.id,
          timestamp_seconds: evt.timestampSeconds,
          label: evt.label,
          note: evt.note,
        })),
    },
  };
}
