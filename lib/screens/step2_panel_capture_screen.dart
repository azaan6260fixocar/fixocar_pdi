import 'dart:io';

import 'package:flutter/material.dart';

import '../models/pdi_models.dart';
import '../services/camera_capture_service.dart';

class Step2PanelCaptureScreen extends StatefulWidget {
  const Step2PanelCaptureScreen({
    super.key,
    required this.state,
    required this.onChanged,
    required this.onNextStep,
  });

  final PdiInspectionState state;
  final ValueChanged<PdiInspectionState> onChanged;
  final VoidCallback onNextStep;

  @override
  State<Step2PanelCaptureScreen> createState() =>
      _Step2PanelCaptureScreenState();
}

class _Step2PanelCaptureScreenState extends State<Step2PanelCaptureScreen> {
  // 0 = Paint & Panels, 1 = Outer Electricals & Controls, 2 = EV/Mechanical & Chassis
  int _activeSegment = 0;
  String? _expandedPanelKey;

  void _updateSideOverview(ExteriorSideOverview updated) {
    final next = widget.state.sideOverviews
        .map((s) => s.side == updated.side ? updated : s)
        .toList();
    widget.onChanged(widget.state.copyWith(sideOverviews: next));
  }

  void _updatePanel(PanelCaptureRecord updated) {
    final nextPanels = widget.state.panels
        .map((p) => p.panelKey == updated.panelKey ? updated : p)
        .toList();
    widget.onChanged(widget.state.copyWith(panels: nextPanels));
  }

  void _updatePaintReading(PaintPanelReading updated) {
    final next = widget.state.paintReadings
        .map((p) => p.panelKey == updated.panelKey ? updated : p)
        .toList();
    widget.onChanged(widget.state.copyWith(paintReadings: next));
  }

  void _updateElectrical(ElectricalCheckItem updated) {
    final next = widget.state.electricalChecks
        .map((e) => e.key == updated.key ? updated : e)
        .toList();
    widget.onChanged(widget.state.copyWith(electricalChecks: next));
  }

  void _updateFluid(FluidCheckItem updated) {
    final next = widget.state.fluidChecks
        .map((f) => f.key == updated.key ? updated : f)
        .toList();
    widget.onChanged(widget.state.copyWith(fluidChecks: next));
  }

  void _updateMechanical(MechanicalCheckItem updated) {
    final next = widget.state.mechanicalChecks
        .map((m) => m.key == updated.key ? updated : m)
        .toList();
    widget.onChanged(widget.state.copyWith(mechanicalChecks: next));
  }

