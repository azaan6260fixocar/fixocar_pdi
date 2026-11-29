import 'package:flutter/material.dart';

import '../models/pdi_models.dart';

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
  String _selectedPanelKey = 'front_bumper';

  PanelCaptureRecord get _activePanel => widget.state.panels.firstWhere(
        (p) => p.panelKey == _selectedPanelKey,
        orElse: () => widget.state.panels.first,
      );

  void _updatePanel(PanelCaptureRecord updated) {
    final nextPanels = widget.state.panels
        .map((p) => p.panelKey == updated.panelKey ? updated : p)
        .toList();
    widget.onChanged(widget.state.copyWith(panels: nextPanels));
  }

  Future<void> _openPinEditor({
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
                              final remaining = _activePanel.imperfections
                                  .where((p) => p.id != existing.id)
                                  .toList();
                              final renumbered = <ImperfectionPin>[
                                for (var i = 0; i < remaining.length; i++)
                                  remaining[i].copyWith(pinNumber: i + 1),
                              ];
                              _updatePanel(
                                _activePanel.copyWith(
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
                                  (_activePanel.imperfections.length + 1),
                              nx: nx.clamp(0.0, 1.0),
                              ny: ny.clamp(0.0, 1.0),
                              defectType: selectedType,
                              severity: selectedSeverity,
                              note: noteController.text.trim(),
                              photoPath: _activePanel.photoPaths.isNotEmpty
                                  ? _activePanel.photoPaths.last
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
    final list = List<ImperfectionPin>.from(_activePanel.imperfections);
    final idx = list.indexWhere((p) => p.id == saved.id);
    if (idx >= 0) {
      list[idx] = saved;
    } else {
      list.add(saved);
    }
    _updatePanel(
      _activePanel.copyWith(
        imperfections: list,
        status: PanelStatus.flagged,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final panel = _activePanel;
    final groups = <String, List<PanelCaptureRecord>>{};
    for (final item in widget.state.panels) {
      groups.putIfAbsent(item.panelGroup, () => <PanelCaptureRecord>[]).add(item);
    }

    final completedCount = widget.state.panels
        .where((p) => p.status != PanelStatus.pending)
        .length;

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
      children: <Widget>[
        Row(
          children: <Widget>[
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  Text(
                    'Step 2 · 22-Panel Guided Capture',
                    style: theme.textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  Text(
                    '$completedCount/${widget.state.panels.length} panels reviewed · ${widget.state.totalImperfections} defect pin(s)',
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

        // Active Panel Capture + Tap-to-Mark Annotator
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Row(
                  children: <Widget>[
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: <Widget>[
                          Text(
                            panel.panelGroup.toUpperCase(),
                            style: theme.textTheme.labelSmall?.copyWith(
                              color: theme.colorScheme.primary,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          Text(
                            panel.title,
                            style: theme.textTheme.titleMedium?.copyWith(
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ],
                      ),
                    ),
                    _PanelStatusChip(status: panel.status),
                  ],
                ),
                const SizedBox(height: 8),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: theme.colorScheme.surfaceContainerHighest,
                    borderRadius: BorderRadius.circular(8),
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
                const SizedBox(height: 12),

                // Interactive Tap-to-Mark Canvas (normalized nx, ny 0.0..1.0)
                AspectRatio(
                  aspectRatio: 16 / 10,
                  child: LayoutBuilder(
                    builder: (ctx, constraints) {
                      return GestureDetector(
                        onTapUp: (details) {
                          final nx = (details.localPosition.dx /
                                  constraints.maxWidth)
                              .clamp(0.0, 1.0);
                          final ny = (details.localPosition.dy /
                                  constraints.maxHeight)
                              .clamp(0.0, 1.0);
                          _openPinEditor(nx: nx, ny: ny);
                        },
                        child: Container(
                          decoration: BoxDecoration(
                            color: const Color(0xFF0F172A),
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(
                              color: theme.colorScheme.outlineVariant,
                            ),
                          ),
                          child: Stack(
                            children: <Widget>[
                              Center(
                                child: Column(
                                  mainAxisSize: MainAxisSize.min,
                                  children: <Widget>[
                                    Icon(
                                      panel.photoPaths.isEmpty
                                          ? Icons.add_a_photo_outlined
                                          : Icons.touch_app_outlined,
                                      color: const Color(0xFF94A3B8),
                                      size: 32,
                                    ),
                                    const SizedBox(height: 6),
                                    Text(
                                      panel.photoPaths.isEmpty
                                          ? 'Capture still photo or tap anywhere to place a defect pin'
                                          : '${panel.photoPaths.length} photo(s) attached · Tap to place normalized defect pin',
                                      style: const TextStyle(
                                        color: Color(0xFFCBD5E1),
                                        fontSize: 12,
                                      ),
                                      textAlign: TextAlign.center,
                                    ),
                                  ],
                                ),
                              ),
                              for (final pin in panel.imperfections)
                                Positioned(
                                  left: (pin.nx * constraints.maxWidth) - 14,
                                  top: (pin.ny * constraints.maxHeight) - 14,
                                  child: GestureDetector(
                                    onTap: () => _openPinEditor(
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
                      );
                    },
                  ),
                ),
                const SizedBox(height: 12),

                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: <Widget>[
                    FilledButton.tonalIcon(
                      onPressed: () {
                        final stamp = DateTime.now().millisecondsSinceEpoch;
                        final nextPhotos = List<String>.from(panel.photoPaths)
                          ..add(
                            'local://captures/${widget.state.sessionId}/${panel.panelKey}_$stamp.jpg',
                          );
                        _updatePanel(panel.copyWith(photoPaths: nextPhotos));
                      },
                      icon: const Icon(Icons.camera_alt_outlined, size: 18),
                      label: Text('Add Photo (${panel.photoPaths.length})'),
                    ),
                    FilledButton.tonalIcon(
                      onPressed: () {
                        final stamp = DateTime.now().millisecondsSinceEpoch;
                        _updatePanel(
                          panel.copyWith(
                            videoPath:
                                'local://captures/${widget.state.sessionId}/${panel.panelKey}_$stamp.mp4',
                            videoDurationSec: 8,
                          ),
                        );
                      },
                      icon: const Icon(Icons.videocam_outlined, size: 18),
                      label: Text(
                        panel.videoPath == null
                            ? 'Record 5–10s Clip'
                            : 'Clip Attached (${panel.videoDurationSec}s)',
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
                      label: const Text('Mark Panel Clean'),
                    ),
                  ],
                ),
                if (panel.imperfections.isNotEmpty) ...<Widget>[
                  const SizedBox(height: 12),
                  const Divider(),
                  ...panel.imperfections.map(
                    (pin) => ListTile(
                      dense: true,
                      contentPadding: EdgeInsets.zero,
                      leading: CircleAvatar(
                        radius: 12,
                        child: Text('${pin.pinNumber}'),
                      ),
                      title: Text(
                        '${pin.defectType.label} · ${pin.severity.label}',
                      ),
                      subtitle: Text(
                        'nx: ${pin.nx.toStringAsFixed(2)}, ny: ${pin.ny.toStringAsFixed(2)}${pin.note.isNotEmpty ? ' — ${pin.note}' : ''}',
                      ),
                      trailing: IconButton(
                        icon: const Icon(Icons.edit_outlined, size: 18),
                        onPressed: () => _openPinEditor(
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
          ),
        ),
        const SizedBox(height: 16),

        // 22-Panel Grouped Checklist
        ...groups.entries.map((entry) {
          return Card(
            margin: const EdgeInsets.only(bottom: 10),
            child: ExpansionTile(
              initiallyExpanded: entry.value
                  .any((p) => p.panelKey == _selectedPanelKey),
              title: Text(
                '${entry.key} (${entry.value.length})',
                style: theme.textTheme.titleSmall?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
              ),
              children: entry.value.map((item) {
                final selected = item.panelKey == _selectedPanelKey;
                return ListTile(
                  selected: selected,
                  title: Text(item.title),
                  subtitle: Text(
                    'Photos: ${item.photoPaths.length} · Video: ${item.videoPath != null ? 1 : 0} · Pins: ${item.imperfections.length}',
                  ),
                  trailing: _PanelStatusChip(status: item.status),
                  onTap: () =>
                      setState(() => _selectedPanelKey = item.panelKey),
                );
              }).toList(),
            ),
          );
        }),
      ],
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
