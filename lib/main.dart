import 'package:flutter/material.dart';

import 'config/app_config.dart';
import 'models/pdi_models.dart';
import 'screens/step1_intake_screen.dart';
import 'screens/step2_panel_capture_screen.dart';
import 'screens/step3_meters_obd_screen.dart';
import 'screens/step4_road_trial_screen.dart';
import 'screens/step5_final_report_screen.dart';
import 'services/app_metadata_service.dart';
import 'services/supabase_pdi_service.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  if (AppConfig.hasSupabaseConfig) {
    try {
      await SupabasePdiService.initialize();
    } catch (_) {
      // Allow offline field inspections even if Supabase initialization fails.
    }
  }

  runApp(const BayCheckPdiApp());
}

class BayCheckPdiApp extends StatelessWidget {
  const BayCheckPdiApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'BayCheck PDI',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF0F172A),
          brightness: Brightness.light,
        ),
        scaffoldBackgroundColor: const Color(0xFFF8FAFC),
      ),
      home: const PdiWorkflowShell(),
    );
  }
}

class PdiWorkflowShell extends StatefulWidget {
  const PdiWorkflowShell({super.key});

  @override
  State<PdiWorkflowShell> createState() => _PdiWorkflowShellState();
}

class _PdiWorkflowShellState extends State<PdiWorkflowShell> {
  int _currentStep = 0;
  PdiInspectionState _state = PdiInspectionState.initial();
  AppBuildMetadata _metadata = AppBuildMetadata(
    appName: 'BayCheck PDI',
    packageName: 'com.baycheck.pdi',
    versionName: '1.0.0',
    versionCode: '1',
    environment: AppConfig.environment,
  );

  @override
  void initState() {
    super.initState();
    _loadMetadata();
  }

  Future<void> _loadMetadata() async {
    try {
      final loaded = await AppMetadataService.load();
      if (mounted) {
        setState(() => _metadata = loaded);
      }
    } catch (_) {
      // Keep fallback build metadata.
    }
  }

  void _quickFillSampleData() {
    setState(() {
      _state = _state.copyWith(
        customerName: 'Aarav Mehta',
        whatsappNumber: '+91 98201 44120',
        dealershipLocation: 'Apex Motors Yard · Bay 4',
        make: 'Hyundai',
        model: 'Creta EV',
        variant: 'Excellence LR',
        color: 'Abyss Black',
        odometerKm: '18',
        vin: 'MALBM51BLPM094821',
        powertrain: PowertrainType.ev,
        vinPhotoPath: 'local://captures/${_state.sessionId}/vin_sample.jpg',
        toolChecks: <String, bool>{
          for (final key in PdiInspectionState.toolLabels.keys) key: true,
        },
        baselineBatteryVolts: '12.62',
        batteryRestingVolts: '12.62',
        batterySohPct: '98',
        chargingVolts: '14.2',
        panels: PdiInspectionState.relabelPanelsForPowertrain(
          _state.panels,
          PowertrainType.ev,
        ),
      );
    });
  }

  void _openTechnicianProfileSheet() {
    showModalBottomSheet<void>(
      context: context,
      builder: (ctx) {
        final theme = Theme.of(ctx);
        return Padding(
          padding: const EdgeInsets.fromLTRB(20, 20, 20, 28),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Row(
                children: <Widget>[
                  const CircleAvatar(child: Icon(Icons.engineering)),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        Text(
                          'Technician Profile & Build Info',
                          style: theme.textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        Text(
                          _metadata.packageName,
                          style: theme.textTheme.bodySmall,
                        ),
                      ],
                    ),
                  ),
                  Chip(label: Text(_metadata.environment.badgeLabel)),
                ],
              ),
              const Divider(height: 24),
              _MetaRow(label: 'App Build', value: 'v${_metadata.fullVersion}'),
              _MetaRow(label: 'Environment', value: _metadata.environment.name),
              _MetaRow(
                label: 'Supabase Sync',
                value: AppConfig.hasSupabaseConfig
                    ? 'Configured (--dart-define)'
                    : 'Offline / Not Configured',
              ),
              _MetaRow(label: 'Active Session', value: _state.sessionId),
            ],
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final screens = <Widget>[
      Step1IntakeScreen(
        state: _state,
        onChanged: (next) => setState(() => _state = next),
        onQuickFillSample: _quickFillSampleData,
        onProceed: () => setState(() => _currentStep = 1),
      ),
      Step2PanelCaptureScreen(
        state: _state,
        onChanged: (next) => setState(() => _state = next),
        onNextStep: () => setState(() => _currentStep = 2),
      ),
      Step3MetersObdScreen(
        state: _state,
        onChanged: (next) => setState(() => _state = next),
        onNextStep: () => setState(() => _currentStep = 3),
      ),
      Step4RoadTrialScreen(
        state: _state,
        onChanged: (next) => setState(() => _state = next),
        onNextStep: () => setState(() => _currentStep = 4),
      ),
      Step5FinalReportScreen(
        state: _state,
        metadata: _metadata,
      ),
    ];

    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: <Widget>[
            const Text(
              'BayCheck PDI',
              style: TextStyle(fontWeight: FontWeight.w800),
            ),
            const SizedBox(width: 8),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
              decoration: BoxDecoration(
                color: const Color(0xFFE2E8F0),
                borderRadius: BorderRadius.circular(4),
              ),
              child: Text(
                _metadata.environment.badgeLabel,
                style: const TextStyle(
                  fontSize: 10,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ],
        ),
        actions: <Widget>[
          IconButton(
            tooltip: 'Technician Profile & Build Info',
            icon: const Icon(Icons.verified_user_outlined),
            onPressed: _openTechnicianProfileSheet,
          ),
        ],
      ),
      body: screens[_currentStep],
      bottomNavigationBar: NavigationBar(
        selectedIndex: _currentStep,
        onDestinationSelected: (idx) {
          if (idx > 0 && !_state.isStep1Complete) {
            ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(
                content: Text(
                  'Complete Step 1 intake & tools (or tap Quick Fill) first.',
                ),
              ),
            );
            return;
          }
          setState(() => _currentStep = idx);
        },
        destinations: const <NavigationDestination>[
          NavigationDestination(
            icon: Icon(Icons.assignment_outlined),
            label: 'Intake',
          ),
          NavigationDestination(
            icon: Icon(Icons.directions_car_outlined),
            label: 'Panels',
          ),
          NavigationDestination(
            icon: Icon(Icons.speed_outlined),
            label: 'Meters',
          ),
          NavigationDestination(
            icon: Icon(Icons.graphic_eq),
            label: 'Road',
          ),
          NavigationDestination(
            icon: Icon(Icons.fact_check_outlined),
            label: 'Report',
          ),
        ],
      ),
    );
  }
}

class _MetaRow extends StatelessWidget {
  const _MetaRow({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        children: <Widget>[
          SizedBox(
            width: 120,
            child: Text(
              label,
              style: const TextStyle(fontWeight: FontWeight.w600),
            ),
          ),
          Expanded(child: Text(value)),
        ],
      ),
    );
  }
}
