import 'package:flutter/material.dart';

import '../models/pdi_models.dart';

class Step3MetersObdScreen extends StatefulWidget {
  const Step3MetersObdScreen({
    super.key,
    required this.state,
    required this.onChanged,
    required this.onNextStep,
  });

  final PdiInspectionState state;
  final ValueChanged<PdiInspectionState> onChanged;
  final VoidCallback onNextStep;

  @override
  State<Step3MetersObdScreen> createState() => _Step3MetersObdScreenState();
}

class _Step3MetersObdScreenState extends State<Step3MetersObdScreen> {
  int _activeTab = 0;

  void _updatePaint(PaintPanelReading updated) {
    final next = widget.state.paintReadings
        .map((p) => p.panelKey == updated.panelKey ? updated : p)
        .toList();
    widget.onChanged(widget.state.copyWith(paintReadings: next));
  }

  void _updateTyre(TyreReading updated) {
    final next = widget.state.tyreReadings
        .map((t) => t.positionCode == updated.positionCode ? updated : t)
        .toList();
    widget.onChanged(widget.state.copyWith(tyreReadings: next));
  }

  Future<void> _showAddDtcDialog() async {
    final codeCtrl = TextEditingController();
    final moduleCtrl = TextEditingController(text: 'ECM / PCM');
    final noteCtrl = TextEditingController();
    var dtcStatus = 'Active';

    final entry = await showDialog<ObdDtcEntry>(
      context: context,
      builder: (dialogCtx) {
        return StatefulBuilder(
          builder: (ctx, setDialogState) {
            return AlertDialog(
              title: const Text('Log OBD Fault Code (DTC)'),
              content: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: <Widget>[
                    TextField(
                      controller: codeCtrl,
                      decoration: const InputDecoration(
                        labelText: 'Fault Code (e.g. P0420, U0100)',
                        border: OutlineInputBorder(),
                        isDense: true,
                      ),
                    ),
                    const SizedBox(height: 10),
                    TextField(
                      controller: moduleCtrl,
                      decoration: const InputDecoration(
                        labelText: 'ECU Module',
                        border: OutlineInputBorder(),
                        isDense: true,
                      ),
                    ),
                    const SizedBox(height: 10),
                    SegmentedButton<String>(
                      segments: const <ButtonSegment<String>>[
                        ButtonSegment<String>(
                          value: 'Active',
                          label: Text('Active'),
                        ),
                        ButtonSegment<String>(
                          value: 'Pending',
                          label: Text('Pending'),
                        ),
                        ButtonSegment<String>(
                          value: 'Historic',
                          label: Text('Historic'),
                        ),
                      ],
                      selected: <String>{dtcStatus},
                      onSelectionChanged: (sel) =>
                          setDialogState(() => dtcStatus = sel.first),
                    ),
                    const SizedBox(height: 10),
                    TextField(
                      controller: noteCtrl,
                      decoration: const InputDecoration(
                        labelText: 'Diagnostic Note',
                        border: OutlineInputBorder(),
                        isDense: true,
                      ),
                    ),
                  ],
                ),
              ),
              actions: <Widget>[
                TextButton(
                  onPressed: () => Navigator.of(ctx).pop(),
                  child: const Text('Cancel'),
                ),
                FilledButton(
                  onPressed: () {
                    final code = codeCtrl.text.trim().toUpperCase();
                    if (code.isEmpty) return;
                    Navigator.of(ctx).pop(
                      ObdDtcEntry(
                        id: 'dtc_${DateTime.now().millisecondsSinceEpoch}',
                        code: code,
                        moduleName: moduleCtrl.text.trim().isEmpty
                            ? 'General ECU'
                            : moduleCtrl.text.trim(),
                        status: dtcStatus,
                        note: noteCtrl.text.trim(),
                      ),
                    );
                  },
                  child: const Text('Add DTC'),
                ),
              ],
            );
          },
        );
      },
    );

    codeCtrl.dispose();
    moduleCtrl.dispose();
    noteCtrl.dispose();

    if (entry == null) return;
    final nextList = List<ObdDtcEntry>.from(widget.state.obdDtcs)..add(entry);
    widget.onChanged(
      widget.state.copyWith(
        obdZeroDtcs: false,
        obdDtcs: nextList,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
      children: <Widget>[
        Row(
          children: <Widget>[
            Expanded(
              child: Text(
                'Step 3 · Meters, Tyres & OBD',
                style: theme.textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
            FilledButton.tonal(
              onPressed: widget.onNextStep,
              child: const Text('Step 4 →'),
            ),
          ],
        ),
        const SizedBox(height: 12),
        SegmentedButton<int>(
          segments: const <ButtonSegment<int>>[
            ButtonSegment<int>(value: 0, label: Text('Paint (µm)')),
            ButtonSegment<int>(value: 1, label: Text('Tyres')),
            ButtonSegment<int>(value: 2, label: Text('Battery & OBD')),
          ],
          selected: <int>{_activeTab},
          onSelectionChanged: (sel) => setState(() => _activeTab = sel.first),
        ),
        const SizedBox(height: 14),
        if (_activeTab == 0) ..._buildPaintSection(theme),
        if (_activeTab == 1) ..._buildTyreSection(theme),
        if (_activeTab == 2) ..._buildBatteryObdSection(theme),
      ],
    );
  }

  List<Widget> _buildPaintSection(ThemeData theme) {
    return widget.state.paintReadings.map((panel) {
      final statusColor = switch (panel.status) {
        PaintStatus.factory => const Color(0xFF15803D),
        PaintStatus.thickPolish => const Color(0xFFB45309),
        PaintStatus.repaintAlert => const Color(0xFFB91C1C),
        PaintStatus.unmeasured => const Color(0xFF64748B),
      };
      return Card(
        margin: const EdgeInsets.only(bottom: 10),
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Row(
                children: <Widget>[
                  Expanded(
                    child: Text(
                      panel.panelLabel,
                      style: theme.textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  Text(
                    panel.meanUm != null
                        ? '${panel.meanUm!.toStringAsFixed(0)} µm · ${panel.status.label}'
                        : panel.status.label,
                    style: TextStyle(
                      color: statusColor,
                      fontWeight: FontWeight.w600,
                      fontSize: 12,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Row(
                children: <Widget>[
                  Expanded(
                    child: _NumberInput(
                      label: 'Top',
                      value: panel.topUm,
                      onChanged: (val) => _updatePaint(
                        panel.copyWith(topUm: val, clearTop: val == null),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: _NumberInput(
                      label: 'Mid',
                      value: panel.midUm,
                      onChanged: (val) => _updatePaint(
                        panel.copyWith(midUm: val, clearMid: val == null),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: _NumberInput(
                      label: 'Low',
                      value: panel.lowUm,
                      onChanged: (val) => _updatePaint(
                        panel.copyWith(lowUm: val, clearLow: val == null),
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      );
    }).toList();
  }

  List<Widget> _buildTyreSection(ThemeData theme) {
    return widget.state.tyreReadings.map((tyre) {
      return Card(
        margin: const EdgeInsets.only(bottom: 10),
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Row(
                children: <Widget>[
                  Expanded(
                    child: Text(
                      '${tyre.positionCode} · ${tyre.positionLabel}',
                      style: theme.textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  if (tyre.isFlagged)
                    const Text(
                      'ALERT',
                      style: TextStyle(
                        color: Color(0xFFDC2626),
                        fontWeight: FontWeight.w700,
                        fontSize: 12,
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 10),
              Row(
                children: <Widget>[
                  Expanded(
                    child: _NumberInput(
                      label: 'Inner mm',
                      value: tyre.innerMm,
                      onChanged: (val) => _updateTyre(
                        tyre.copyWith(innerMm: val, clearInner: val == null),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: _NumberInput(
                      label: 'Center mm',
                      value: tyre.centerMm,
                      onChanged: (val) => _updateTyre(
                        tyre.copyWith(centerMm: val, clearCenter: val == null),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: _NumberInput(
                      label: 'Outer mm',
                      value: tyre.outerMm,
                      onChanged: (val) => _updateTyre(
                        tyre.copyWith(outerMm: val, clearOuter: val == null),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Row(
                children: <Widget>[
                  Expanded(
                    child: TextFormField(
                      initialValue: tyre.dotCode,
                      decoration: const InputDecoration(
                        labelText: 'DOT Code',
                        border: OutlineInputBorder(),
                        isDense: true,
                      ),
                      onChanged: (val) =>
                          _updateTyre(tyre.copyWith(dotCode: val)),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: _NumberInput(
                      label: 'PSI',
                      value: tyre.pressurePsi,
                      onChanged: (val) => _updateTyre(
                        tyre.copyWith(
                          pressurePsi: val,
                          clearPressure: val == null,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              SegmentedButton<TyreSidewallCondition>(
                segments: TyreSidewallCondition.values
                    .map(
                      (cond) => ButtonSegment<TyreSidewallCondition>(
                        value: cond,
                        label: Text(cond.label),
                      ),
                    )
                    .toList(),
                selected: <TyreSidewallCondition>{tyre.sidewall},
                onSelectionChanged: (sel) =>
                    _updateTyre(tyre.copyWith(sidewall: sel.first)),
              ),
            ],
          ),
        ),
      );
    }).toList();
  }

  List<Widget> _buildBatteryObdSection(ThemeData theme) {
    return <Widget>[
      Card(
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Text(
                '12V Battery & Charging System',
                style: theme.textTheme.titleSmall?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 10),
              TextFormField(
                initialValue: widget.state.batteryRestingVolts.isNotEmpty
                    ? widget.state.batteryRestingVolts
                    : widget.state.baselineBatteryVolts,
                keyboardType:
                    const TextInputType.numberWithOptions(decimal: true),
                decoration: const InputDecoration(
                  labelText: 'Resting Voltage (V)',
                  border: OutlineInputBorder(),
                  isDense: true,
                ),
                onChanged: (v) => widget.onChanged(
                  widget.state.copyWith(batteryRestingVolts: v),
                ),
              ),
              const SizedBox(height: 10),
              Row(
                children: <Widget>[
                  Expanded(
                    child: TextFormField(
                      initialValue: widget.state.batterySohPct,
                      keyboardType:
                          const TextInputType.numberWithOptions(decimal: true),
                      decoration: const InputDecoration(
                        labelText: 'Load / SOH (%)',
                        border: OutlineInputBorder(),
                        isDense: true,
                      ),
                      onChanged: (v) => widget.onChanged(
                        widget.state.copyWith(batterySohPct: v),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: TextFormField(
                      initialValue: widget.state.chargingVolts,
                      keyboardType:
                          const TextInputType.numberWithOptions(decimal: true),
                      decoration: const InputDecoration(
                        labelText: 'Charging / DC-DC (V)',
                        border: OutlineInputBorder(),
                        isDense: true,
                      ),
                      onChanged: (v) => widget.onChanged(
                        widget.state.copyWith(chargingVolts: v),
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
      const SizedBox(height: 12),
      Card(
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Row(
                children: <Widget>[
                  Expanded(
                    child: Text(
                      'OBD2 Fault Code Scan (DTCs)',
                      style: theme.textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  FilledButton.tonalIcon(
                    onPressed: _showAddDtcDialog,
                    icon: const Icon(Icons.add, size: 18),
                    label: const Text('Add DTC'),
                  ),
                ],
              ),
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('0 DTCs Found (Clean ECU Scan)'),
                value: widget.state.obdZeroDtcs,
                onChanged: (clean) {
                  widget.onChanged(
                    widget.state.copyWith(
                      obdZeroDtcs: clean,
                      obdDtcs: clean ? const <ObdDtcEntry>[] : widget.state.obdDtcs,
                    ),
                  );
                },
              ),
              if (widget.state.obdDtcs.isNotEmpty)
                ...widget.state.obdDtcs.map(
                  (dtc) => ListTile(
                    dense: true,
                    contentPadding: EdgeInsets.zero,
                    title: Text('${dtc.code} · ${dtc.moduleName} (${dtc.status})'),
                    subtitle: dtc.note.isNotEmpty ? Text(dtc.note) : null,
                    trailing: IconButton(
                      icon: const Icon(Icons.delete_outline, size: 18),
                      onPressed: () {
                        final next = widget.state.obdDtcs
                            .where((item) => item.id != dtc.id)
                            .toList();
                        widget.onChanged(
                          widget.state.copyWith(
                            obdDtcs: next,
                            obdZeroDtcs: next.isEmpty,
                          ),
                        );
                      },
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    ];
  }
}

class _NumberInput extends StatefulWidget {
  const _NumberInput({
    required this.label,
    required this.value,
    required this.onChanged,
  });

  final String label;
  final double? value;
  final ValueChanged<double?> onChanged;

  @override
  State<_NumberInput> createState() => _NumberInputState();
}

class _NumberInputState extends State<_NumberInput> {
  late final TextEditingController _controller;

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController(
      text: widget.value != null ? _fmt(widget.value!) : '',
    );
  }

  String _fmt(double v) =>
      v == v.roundToDouble() ? v.toInt().toString() : v.toString();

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
        if (trimmed.isEmpty) {
          widget.onChanged(null);
        } else {
          widget.onChanged(double.tryParse(trimmed));
        }
      },
    );
  }
}
