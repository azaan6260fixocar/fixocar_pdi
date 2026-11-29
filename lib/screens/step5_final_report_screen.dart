import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../config/app_config.dart';
import '../models/pdi_models.dart';
import '../services/app_metadata_service.dart';
import '../services/supabase_pdi_service.dart';

class Step5FinalReportScreen extends StatefulWidget {
  const Step5FinalReportScreen({
    super.key,
    required this.state,
    required this.metadata,
  });

  final PdiInspectionState state;
  final AppBuildMetadata metadata;

  @override
  State<Step5FinalReportScreen> createState() => _Step5FinalReportScreenState();
}

class _Step5FinalReportScreenState extends State<Step5FinalReportScreen> {
  bool _isSyncing = false;
  String? _syncStatusMessage;

  Future<void> _copyText(String content, String toastLabel) async {
    await Clipboard.setData(ClipboardData(text: content));
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('$toastLabel copied to clipboard')),
    );
  }

  Future<void> _syncToSupabase() async {
    if (!AppConfig.hasSupabaseConfig) {
      setState(() {
        _syncStatusMessage =
            'Supabase is not configured for this build. Pass SUPABASE_URL and SUPABASE_ANON_KEY via --dart-define.';
      });
      return;
    }

    setState(() {
      _isSyncing = true;
      _syncStatusMessage = null;
    });

    try {
      final service = SupabasePdiService();
      final result = await service.syncInspectionSession(
        widget.state.toSupabaseSession(widget.metadata),
      );
      if (!mounted) return;
      setState(() {
        _syncStatusMessage =
            'Synced session ${result.sessionId} (${result.panelsSynced} panels, ${result.imperfectionsSynced} pins, ${result.audioEventsSynced} audio events).';
      });
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _syncStatusMessage = 'Sync failed: $error';
      });
    } finally {
      if (mounted) {
        setState(() => _isSyncing = false);
      }
    }
  }

  void _openMlJsonModal() {
    final jsonText = widget.state.buildMlJsonExport(widget.metadata);
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) {
        return DraggableScrollableSheet(
          expand: false,
          initialChildSize: 0.75,
          builder: (_, scrollController) {
            return Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  Row(
                    children: <Widget>[
                      Expanded(
                        child: Text(
                          'ML Training & Telemetry JSON',
                          style: Theme.of(ctx).textTheme.titleMedium?.copyWith(
                                fontWeight: FontWeight.w700,
                              ),
                        ),
                      ),
                      FilledButton.tonalIcon(
                        onPressed: () => _copyText(jsonText, 'ML JSON'),
                        icon: const Icon(Icons.copy, size: 16),
                        label: const Text('Copy JSON'),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Expanded(
                    child: Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: const Color(0xFF0F172A),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: SingleChildScrollView(
                        controller: scrollController,
                        child: SelectableText(
                          jsonText,
                          style: const TextStyle(
                            color: Color(0xFFE2E8F0),
                            fontFamily: 'monospace',
                            fontSize: 12,
                          ),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final report = widget.state.evaluateVerdict();
    final verdictBg = report.healthScore >= 85
        ? const Color(0xFFDCFCE7)
        : (report.healthScore >= 65
            ? const Color(0xFFFEF3C7)
            : const Color(0xFFFEE2E2));
    final verdictFg = report.healthScore >= 85
        ? const Color(0xFF166534)
        : (report.healthScore >= 65
            ? const Color(0xFF92400E)
            : const Color(0xFF991B1B));

    final summaryText = widget.state.buildWhatsAppSummary(widget.metadata);
    final paintAlerts = widget.state.paintReadings
        .where((p) => p.status == PaintStatus.repaintAlert)
        .length;
    final tyreAlerts =
        widget.state.tyreReadings.where((t) => t.isFlagged).length;

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 36),
      children: <Widget>[
        // Executive Verdict Header
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            color: verdictBg,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: verdictFg.withAlpha(60)),
          ),
          child: Row(
            children: <Widget>[
              CircleAvatar(
                radius: 30,
                backgroundColor: verdictFg,
                child: Text(
                  '${report.healthScore}',
                  style: const TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.w800,
                    fontSize: 22,
                  ),
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Text(
                      '${widget.state.pdiId} · ${widget.state.customerId}',
                      style: TextStyle(
                        color: verdictFg,
                        fontFamily: 'monospace',
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    Text(
                      report.verdictLabel,
                      style: theme.textTheme.titleMedium?.copyWith(
                        color: verdictFg,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    Text(
                      '${widget.state.make} ${widget.state.model} ${widget.state.variant}'.trim(),
                      style: theme.textTheme.bodySmall?.copyWith(
                        color: verdictFg,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),

        // Actions
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: <Widget>[
            FilledButton.icon(
              onPressed: () => _copyText(summaryText, 'WhatsApp Report Summary'),
              icon: const Icon(Icons.share_outlined, size: 18),
              label: const Text('Copy / Share Summary'),
            ),
            FilledButton.tonalIcon(
              onPressed: _openMlJsonModal,
              icon: const Icon(Icons.data_object, size: 18),
              label: const Text('Export ML JSON'),
            ),
            OutlinedButton.icon(
              onPressed: _isSyncing ? null : _syncToSupabase,
              icon: _isSyncing
                  ? const SizedBox(
                      width: 14,
                      height: 14,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Icon(Icons.cloud_upload_outlined, size: 18),
              label: Text(_isSyncing ? 'Syncing...' : 'Sync to Supabase'),
            ),
          ],
        ),
        if (_syncStatusMessage != null) ...<Widget>[
          const SizedBox(height: 10),
          Text(
            _syncStatusMessage!,
            style: theme.textTheme.bodySmall?.copyWith(
              color: theme.colorScheme.primary,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
        const SizedBox(height: 14),

        // Breakdown Sections
        _ReportCard(
          title: '1. PDI Identity, Customer & Vehicle',
          lines: <String>[
            'PDI ID: ${widget.state.pdiId} · Customer ID: ${widget.state.customerId}',
            'Customer: ${widget.state.customerName.isEmpty ? '—' : widget.state.customerName} (${widget.state.whatsappNumber})',
            'Email: ${widget.state.customerEmail.isEmpty ? '—' : widget.state.customerEmail}',
            'Location: ${widget.state.dealershipLocation.isEmpty ? '—' : widget.state.dealershipLocation}',
            'VIN: ${widget.state.vin.isEmpty ? '—' : widget.state.vin.toUpperCase()} · Odo: ${widget.state.odometerKm} km',
            'Powertrain: ${widget.state.powertrain.label}',
            'Tools Confirmed: ${widget.state.toolChecks.values.where((v) => v).length}/${PdiInspectionState.toolLabels.length}',
          ],
        ),
        _ReportCard(
          title: '2. 4-Side Overview, Paint & Panel Pins',
          lines: <String>[
            '4-Side Photos Captured: ${widget.state.sideOverviews.where((s) => s.photoPath != null).length}/4 · Colour Mismatches: ${widget.state.colourMismatchCount}',
            ...widget.state.sideOverviews
                .where((s) => s.hasColourMismatch)
                .map(
                  (s) =>
                      '• Colour Mismatch on ${s.side.label}${s.mismatchNote.isNotEmpty ? ': ${s.mismatchNote}' : ''}',
                ),
            'Reviewed Panels: ${widget.state.panels.where((p) => p.status != PanelStatus.pending).length}/${widget.state.panels.length}',
            'Tagged Imperfections: ${widget.state.totalImperfections}',
            ...widget.state.panels
                .expand(
                  (p) => p.imperfections.map(
                    (pin) =>
                        '• ${p.title} #${pin.pinNumber}: ${pin.defectType.label} (${pin.severity.label})',
                  ),
                )
                .take(8),
          ],
        ),
        _ReportCard(
          title: '3. Outer Electricals, Cabin Controls & Openers',
          lines: <String>[
            'Checked: ${widget.state.electricalChecks.where((e) => e.status != CheckItemStatus.pending).length}/${widget.state.electricalChecks.length} · Flagged Issues: ${widget.state.electricalIssueCount}',
            ...widget.state.electricalChecks
                .where((e) => e.isFlagged)
                .map(
                  (e) =>
                      '• ${e.displayLabelFor(widget.state.powertrain)}${e.note.isNotEmpty ? ' — ${e.note}' : ''}',
                ),
          ],
        ),
        _ReportCard(
          title: widget.state.powertrain == PowertrainType.ev
              ? '4. EV High-Voltage Drivetrain, Fluids & Common Chassis'
              : '4. Mechanical, Fluid Levels, Leaks & Common Chassis',
          lines: <String>[
            'Fluids Checked: ${widget.state.activeFluidChecks.where((f) => f.level != FluidLevelStatus.pending).length}/${widget.state.activeFluidChecks.length} · Low/Abnormal/Leaks: ${widget.state.fluidIssueCount}',
            ...widget.state.activeFluidChecks
                .where((f) => f.isFlagged)
                .map(
                  (f) =>
                      '• ${f.displayLabelFor(widget.state.powertrain)}: ${f.level.label}${f.leakNoted ? ' [LEAK NOTED]' : ''}${f.note.isNotEmpty ? ' — ${f.note}' : ''}',
                ),
            '${widget.state.powertrain == PowertrainType.ev ? 'EV Drivetrain, Suspension, Steering & Brakes' : 'Engine, Clutch, Gearbox, Suspension & Brakes'} Flagged: ${widget.state.mechanicalIssueCount}',
            ...widget.state.activeMechanicalChecks
                .where((m) => m.isFlagged)
                .map(
                  (m) =>
                      '• ${m.label}${m.conditionTag.isNotEmpty ? ' [${m.conditionTag}]' : ''}${m.note.isNotEmpty ? ' — ${m.note}' : ''}',
                ),
          ],
        ),
        _ReportCard(
          title: '5. Paint Gauge, Tyres & Battery / OBD',
          lines: <String>[
            'Paint Repaint / Filler Alerts: $paintAlerts',
            'Flagged Tyres (<3.0mm or Sidewall): $tyreAlerts',
            '12V Resting Voltage: ${widget.state.batteryRestingVolts.isNotEmpty ? widget.state.batteryRestingVolts : widget.state.baselineBatteryVolts} V',
            'OBD Scan: ${widget.state.obdZeroDtcs ? '0 DTCs Found' : '${widget.state.obdDtcs.length} DTC(s) logged'}',
          ],
        ),
        _ReportCard(
          title: '6. Road Trial Acoustic Markers',
          lines: <String>[
            'Audio Duration: ${widget.state.roadTrialDurationSec}s',
            'Tagged Anomalies: ${widget.state.acousticEvents.length}',
            ...widget.state.acousticEvents.map(
              (e) => '• ${e.timestampSeconds.toStringAsFixed(1)}s — ${e.label}',
            ),
          ],
        ),
        const SizedBox(height: 16),

        // Build Provenance Footer
        Center(
          child: Text(
            'Generated by ${widget.metadata.reportFooterLabel} · Session ${widget.state.sessionId}',
            style: theme.textTheme.bodySmall?.copyWith(
              color: theme.colorScheme.onSurfaceVariant,
            ),
            textAlign: TextAlign.center,
          ),
        ),
      ],
    );
  }
}

class _ReportCard extends StatelessWidget {
  const _ReportCard({required this.title, required this.lines});

  final String title;
  final List<String> lines;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Text(
              title,
              style: theme.textTheme.titleSmall?.copyWith(
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 6),
            ...lines.map(
              (line) => Padding(
                padding: const EdgeInsets.only(bottom: 3),
                child: Text(line, style: theme.textTheme.bodySmall),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