  Future<void> _captureSidePhoto(ExteriorSideOverview overview) async {
    final result = await CameraCaptureService.capturePhotoFromCamera();
    if (result.cancelled) return;
    if (!result.hasFile) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              result.errorMessage ?? 'Unable to open camera for side photo.',
            ),
          ),
        );
      }
      return;
    }
    _updateSideOverview(overview.copyWith(photoPath: result.path));
  }

  Future<void> _capturePanelPhoto(PanelCaptureRecord panel) async {
    final result = await CameraCaptureService.capturePhotoFromCamera();
    if (result.cancelled) return;
    if (!result.hasFile) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              result.errorMessage ?? 'Unable to open camera for panel photo.',
            ),
          ),
        );
      }
      return;
    }
    final nextPhotos = List<String>.from(panel.photoPaths)..add(result.path!);
    _updatePanel(panel.copyWith(photoPaths: nextPhotos));
  }

  Future<void> _capturePanelVideo(PanelCaptureRecord panel) async {
    final result = await CameraCaptureService.recordShortVideoFromCamera();
    if (result.cancelled) return;
    if (!result.hasFile) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              result.errorMessage ?? 'Unable to open camera for video clip.',
            ),
          ),
        );
      }
      return;
    }
    _updatePanel(
      panel.copyWith(
        videoPath: result.path,
        videoDurationSec: 10,
      ),
    );
  }

  Future<void> _openPinEditor({
    required PanelCaptureRecord panel,
    required double nx,
    required double ny,
    ImperfectionPin? existing,
  }) async {
    var selectedType = existing?.defectType ?? DefectCategory.scratch;
    var selectedSeverity = existing?.severity ?? DefectSeverity.minor;
    final noteController = TextEditingController(text: existing?.note ?? '');

    final saved = await showModalBottomSheet<ImperfectionPin>(
      context: context,
      isScrollControlled: true,
      builder: (sheetCtx) {
        return StatefulBuilder(
          builder: (ctx, setSheetState) {
            return Padding(
              padding: EdgeInsets.fromLTRB(
                16,
                16,
                16,
                MediaQuery.of(ctx).viewInsets.bottom + 20,
              ),
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Text(
                      existing == null
                          ? 'Tag Imperfection (${(nx * 100).toStringAsFixed(0)}%, ${(ny * 100).toStringAsFixed(0)}%)'
                          : 'Edit Pin #${existing.pinNumber}',
                      style: Theme.of(ctx).textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                    ),
                    const SizedBox(height: 12),
                    const Text('Defect Type'),
                    const SizedBox(height: 6),
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: DefectCategory.values.map((cat) {
                        return ChoiceChip(
                          label: Text(cat.label),
                          selected: selectedType == cat,
                          onSelected: (_) =>
                              setSheetState(() => selectedType = cat),
                        );
                      }).toList(),
                    ),
                    const SizedBox(height: 12),
                    const Text('Severity'),
                    const SizedBox(height: 6),
                    SegmentedButton<DefectSeverity>(
                      segments: DefectSeverity.values
                          .map(
                            (sev) => ButtonSegment<DefectSeverity>(
                              value: sev,
                              label: Text(sev.label),
                            ),
                          )
                          .toList(),
                      selected: <DefectSeverity>{selectedSeverity},
                      onSelectionChanged: (sel) =>
                          setSheetState(() => selectedSeverity = sel.first),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: noteController,
                      decoration: const InputDecoration(
                        labelText: 'Technician Note',
                        border: OutlineInputBorder(),
                        isDense: true,
                      ),
                    ),
                    const SizedBox(height: 14),
                    Row(
                      children: <Widget>[
                        if (existing != null)
                          TextButton.icon(
                            onPressed: () {
                              final remaining = panel.imperfections
                                  .where((p) => p.id != existing.id)
                                  .toList();
                              final renumbered = <ImperfectionPin>[
                                for (var i = 0; i < remaining.length; i++)
                                  remaining[i].copyWith(pinNumber: i + 1),
                              ];
                              _updatePanel(
                                panel.copyWith(
                                  imperfections: renumbered,
                                  status: renumbered.isEmpty
                                      ? PanelStatus.clean
                                      : PanelStatus.flagged,
                                ),
                              );
                              Navigator.of(ctx).pop();
                            },
                            icon: const Icon(Icons.delete_outline),
                            label: const Text('Remove'),
                          ),
                        const Spacer(),
                        FilledButton(
                          onPressed: () {
                            final pin = ImperfectionPin(
                              id: existing?.id ??
                                  'pin_${DateTime.now().millisecondsSinceEpoch}',
                              pinNumber: existing?.pinNumber ??
                                  (panel.imperfections.length + 1),
                              nx: nx.clamp(0.0, 1.0),
                              ny: ny.clamp(0.0, 1.0),
                              defectType: selectedType,
                              severity: selectedSeverity,
                              note: noteController.text.trim(),
                              photoPath: panel.photoPaths.isNotEmpty
                                  ? panel.photoPaths.last
                                  : null,
                            );
                            Navigator.of(ctx).pop(pin);
                          },
                          child: const Text('Save Marker'),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );

    noteController.dispose();

    if (saved == null) return;
    final list = List<ImperfectionPin>.from(panel.imperfections);
    final idx = list.indexWhere((p) => p.id == saved.id);
    if (idx >= 0) {
      list[idx] = saved;
    } else {
      list.add(saved);
    }
    _updatePanel(
      panel.copyWith(
        imperfections: list,
        status: PanelStatus.flagged,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isEv = widget.state.powertrain == PowertrainType.ev;
    final activeFluids = widget.state.activeFluidChecks;
    final activeMechs = widget.state.activeMechanicalChecks;
    final panelsDone = widget.state.panels
        .where((p) => p.status != PanelStatus.pending)
        .length;
    final elecDone = widget.state.electricalChecks
        .where((e) => e.status != CheckItemStatus.pending)
        .length;
    final mechDone = activeFluids
            .where((f) => f.level != FluidLevelStatus.pending)
            .length +
        activeMechs
            .where((m) => m.status != CheckItemStatus.pending)
            .length;
    final mechTotal = activeFluids.length + activeMechs.length;

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 36),
      children: <Widget>[
        Row(
          children: <Widget>[
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  Text(
                    'Step 2 · Physical Inspection Segments',
                    style: theme.textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  Text(
                    '${widget.state.pdiId} · Panels $panelsDone/${widget.state.panels.length} · Elec $elecDone/${widget.state.electricalChecks.length} · ${isEv ? 'EV/Chassis' : 'Mech'} $mechDone/$mechTotal',
                    style: theme.textTheme.bodySmall?.copyWith(
                      color: theme.colorScheme.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
            FilledButton.tonal(
              onPressed: widget.onNextStep,
              child: const Text('Step 3 →'),
            ),
          ],
        ),
        const SizedBox(height: 12),

        // 3-Segment Switcher
        SegmentedButton<int>(
          segments: <ButtonSegment<int>>[
            const ButtonSegment<int>(
              value: 0,
              icon: Icon(Icons.directions_car_outlined, size: 16),
              label: Text('Paint & Panels'),
            ),
            const ButtonSegment<int>(
              value: 1,
              icon: Icon(Icons.electric_car_outlined, size: 16),
              label: Text('Electricals'),
            ),
            ButtonSegment<int>(
              value: 2,
              icon: Icon(
                isEv ? Icons.electric_bolt : Icons.build_outlined,
                size: 16,
              ),
              label: Text(isEv ? 'EV & Chassis' : 'Mechanical'),
            ),
          ],
          selected: <int>{_activeSegment},
          onSelectionChanged: (sel) =>
              setState(() => _activeSegment = sel.first),
        ),
        const SizedBox(height: 14),

        if (_activeSegment == 0) ..._buildPaintAndPanelsSegment(theme),
        if (_activeSegment == 1) ..._buildElectricalsSegment(theme),
        if (_activeSegment == 2) ..._buildMechanicalSegment(theme),
      ],
    );
  }

  // =========================================================================
  // SEGMENT 1: 4-SIDE OVERVIEW + INLINE EXPAND-IN-PLACE PANELS & PAINT
  // =========================================================================
  List<Widget> _buildPaintAndPanelsSegment(ThemeData theme) {
    final groups = <String, List<PanelCaptureRecord>>{};
    for (final item in widget.state.panels) {
      groups
          .putIfAbsent(item.panelGroup, () => <PanelCaptureRecord>[])
          .add(item);
    }

    return <Widget>[
      // Top 4-Side Vehicle Photos & Colour Mismatch Card
      Card(
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Text(
                '4-Side Exterior Photos & Colour Mismatch',
                style: theme.textTheme.titleSmall?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
              ),
              Text(
                'Tap any side to open the camera for Left, Right, Front, and Rear photos and flag any shade/repaint colour mismatch right here.',
                style: theme.textTheme.bodySmall?.copyWith(
                  color: theme.colorScheme.onSurfaceVariant,
                ),
              ),
              const SizedBox(height: 12),
              GridView.count(
                crossAxisCount: 2,
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                mainAxisSpacing: 10,
                crossAxisSpacing: 10,
                childAspectRatio: 0.92,
                children: widget.state.sideOverviews.map((overview) {
                  final hasPhoto = overview.photoPath != null;
                  final hasRealFile = CameraCaptureService.isExistingLocalFile(
                    overview.photoPath,
                  );
                  return Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: overview.hasColourMismatch
                          ? const Color(0xFFFEF2F2)
                          : const Color(0xFFF8FAFC),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(
                        color: overview.hasColourMismatch
                            ? const Color(0xFFDC2626)
                            : theme.colorScheme.outlineVariant,
                      ),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        Text(
                          overview.side.label,
                          style: theme.textTheme.labelMedium?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                        const SizedBox(height: 6),
                        Expanded(
                          child: InkWell(
                            borderRadius: BorderRadius.circular(8),
                            onTap: () => _captureSidePhoto(overview),
                            child: ClipRRect(
                              borderRadius: BorderRadius.circular(8),
                              child: Stack(
                                fit: StackFit.expand,
                                children: <Widget>[
                                  if (hasRealFile)
                                    Image.file(
                                      File(overview.photoPath!),
                                      fit: BoxFit.cover,
                                    )
                                  else
                                    Container(
                                      color: hasPhoto
                                          ? const Color(0xFF0F172A)
                                          : const Color(0xFFE2E8F0),
                                    ),
                                  Container(
                                    color: hasPhoto
                                        ? const Color(0x660F172A)
                                        : Colors.transparent,
                                    child: Column(
                                      mainAxisAlignment:
                                          MainAxisAlignment.center,
                                      children: <Widget>[
                                        Icon(
                                          hasPhoto
                                              ? Icons.camera_alt
                                              : Icons.add_a_photo_outlined,
                                          color: hasPhoto
                                              ? Colors.white
                                              : const Color(0xFF475569),
                                          size: 24,
                                        ),
                                        const SizedBox(height: 4),
                                        Text(
                                          hasPhoto
                                              ? 'Captured · Retake'
                                              : 'Open Camera',
                                          style: TextStyle(
                                            fontSize: 11,
                                            fontWeight: FontWeight.w700,
                                            color: hasPhoto
                                                ? Colors.white
                                                : const Color(0xFF334155),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(height: 6),
                        InkWell(
                          onTap: () {
                            _updateSideOverview(
                              overview.copyWith(
                                hasColourMismatch: !overview.hasColourMismatch,
                              ),
                            );
                          },
                          child: Row(
                            children: <Widget>[
                              Icon(
                                overview.hasColourMismatch
                                    ? Icons.warning_amber_rounded
                                    : Icons.palette_outlined,
                                size: 16,
                                color: overview.hasColourMismatch
                                    ? const Color(0xFFDC2626)
                                    : const Color(0xFF64748B),
                              ),
                              const SizedBox(width: 4),
                              Expanded(
                                child: Text(
                                  overview.hasColourMismatch
                                      ? 'Colour Mismatch'
                                      : 'Mark Mismatch',
                                  style: TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w700,
                                    color: overview.hasColourMismatch
                                        ? const Color(0xFFB91C1C)
                                        : const Color(0xFF475569),
                                  ),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  );
                }).toList(),
              ),
              if (widget.state.sideOverviews
                  .any((s) => s.hasColourMismatch)) ...<Widget>[
                const SizedBox(height: 12),
                ...widget.state.sideOverviews
                    .where((s) => s.hasColourMismatch)
                    .map(
                      (s) => Padding(
                        padding: const EdgeInsets.only(bottom: 8),
                        child: TextFormField(
                          key: ValueKey<String>('mismatch_${s.side.code}'),
                          initialValue: s.mismatchNote,
                          decoration: InputDecoration(
                            labelText: '${s.side.label} — Colour Mismatch Note',
                            hintText:
                                'e.g. Front bumper warmer pearl tone than fender',
                            border: const OutlineInputBorder(),
                            isDense: true,
                          ),
                          onChanged: (val) => _updateSideOverview(
                            s.copyWith(mismatchNote: val),
                          ),
                        ),
                      ),
                    ),
              ],
            ],
          ),
        ),
      ),
      const SizedBox(height: 12),

      // Inline Expand-in-Place Panels (Grouped)
      ...groups.entries.map((entry) {
        return Card(
          margin: const EdgeInsets.only(bottom: 10),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Padding(
                padding: const EdgeInsets.fromLTRB(14, 12, 14, 6),
                child: Text(
                  '${entry.key} (${entry.value.length})',
                  style: theme.textTheme.titleSmall?.copyWith(
                    fontWeight: FontWeight.w700,
                    color: theme.colorScheme.primary,
                  ),
                ),
              ),
              ...entry.value.map((panel) {
                final isExpanded = _expandedPanelKey == panel.panelKey;
                final paintReading = panel.paintPanelKey != null
                    ? widget.state.paintReadings.firstWhere(
                        (p) => p.panelKey == panel.paintPanelKey,
                        orElse: () => PaintPanelReading(
                          panelKey: panel.paintPanelKey!,
                          panelLabel: panel.title,
                        ),
                      )
                    : null;

                return Column(
                  children: <Widget>[
                    const Divider(height: 1),
                    ListTile(
                      selected: isExpanded,
                      title: Text(
                        panel.title,
                        style: const TextStyle(fontWeight: FontWeight.w600),
                      ),
                      subtitle: Text(
                        'Photos: ${panel.photoPaths.length} · Video: ${panel.videoPath != null ? 1 : 0} · Pins: ${panel.imperfections.length}'
                        '${paintReading?.meanUm != null ? ' · Paint: ${paintReading!.meanUm!.toStringAsFixed(0)} µm' : ''}',
                        style: const TextStyle(fontSize: 12),
                      ),
                      trailing: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: <Widget>[
                          _PanelStatusChip(status: panel.status),
                          const SizedBox(width: 4),
                          Icon(
                            isExpanded
                                ? Icons.keyboard_arrow_up
                                : Icons.keyboard_arrow_down,
                          ),
                        ],
                      ),
                      onTap: () {
                        setState(() {
                          _expandedPanelKey =
                              isExpanded ? null : panel.panelKey;
                        });
                      },
                    ),
                    if (isExpanded)
                      _buildInlinePanelEditor(theme, panel, paintReading),
                  ],
                );
              }),
            ],
          ),
        );
      }),
    ];
  }

  Widget _buildInlinePanelEditor(
    ThemeData theme,
    PanelCaptureRecord panel,
    PaintPanelReading? paintReading,
  ) {
    final latestPhoto =
        panel.photoPaths.isNotEmpty ? panel.photoPaths.last : null;
    final hasRealPanelPhoto =
        CameraCaptureService.isExistingLocalFile(latestPhoto);

    return Container(
      width: double.infinity,
      color: const Color(0xFFF8FAFC),
      padding: const EdgeInsets.fromLTRB(14, 10, 14, 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(8),
              border: Border.all(color: theme.colorScheme.outlineVariant),
            ),
            child: Row(
              children: <Widget>[
                const Icon(Icons.tips_and_updates_outlined, size: 18),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    panel.framingTip,
                    style: theme.textTheme.bodySmall,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 10),

          // Interactive Tap-to-Mark Canvas right inside the expanded panel
          AspectRatio(
            aspectRatio: 16 / 10,
            child: LayoutBuilder(
              builder: (ctx, constraints) {
                return GestureDetector(
                  onTapUp: (details) {
                    final nx = (details.localPosition.dx / constraints.maxWidth)
                        .clamp(0.0, 1.0);
                    final ny =
                        (details.localPosition.dy / constraints.maxHeight)
                            .clamp(0.0, 1.0);
                    _openPinEditor(panel: panel, nx: nx, ny: ny);
                  },
                  child: Container(
                    decoration: BoxDecoration(
                      color: const Color(0xFF0F172A),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(
                        color: theme.colorScheme.outlineVariant,
                      ),
                    ),
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(9),
                      child: Stack(
                        fit: StackFit.expand,
                        children: <Widget>[
                          if (hasRealPanelPhoto)
                            Image.file(
                              File(latestPhoto!),
                              fit: BoxFit.cover,
                            ),
                          Center(
                            child: Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 10,
                                vertical: 6,
                              ),
                              decoration: BoxDecoration(
                                color: const Color(0x990F172A),
                                borderRadius: BorderRadius.circular(8),
                              ),
                              child: Column(
                                mainAxisSize: MainAxisSize.min,
                                children: <Widget>[
                                  Icon(
                                    panel.photoPaths.isEmpty
                                        ? Icons.add_a_photo_outlined
                                        : Icons.touch_app_outlined,
                                    color: const Color(0xFFCBD5E1),
                                    size: 26,
                                  ),
                                  const SizedBox(height: 4),
                                  Text(
                                    panel.photoPaths.isEmpty
                                        ? 'Open Camera below or tap here to tag a defect pin'
                                        : '${panel.photoPaths.length} photo(s) · Tap anywhere to place defect pin',
                                    style: const TextStyle(
                                      color: Colors.white,
                                      fontSize: 11.5,
                                    ),
                                    textAlign: TextAlign.center,
                                  ),
                                ],
                              ),
                            ),
                          ),
                          for (final pin in panel.imperfections)
                            Positioned(
                              left: (pin.nx * constraints.maxWidth) - 14,
                              top: (pin.ny * constraints.maxHeight) - 14,
                              child: GestureDetector(
                                onTap: () => _openPinEditor(
                                  panel: panel,
                                  nx: pin.nx,
                                  ny: pin.ny,
                                  existing: pin,
                                ),
                                child: CircleAvatar(
                                  radius: 14,
                                  backgroundColor:
                                      pin.severity == DefectSeverity.major
                                          ? const Color(0xFFDC2626)
                                          : (pin.severity ==
                                                  DefectSeverity.moderate
                                              ? const Color(0xFFD97706)
                                              : const Color(0xFF2563EB)),
                                  child: Text(
                                    '${pin.pinNumber}',
                                    style: const TextStyle(
                                      color: Colors.white,
                                      fontSize: 11,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ),
                              ),
                            ),
                        ],
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
          const SizedBox(height: 10),

          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: <Widget>[
              FilledButton.tonalIcon(
                onPressed: () => _capturePanelPhoto(panel),
                icon: const Icon(Icons.camera_alt_outlined, size: 18),
                label: Text('Open Camera (${panel.photoPaths.length})'),
              ),
              FilledButton.tonalIcon(
                onPressed: () => _capturePanelVideo(panel),
                icon: const Icon(Icons.videocam_outlined, size: 18),
                label: Text(
                  panel.videoPath == null
                      ? 'Record 10s Clip'
                      : 'Clip Saved (${panel.videoDurationSec}s)',
                ),
              ),
              FilledButton.icon(
                onPressed: () {
                  _updatePanel(
                    panel.copyWith(
                      status: panel.imperfections.isEmpty
                          ? PanelStatus.clean
                          : PanelStatus.flagged,
                    ),
                  );
                },
                icon: const Icon(Icons.check_circle_outline, size: 18),
                label: const Text('Mark Clean'),
              ),
            ],
          ),

          // Inline Paint Thickness Microns for Metal Panels (synced with Step 3)
          if (paintReading != null) ...<Widget>[
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(8),
                border: Border.all(color: theme.colorScheme.outlineVariant),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  Row(
                    children: <Widget>[
                      const Text(
                        'Inline Paint Gauge (µm)',
                        style: TextStyle(
                          fontWeight: FontWeight.w700,
                          fontSize: 12,
                        ),
                      ),
                      const Spacer(),
                      Text(
                        paintReading.meanUm != null
                            ? '${paintReading.meanUm!.toStringAsFixed(0)} µm · ${paintReading.status.label}'
                            : 'Pending',
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          color: paintReading.status == PaintStatus.repaintAlert
                              ? const Color(0xFFB91C1C)
                              : (paintReading.status == PaintStatus.factory
                                  ? const Color(0xFF15803D)
                                  : const Color(0xFFB45309)),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: <Widget>[
                      Expanded(
                        child: _InlineMicronField(
                          key: ValueKey<String>('${paintReading.panelKey}_top'),
                          label: 'Top',
                          value: paintReading.topUm,
                          onChanged: (v) => _updatePaintReading(
                            paintReading.copyWith(topUm: v, clearTop: v == null),
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: _InlineMicronField(
                          key: ValueKey<String>('${paintReading.panelKey}_mid'),
                          label: 'Mid',
                          value: paintReading.midUm,
                          onChanged: (v) => _updatePaintReading(
                            paintReading.copyWith(midUm: v, clearMid: v == null),
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: _InlineMicronField(
                          key: ValueKey<String>('${paintReading.panelKey}_low'),
                          label: 'Low',
                          value: paintReading.lowUm,
                          onChanged: (v) => _updatePaintReading(
                            paintReading.copyWith(lowUm: v, clearLow: v == null),
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],

          if (panel.imperfections.isNotEmpty) ...<Widget>[
            const SizedBox(height: 10),
            ...panel.imperfections.map(
              (pin) => ListTile(
                dense: true,
                contentPadding: EdgeInsets.zero,
                leading: CircleAvatar(
                  radius: 12,
                  child: Text('${pin.pinNumber}'),
                ),
                title: Text('${pin.defectType.label} · ${pin.severity.label}'),
                subtitle: Text(
                  'nx: ${pin.nx.toStringAsFixed(2)}, ny: ${pin.ny.toStringAsFixed(2)}${pin.note.isNotEmpty ? ' — ${pin.note}' : ''}',
                ),
                trailing: IconButton(
                  icon: const Icon(Icons.edit_outlined, size: 18),
                  onPressed: () => _openPinEditor(
                    panel: panel,
                    nx: pin.nx,
                    ny: pin.ny,
                    existing: pin,
                  ),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  // =========================================================================
  // SEGMENT 2: OUTER ELECTRICALS, ORVMs, CABIN CONTROLS & OPENERS
  // =========================================================================
  List<Widget> _buildElectricalsSegment(ThemeData theme) {
    final grouped = <String, List<ElectricalCheckItem>>{};
    for (final item in widget.state.electricalChecks) {
      grouped
          .putIfAbsent(item.group, () => <ElectricalCheckItem>[])
          .add(item);
    }

    return <Widget>[
      Row(
        children: <Widget>[
          Expanded(
            child: Text(
              'Lights, Horn, ORVMs, Sensors, Infotainment, Steering, Windows, Locks & Openers',
              style: theme.textTheme.bodySmall?.copyWith(
                color: theme.colorScheme.onSurfaceVariant,
              ),
            ),
          ),
          TextButton(
            onPressed: () {
              final allOk = widget.state.electricalChecks
                  .map(
                    (e) => e.status == CheckItemStatus.pending
                        ? e.copyWith(status: CheckItemStatus.ok)
                        : e,
                  )
                  .toList();
              widget.onChanged(
                widget.state.copyWith(electricalChecks: allOk),
              );
            },
            child: const Text('Mark Pending OK'),
          ),
        ],
      ),
      const SizedBox(height: 6),
      ...grouped.entries.map((entry) {
        return Card(
          margin: const EdgeInsets.only(bottom: 12),
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Text(
                  entry.key,
                  style: theme.textTheme.titleSmall?.copyWith(
                    fontWeight: FontWeight.w700,
                    color: theme.colorScheme.primary,
                  ),
                ),
                const SizedBox(height: 8),
                ...entry.value.map((item) {
                  return Container(
                    margin: const EdgeInsets.only(bottom: 10),
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: item.isFlagged
                          ? const Color(0xFFFEF2F2)
                          : const Color(0xFFF8FAFC),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(
                        color: item.isFlagged
                            ? const Color(0xFFFCA5A5)
                            : theme.colorScheme.outlineVariant,
                      ),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        Text(
                          item.displayLabelFor(widget.state.powertrain),
                          style: theme.textTheme.bodyMedium?.copyWith(
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        const SizedBox(height: 8),
                        SegmentedButton<CheckItemStatus>(
                          segments: const <ButtonSegment<CheckItemStatus>>[
                            ButtonSegment<CheckItemStatus>(
                              value: CheckItemStatus.ok,
                              label: Text('OK'),
                            ),
                            ButtonSegment<CheckItemStatus>(
                              value: CheckItemStatus.issue,
                              label: Text('Issue'),
                            ),
                            ButtonSegment<CheckItemStatus>(
                              value: CheckItemStatus.notApplicable,
                              label: Text('N/A'),
                            ),
                          ],
                          selected: item.status == CheckItemStatus.pending
                              ? <CheckItemStatus>{}
                              : <CheckItemStatus>{item.status},
                          emptySelectionAllowed: true,
                          onSelectionChanged: (sel) {
                            _updateElectrical(
                              item.copyWith(
                                status: sel.isEmpty
                                    ? CheckItemStatus.pending
                                    : sel.first,
                              ),
                            );
                          },
                        ),
                        if (item.supportsDirections) ...<Widget>[
                          const SizedBox(height: 8),
                          Wrap(
                            spacing: 6,
                            runSpacing: 6,
                            children: <Widget>[
                              FilterChip(
                                label: const Text('Up'),
                                selected: item.dirUp,
                                onSelected: (v) => _updateElectrical(
                                  item.copyWith(
                                    dirUp: v,
                                    status: !v
                                        ? CheckItemStatus.issue
                                        : item.status,
                                  ),
                                ),
                              ),
                              FilterChip(
                                label: const Text('Down'),
                                selected: item.dirDown,
                                onSelected: (v) => _updateElectrical(
                                  item.copyWith(
                                    dirDown: v,
                                    status: !v
                                        ? CheckItemStatus.issue
                                        : item.status,
                                  ),
                                ),
                              ),
                              FilterChip(
                                label: const Text('Left'),
                                selected: item.dirLeft,
                                onSelected: (v) => _updateElectrical(
                                  item.copyWith(
                                    dirLeft: v,
                                    status: !v
                                        ? CheckItemStatus.issue
                                        : item.status,
                                  ),
                                ),
                              ),
                              FilterChip(
                                label: const Text('Right'),
                                selected: item.dirRight,
                                onSelected: (v) => _updateElectrical(
                                  item.copyWith(
                                    dirRight: v,
                                    status: !v
                                        ? CheckItemStatus.issue
                                        : item.status,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ],
                        if (item.isFlagged || item.note.isNotEmpty) ...<Widget>[
                          const SizedBox(height: 8),
                          TextFormField(
                            key: ValueKey<String>('elec_note_${item.key}'),
                            initialValue: item.note,
                            decoration: const InputDecoration(
                              labelText: 'Fault / Observation Note',
                              border: OutlineInputBorder(),
                              isDense: true,
                            ),
                            onChanged: (v) =>
                                _updateElectrical(item.copyWith(note: v)),
                          ),
                        ],
                      ],
                    ),
                  );
                }),
              ],
            ),
          ),
        );
      }),
    ];
  }

  // =========================================================================
  // SEGMENT 3: POWERTRAIN-ADAPTIVE EV DRIVETRAIN OR ICE MECHANICAL + COMMON CHASSIS
  // =========================================================================
  List<Widget> _buildMechanicalSegment(ThemeData theme) {
    final isEv = widget.state.powertrain == PowertrainType.ev;
    final activeFluids = widget.state.activeFluidChecks;
    final activeMechs = widget.state.activeMechanicalChecks;
    final groupedMech = <String, List<MechanicalCheckItem>>{};
    for (final item in activeMechs) {
      groupedMech
          .putIfAbsent(item.group, () => <MechanicalCheckItem>[])
          .add(item);
    }

    return <Widget>[
      // Powertrain Checklist Scope Banner
      Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: isEv ? const Color(0xFFECFDF5) : const Color(0xFFFFFBEB),
          borderRadius: BorderRadius.circular(10),
          border: Border.all(
            color: isEv ? const Color(0xFF10B981) : const Color(0xFFF59E0B),
          ),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Icon(
              isEv ? Icons.electric_bolt : Icons.engineering,
              color: isEv ? const Color(0xFF047857) : const Color(0xFFB45309),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  Text(
                    isEv
                        ? 'EV Checklist Active — Engine & Clutch Removed'
                        : '${widget.state.powertrain.code} Mechanical Checklist Active',
                    style: theme.textTheme.labelLarge?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    isEv
                        ? 'Inspecting HV battery pack/skid plate, CCS2 charging port, orange HV loom, inverter coolant & regen — plus common suspension, steering, leaks & brakes.'
                        : 'Inspecting engine oil, noise, misfire, clutch, gearbox & fluids — plus common suspension, steering, leaks & brakes.',
                    style: theme.textTheme.bodySmall,
                  ),
                ],
              ),
            ),
          ],
        ),
      ),

      // Fluid Levels & Leak Matrix
      Card(
        margin: const EdgeInsets.only(bottom: 12),
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Text(
                isEv
                    ? 'EV Fluids, Inverter Coolant & HV SoC'
                    : 'Fluid Levels & Leak Verification',
                style: theme.textTheme.titleSmall?.copyWith(
                  fontWeight: FontWeight.w700,
                  color: theme.colorScheme.primary,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                isEv
                    ? 'Engine oil, steering oil & clutch oil are excluded for EV. Verify HV coolant, brake fluid, wiper water & battery SoC.'
                    : 'Mark each fluid level as Normal, Low, Abnormal, or N/A and flag any visible leak.',
                style: theme.textTheme.bodySmall?.copyWith(
                  color: theme.colorScheme.onSurfaceVariant,
                ),
              ),
              const SizedBox(height: 10),
              ...activeFluids.map((fluid) {
                return Container(
                  margin: const EdgeInsets.only(bottom: 10),
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: fluid.isFlagged
                        ? const Color(0xFFFEF2F2)
                        : const Color(0xFFF8FAFC),
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(
                      color: fluid.isFlagged
                          ? const Color(0xFFFCA5A5)
                          : theme.colorScheme.outlineVariant,
                    ),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Row(
                        children: <Widget>[
                          Expanded(
                            child: Text(
                              fluid.displayLabelFor(widget.state.powertrain),
                              style: theme.textTheme.bodyMedium?.copyWith(
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                          FilterChip(
                            selected: fluid.leakNoted,
                            label: Text(
                              fluid.leakNoted ? 'Leak Noted' : 'No Leak',
                              style: const TextStyle(fontSize: 11),
                            ),
                            selectedColor: const Color(0xFFFEE2E2),
                            onSelected: (v) => _updateFluid(
                              fluid.copyWith(leakNoted: v),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Wrap(
                        spacing: 6,
                        runSpacing: 6,
                        children: <FluidLevelStatus>[
                          FluidLevelStatus.normal,
                          FluidLevelStatus.low,
                          FluidLevelStatus.abnormal,
                          FluidLevelStatus.notApplicable,
                        ].map((lvl) {
                          return ChoiceChip(
                            label: Text(lvl.label),
                            selected: fluid.level == lvl,
                            onSelected: (_) =>
                                _updateFluid(fluid.copyWith(level: lvl)),
                          );
                        }).toList(),
                      ),
                      if (fluid.isFlagged || fluid.note.isNotEmpty) ...<Widget>[
                        const SizedBox(height: 8),
                        TextFormField(
                          key: ValueKey<String>('fluid_note_${fluid.key}'),
                          initialValue: fluid.note,
                          decoration: const InputDecoration(
                            labelText: 'Level / Leak Note',
                            border: OutlineInputBorder(),
                            isDense: true,
                          ),
                          onChanged: (v) =>
                              _updateFluid(fluid.copyWith(note: v)),
                        ),
                      ],
                    ],
                  ),
                );
              }),
            ],
          ),
        ),
      ),

      // Powertrain-specific & Common Chassis Checks
      ...groupedMech.entries.map((entry) {
        return Card(
          margin: const EdgeInsets.only(bottom: 12),
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Text(
                  entry.key,
                  style: theme.textTheme.titleSmall?.copyWith(
                    fontWeight: FontWeight.w700,
                    color: theme.colorScheme.primary,
                  ),
                ),
                const SizedBox(height: 8),
                ...entry.value.map((item) {
                  return Container(
                    margin: const EdgeInsets.only(bottom: 10),
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: item.isFlagged
                          ? const Color(0xFFFEF2F2)
                          : const Color(0xFFF8FAFC),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(
                        color: item.isFlagged
                            ? const Color(0xFFFCA5A5)
                            : theme.colorScheme.outlineVariant,
                      ),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        Text(
                          item.label,
                          style: theme.textTheme.bodyMedium?.copyWith(
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        const SizedBox(height: 8),
                        SegmentedButton<CheckItemStatus>(
                          segments: const <ButtonSegment<CheckItemStatus>>[
                            ButtonSegment<CheckItemStatus>(
                              value: CheckItemStatus.ok,
                              label: Text('Normal'),
                            ),
                            ButtonSegment<CheckItemStatus>(
                              value: CheckItemStatus.issue,
                              label: Text('Issue'),
                            ),
                            ButtonSegment<CheckItemStatus>(
                              value: CheckItemStatus.notApplicable,
                              label: Text('N/A'),
                            ),
                          ],
                          selected: item.status == CheckItemStatus.pending
                              ? <CheckItemStatus>{}
                              : <CheckItemStatus>{item.status},
                          emptySelectionAllowed: true,
                          onSelectionChanged: (sel) {
                            _updateMechanical(
                              item.copyWith(
                                status: sel.isEmpty
                                    ? CheckItemStatus.pending
                                    : sel.first,
                              ),
                            );
                          },
                        ),
                        if (item.quickTags.isNotEmpty) ...<Widget>[
                          const SizedBox(height: 8),
                          Wrap(
                            spacing: 6,
                            runSpacing: 6,
                            children: item.quickTags.map((tag) {
                              final selected = item.conditionTag == tag;
                              return ChoiceChip(
                                label: Text(
                                  tag,
                                  style: const TextStyle(fontSize: 11),
                                ),
                                selected: selected,
                                onSelected: (_) {
                                  final isNormalTag = tag.contains('Normal') ||
                                      tag.contains('Smooth') ||
                                      tag.contains('Dry') ||
                                      tag.contains('No Misfire') ||
                                      tag.contains('Firm') ||
                                      tag.contains('Clean') ||
                                      tag.contains('Silent') ||
                                      tag.contains('Tight') ||
                                      tag.contains('Undamaged');
                                  final isNaTag = tag.startsWith('N/A');
                                  _updateMechanical(
                                    item.copyWith(
                                      conditionTag: selected ? '' : tag,
                                      status: selected
                                          ? item.status
                                          : (isNaTag
                                              ? CheckItemStatus.notApplicable
                                              : (isNormalTag
                                                  ? CheckItemStatus.ok
                                                  : CheckItemStatus.issue)),
                                    ),
                                  );
                                },
                              );
                            }).toList(),
                          ),
                        ],
                        const SizedBox(height: 8),
                        TextFormField(
                          key: ValueKey<String>('mech_note_${item.key}'),
                          initialValue: item.note,
                          decoration: const InputDecoration(
                            labelText: 'Technician Observation / Note',
                            border: OutlineInputBorder(),
                            isDense: true,
                          ),
                          onChanged: (v) =>
                              _updateMechanical(item.copyWith(note: v)),
                        ),
                      ],
                    ),
                  );
                }),
              ],
            ),
          ),
        );
      }),
    ];
  }
}

class _InlineMicronField extends StatefulWidget {
  const _InlineMicronField({
    super.key,
    required this.label,
    required this.value,
    required this.onChanged,
  });

  final String label;
  final double? value;
  final ValueChanged<double?> onChanged;

  @override
  State<_InlineMicronField> createState() => _InlineMicronFieldState();
}

class _InlineMicronFieldState extends State<_InlineMicronField> {
  late final TextEditingController _controller;

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController(
      text: widget.value != null ? widget.value!.round().toString() : '',
    );
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return TextField(
      controller: _controller,
      keyboardType: const TextInputType.numberWithOptions(decimal: true),
      decoration: InputDecoration(
        labelText: widget.label,
        border: const OutlineInputBorder(),
        isDense: true,
      ),
      onChanged: (raw) {
        final trimmed = raw.trim();
        widget.onChanged(trimmed.isEmpty ? null : double.tryParse(trimmed));
      },
    );
  }
}

class _PanelStatusChip extends StatelessWidget {
  const _PanelStatusChip({required this.status});

  final PanelStatus status;

  @override
  Widget build(BuildContext context) {
    final bg = switch (status) {
      PanelStatus.clean => const Color(0xFFDCFCE7),
      PanelStatus.flagged => const Color(0xFFFEE2E2),
      PanelStatus.pending => const Color(0xFFF1F5F9),
    };
    final fg = switch (status) {
      PanelStatus.clean => const Color(0xFF166534),
      PanelStatus.flagged => const Color(0xFF991B1B),
      PanelStatus.pending => const Color(0xFF475569),
    };

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(6),
      ),
      child: Text(
        status.label,
        style: TextStyle(
          color: fg,
          fontSize: 12,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }
}
