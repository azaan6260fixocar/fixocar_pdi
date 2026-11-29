import 'dart:async';
import 'dart:math' as math;
import 'dart:ui' show FontFeature;

import 'package:flutter/material.dart';

import '../models/pdi_models.dart';

class Step4RoadTrialScreen extends StatefulWidget {
  const Step4RoadTrialScreen({
    super.key,
    required this.state,
    required this.onChanged,
    required this.onNextStep,
  });

  final PdiInspectionState state;
  final ValueChanged<PdiInspectionState> onChanged;
  final VoidCallback onNextStep;

  @override
  State<Step4RoadTrialScreen> createState() => _Step4RoadTrialScreenState();
}

class _Step4RoadTrialScreenState extends State<Step4RoadTrialScreen> {
  Timer? _timer;
  bool _isRecording = false;
  bool _isPaused = false;
  int _elapsedTenths = 0;
  double? _highlightedTimestampSec;
  final math.Random _rng = math.Random();
  List<double> _bars = List<double>.filled(16, 0.15);

  @override
  void initState() {
    super.initState();
    _elapsedTenths = widget.state.roadTrialDurationSec * 10;
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  void _startOrResume() {
    setState(() {
      _isRecording = true;
      _isPaused = false;
    });
    _timer?.cancel();
    _timer = Timer.periodic(const Duration(milliseconds: 100), (_) {
      setState(() {
        _elapsedTenths += 1;
        _bars = List<double>.generate(
          16,
          (_) => 0.18 + _rng.nextDouble() * 0.82,
        );
      });
    });
  }

  void _pause() {
    _timer?.cancel();
    setState(() {
      _isPaused = true;
      _bars = List<double>.filled(16, 0.15);
    });
  }

  void _stop() {
    _timer?.cancel();
    final totalSec = (_elapsedTenths / 10).round();
    setState(() {
      _isRecording = false;
      _isPaused = false;
      _bars = List<double>.filled(16, 0.15);
    });
    widget.onChanged(
      widget.state.copyWith(
        roadTrialDurationSec: totalSec,
        roadTrialAudioPath:
            'local://captures/${widget.state.sessionId}/road_trial_${DateTime.now().millisecondsSinceEpoch}.m4a',
      ),
    );
  }

  void _tagAcousticEvent(String label) {
    final ts = _elapsedTenths / 10.0;
    final event = AcousticEvent(
      id: 'evt_${DateTime.now().millisecondsSinceEpoch}',
      timestampSeconds: ts,
      label: label,
    );
    final nextEvents = List<AcousticEvent>.from(widget.state.acousticEvents)
      ..add(event);
    widget.onChanged(
      widget.state.copyWith(
        acousticEvents: nextEvents,
        roadTrialDurationSec: (_elapsedTenths / 10).round(),
      ),
    );
  }

  String _formatClock(double seconds) {
    final mins = (seconds ~/ 60).toString().padLeft(2, '0');
    final secs = (seconds % 60).floor().toString().padLeft(2, '0');
    final tenths = ((seconds * 10).floor() % 10).toString();
    return '$mins:$secs.$tenths';
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final elapsedSeconds = _elapsedTenths / 10.0;

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
      children: <Widget>[
        Row(
          children: <Widget>[
            Expanded(
              child: Text(
                'Step 4 · Road Trial Audio & Markers',
                style: theme.textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
            FilledButton.tonal(
              onPressed: widget.onNextStep,
              child: const Text('Report →'),
            ),
          ],
        ),
        const SizedBox(height: 12),

        // Driving Prompts Banner
        Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Text(
                  'Road Trial Driving Prompts',
                  style: theme.textTheme.titleSmall?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: PdiInspectionState.drivingPromptLabels.entries
                      .map((entry) {
                    final done =
                        widget.state.drivingPrompts[entry.key] ?? false;
                    return FilterChip(
                      selected: done,
                      label: Text(entry.value),
                      onSelected: (val) {
                        final next =
                            Map<String, bool>.from(widget.state.drivingPrompts);
                        next[entry.key] = val;
                        widget.onChanged(
                          widget.state.copyWith(drivingPrompts: next),
                        );
                      },
                    );
                  }).toList(),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),

        // Audio Recorder & Amplitude Meter
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              children: <Widget>[
                Text(
                  _formatClock(elapsedSeconds),
                  style: theme.textTheme.displaySmall?.copyWith(
                    fontWeight: FontWeight.w700,
                    fontFeatures: const <FontFeature>[
                      FontFeature.tabularFigures(),
                    ],
                  ),
                ),
                const SizedBox(height: 12),
                SizedBox(
                  height: 44,
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: _bars.map((amp) {
                      return AnimatedContainer(
                        duration: const Duration(milliseconds: 90),
                        width: 8,
                        height: 8 + (amp * 34),
                        decoration: BoxDecoration(
                          color: _isRecording && !_isPaused
                              ? const Color(0xFFDC2626)
                              : theme.colorScheme.outlineVariant,
                          borderRadius: BorderRadius.circular(4),
                        ),
                      );
                    }).toList(),
                  ),
                ),
                const SizedBox(height: 14),
                Wrap(
                  spacing: 10,
                  children: <Widget>[
                    FilledButton.icon(
                      onPressed:
                          (!_isRecording || _isPaused) ? _startOrResume : null,
                      icon: const Icon(Icons.mic),
                      label: Text(_isPaused ? 'Resume' : 'Record'),
                    ),
                    FilledButton.tonalIcon(
                      onPressed: (_isRecording && !_isPaused) ? _pause : null,
                      icon: const Icon(Icons.pause),
                      label: const Text('Pause'),
                    ),
                    OutlinedButton.icon(
                      onPressed: _isRecording ? _stop : null,
                      icon: const Icon(Icons.stop),
                      label: const Text('Stop & Save'),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),

        // One-Tap Acoustic Event Tag Buttons
        Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Text(
                  'One-Tap Acoustic Anomaly Tags',
                  style: theme.textTheme.titleSmall?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 10),
                ...PdiInspectionState.acousticTagPresets.map(
                  (label) => Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: FilledButton.tonalIcon(
                      onPressed: () => _tagAcousticEvent(label),
                      icon: const Icon(Icons.flag_outlined),
                      label: Align(
                        alignment: Alignment.centerLeft,
                        child: Text(label),
                      ),
                      style: FilledButton.styleFrom(
                        minimumSize: const Size.fromHeight(46),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),

        // Live Event Timeline
        Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Text(
                  'Recorded Acoustic Timeline (${widget.state.acousticEvents.length})',
                  style: theme.textTheme.titleSmall?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
                if (_highlightedTimestampSec != null) ...<Widget>[
                  const SizedBox(height: 6),
                  Text(
                    'Playback marker jumped to ${_formatClock(_highlightedTimestampSec!)}',
                    style: theme.textTheme.bodySmall?.copyWith(
                      color: theme.colorScheme.primary,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
                const SizedBox(height: 8),
                if (widget.state.acousticEvents.isEmpty)
                  Text(
                    'No abnormal noises tagged yet. Tap any preset above while driving or reviewing.',
                    style: theme.textTheme.bodySmall?.copyWith(
                      color: theme.colorScheme.onSurfaceVariant,
                    ),
                  )
                else
                  ...widget.state.acousticEvents.map(
                    (evt) => ListTile(
                      dense: true,
                      contentPadding: EdgeInsets.zero,
                      leading: Chip(
                        label: Text(_formatClock(evt.timestampSeconds)),
                        visualDensity: VisualDensity.compact,
                      ),
                      title: Text(evt.label),
                      onTap: () => setState(
                        () => _highlightedTimestampSec = evt.timestampSeconds,
                      ),
                      trailing: IconButton(
                        icon: const Icon(Icons.delete_outline, size: 18),
                        onPressed: () {
                          final next = widget.state.acousticEvents
                              .where((e) => e.id != evt.id)
                              .toList();
                          widget.onChanged(
                            widget.state.copyWith(acousticEvents: next),
                          );
                        },
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
