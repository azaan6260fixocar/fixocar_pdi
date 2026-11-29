import 'package:flutter/material.dart';

import '../models/pdi_models.dart';

class Step1IntakeScreen extends StatelessWidget {
  const Step1IntakeScreen({
    super.key,
    required this.state,
    required this.onChanged,
    required this.onQuickFillSample,
    required this.onProceed,
  });

  final PdiInspectionState state;
  final ValueChanged<PdiInspectionState> onChanged;
  final VoidCallback onQuickFillSample;
  final VoidCallback onProceed;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isEv = state.powertrain == PowertrainType.ev;
    final baseline = state.parsedBaselineVolts;
    final batteryHint = baseline == null
        ? 'Healthy resting 12V range: ~12.4V – 12.7V'
        : (baseline >= 12.4 && baseline <= 12.8
            ? 'Healthy resting 12V baseline (${baseline.toStringAsFixed(2)}V)'
            : 'Outside ideal resting window (12.4V–12.7V) — inspect battery charge');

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
                    'Step 1 · Vehicle Intake & Tool Readiness',
                    style: theme.textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    'Capture customer details, VIN plate photo, and confirm calibrated instruments.',
                    style: theme.textTheme.bodySmall?.copyWith(
                      color: theme.colorScheme.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
            TextButton.icon(
              onPressed: onQuickFillSample,
              icon: const Icon(Icons.flash_on, size: 18),
              label: const Text('Quick Fill'),
            ),
          ],
        ),
        const SizedBox(height: 16),

        // Section 1: Customer & Vehicle Intake
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Text(
                  'Customer & Vehicle Details',
                  style: theme.textTheme.titleSmall?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 12),
                _SyncedField(
                  label: 'Customer Name *',
                  value: state.customerName,
                  onChanged: (v) => onChanged(state.copyWith(customerName: v)),
                ),
                const SizedBox(height: 10),
                _SyncedField(
                  label: 'WhatsApp Number *',
                  value: state.whatsappNumber,
                  keyboardType: TextInputType.phone,
                  onChanged: (v) =>
                      onChanged(state.copyWith(whatsappNumber: v)),
                ),
                const SizedBox(height: 10),
                _SyncedField(
                  label: 'Inspection Location / Dealership *',
                  value: state.dealershipLocation,
                  onChanged: (v) =>
                      onChanged(state.copyWith(dealershipLocation: v)),
                ),
                const SizedBox(height: 10),
                Row(
                  children: <Widget>[
                    Expanded(
                      child: _SyncedField(
                        label: 'Make *',
                        value: state.make,
                        onChanged: (v) => onChanged(state.copyWith(make: v)),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: _SyncedField(
                        label: 'Model *',
                        value: state.model,
                        onChanged: (v) => onChanged(state.copyWith(model: v)),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Row(
                  children: <Widget>[
                    Expanded(
                      child: _SyncedField(
                        label: 'Variant *',
                        value: state.variant,
                        onChanged: (v) => onChanged(state.copyWith(variant: v)),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: _SyncedField(
                        label: 'Color *',
                        value: state.color,
                        onChanged: (v) => onChanged(state.copyWith(color: v)),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Row(
                  children: <Widget>[
                    Expanded(
                      child: _SyncedField(
                        label: 'Odometer (km) *',
                        value: state.odometerKm,
                        keyboardType: TextInputType.number,
                        onChanged: (v) =>
                            onChanged(state.copyWith(odometerKm: v)),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      flex: 2,
                      child: _SyncedField(
                        label: 'VIN / Chassis Number *',
                        value: state.vin,
                        onChanged: (v) => onChanged(state.copyWith(vin: v)),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                Text(
                  'Powertrain Architecture',
                  style: theme.textTheme.labelLarge,
                ),
                const SizedBox(height: 8),
                SegmentedButton<PowertrainType>(
                  segments: PowertrainType.values
                      .map(
                        (pt) => ButtonSegment<PowertrainType>(
                          value: pt,
                          label: Text(pt.code),
                        ),
                      )
                      .toList(),
                  selected: <PowertrainType>{state.powertrain},
                  onSelectionChanged: (selection) {
                    final next = selection.first;
                    onChanged(
                      state.copyWith(
                        powertrain: next,
                        panels: PdiInspectionState.relabelPanelsForPowertrain(
                          state.panels,
                          next,
                        ),
                      ),
                    );
                  },
                ),
                const SizedBox(height: 12),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: isEv
                        ? const Color(0xFFECFDF5)
                        : const Color(0xFFFFFBEB),
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(
                      color: isEv
                          ? const Color(0xFF10B981)
                          : const Color(0xFFF59E0B),
                    ),
                  ),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Icon(
                        isEv ? Icons.electric_bolt : Icons.engineering,
                        color: isEv
                            ? const Color(0xFF047857)
                            : const Color(0xFFB45309),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: <Widget>[
                            Text(
                              isEv
                                  ? 'EV High-Voltage Protocol Active'
                                  : '${state.powertrain.code} Mechanical Protocol Active',
                              style: theme.textTheme.labelLarge?.copyWith(
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              isEv
                                  ? 'Includes underbody HV battery skid plate check, CCS2 charging port seal, and orange HV loom routing.'
                                  : 'Includes engine bay fluid levels, belt & hose clamps, and clutch / AMT actuator seepage checks.',
                              style: theme.textTheme.bodySmall,
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),

        // VIN / Odometer Photo Capture Card
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Row(
                  children: <Widget>[
                    const Icon(Icons.photo_camera_outlined),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        'VIN Plate & Odometer Proof Photo *',
                        style: theme.textTheme.titleSmall?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    if (state.vinPhotoPath != null)
                      const Chip(
                        label: Text('Attached'),
                        visualDensity: VisualDensity.compact,
                      ),
                  ],
                ),
                const SizedBox(height: 10),
                if (state.vinPhotoPath != null)
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: theme.colorScheme.surfaceContainerHighest,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Row(
                      children: <Widget>[
                        const Icon(Icons.verified, color: Color(0xFF059669)),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            state.vinPhotoPath!,
                            style: theme.textTheme.bodySmall,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                      ],
                    ),
                  )
                else
                  Text(
                    'Attach a local photo of the stamped chassis VIN and live odometer readout before starting panel capture.',
                    style: theme.textTheme.bodySmall?.copyWith(
                      color: theme.colorScheme.onSurfaceVariant,
                    ),
                  ),
                const SizedBox(height: 12),
                FilledButton.tonalIcon(
                  onPressed: () {
                    final stamp = DateTime.now().millisecondsSinceEpoch;
                    onChanged(
                      state.copyWith(
                        vinPhotoPath:
                            'local://captures/${state.sessionId}/vin_odometer_$stamp.jpg',
                      ),
                    );
                  },
                  icon: const Icon(Icons.camera_alt),
                  label: Text(
                    state.vinPhotoPath == null
                        ? 'Capture VIN & Odometer Photo'
                        : 'Retake VIN & Odometer Photo',
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),

        // Tool Readiness & Baseline Voltage
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Text(
                  'Tool Readiness & 12V Baseline Check',
                  style: theme.textTheme.titleSmall?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 6),
                ...PdiInspectionState.toolLabels.entries.map((entry) {
                  final checked = state.toolChecks[entry.key] ?? false;
                  return CheckboxListTile(
                    dense: true,
                    contentPadding: EdgeInsets.zero,
                    value: checked,
                    title: Text(entry.value),
                    onChanged: (val) {
                      final next = Map<String, bool>.from(state.toolChecks);
                      next[entry.key] = val ?? false;
                      onChanged(state.copyWith(toolChecks: next));
                    },
                  );
                }),
                const SizedBox(height: 8),
                _SyncedField(
                  label: 'Baseline 12V Battery Resting Voltage (V) *',
                  value: state.baselineBatteryVolts,
                  keyboardType:
                      const TextInputType.numberWithOptions(decimal: true),
                  helperText: batteryHint,
                  onChanged: (v) =>
                      onChanged(state.copyWith(baselineBatteryVolts: v)),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),

        FilledButton.icon(
          onPressed: state.isStep1Complete ? onProceed : null,
          icon: const Icon(Icons.arrow_forward),
          label: const Text('Proceed to Panel Capture (22 Panels)'),
          style: FilledButton.styleFrom(
            minimumSize: const Size.fromHeight(50),
          ),
        ),
        if (!state.isStep1Complete) ...<Widget>[
          const SizedBox(height: 8),
          Text(
            'Complete all required vehicle fields, attach the VIN/odometer photo, confirm all 5 diagnostic tools, and enter 12V baseline voltage to continue.',
            style: theme.textTheme.bodySmall?.copyWith(
              color: theme.colorScheme.error,
            ),
            textAlign: TextAlign.center,
          ),
        ],
      ],
    );
  }
}

class _SyncedField extends StatefulWidget {
  const _SyncedField({
    required this.label,
    required this.value,
    required this.onChanged,
    this.keyboardType,
    this.helperText,
  });

  final String label;
  final String value;
  final ValueChanged<String> onChanged;
  final TextInputType? keyboardType;
  final String? helperText;

  @override
  State<_SyncedField> createState() => _SyncedFieldState();
}

class _SyncedFieldState extends State<_SyncedField> {
  late final TextEditingController _controller;

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController(text: widget.value);
  }

  @override
  void didUpdateWidget(covariant _SyncedField oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.value != _controller.text) {
      _controller.value = TextEditingValue(
        text: widget.value,
        selection: TextSelection.collapsed(offset: widget.value.length),
      );
    }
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
      keyboardType: widget.keyboardType,
      decoration: InputDecoration(
        labelText: widget.label,
        helperText: widget.helperText,
        border: const OutlineInputBorder(),
        isDense: true,
      ),
      onChanged: widget.onChanged,
    );
  }
}
