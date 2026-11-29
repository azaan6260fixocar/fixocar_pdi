import 'package:flutter/material.dart';

import 'config/app_config.dart';
import 'models/pdi_models.dart';
import 'screens/allotted_pdi_list_screen.dart';
import 'screens/step1_intake_screen.dart';
import 'screens/step2_panel_capture_screen.dart';
import 'screens/step3_meters_obd_screen.dart';
import 'screens/step4_road_trial_screen.dart';
import 'screens/step5_final_report_screen.dart';
import 'screens/technician_login_screen.dart';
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
  TechnicianAccount? _technician;
  String? _activePdiId;
  int _currentStep = 0;

  List<PdiRequestRecord> _requests = PdiRequestRecord.defaultAllottedRequests();
  final Map<String, PdiInspectionState> _drafts = <String, PdiInspectionState>{};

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

  Future<void> _handleLoginSuccess(TechnicianAccount account) async {
    setState(() {
      _technician = account;
      _activePdiId = null;
      _currentStep = 0;
    });

    if (account.isCloudAuthenticated && AppConfig.hasSupabaseConfig) {
      try {
        final rows = await SupabasePdiService().fetchAllottedRequestsRaw(
          technicianEmail: account.email,
        );
        if (mounted && rows.isNotEmpty) {
          setState(() {
            _requests = rows.map(PdiRequestRecord.fromSupabaseRow).toList();
          });
        }
      } catch (_) {
        // Retain default allotted dispatch list when offline or table not yet seeded.
      }
    }
  }

  Future<void> _handleSignOut() async {
    if (_technician?.isCloudAuthenticated == true &&
        AppConfig.hasSupabaseConfig) {
      try {
        await SupabasePdiService().signOutTechnician();
      } catch (_) {
        // Proceed with local sign-out.
      }
    }
    if (!mounted) return;
    setState(() {
      _technician = null;
      _activePdiId = null;
      _currentStep = 0;
    });
  }

  void _openPdiRequest(PdiRequestRecord request) {
    final existingDraft = _drafts[request.pdiId];
    final state = existingDraft ?? PdiInspectionState.fromRequest(request);
    _drafts[request.pdiId] = state;

    setState(() {
      _activePdiId = request.pdiId;
      _currentStep = request.status == PdiRequestStatus.completed ? 4 : 0;
      if (request.status == PdiRequestStatus.assigned) {
        _requests = _requests
            .map(
              (r) => r.pdiId == request.pdiId
                  ? r.copyWith(status: PdiRequestStatus.inProgress)
                  : r,
            )
            .toList();
      }
    });
  }

  void _createAndOpenRequest(PdiRequestRecord created) {
    setState(() {
      _requests = <PdiRequestRecord>[created, ..._requests];
    });
    _openPdiRequest(created);
  }

  void _updateActiveState(PdiInspectionState next) {
    final pdiId = _activePdiId;
    if (pdiId == null) return;
    setState(() {
      _drafts[pdiId] = next;
      _requests = _requests.map((r) {
        if (r.pdiId != pdiId) return r;
        return r.copyWith(
          powertrain: next.powertrain,
          customer: CustomerRecord(
            customerId: next.customerId,
            name: next.customerName,
            email: next.customerEmail,
            phone: next.whatsappNumber,
          ),
        );
      }).toList();
    });
  }

  void _goToStep(int stepIdx) {
    final pdiId = _activePdiId;
    setState(() {
      _currentStep = stepIdx;
      if (stepIdx == 4 && pdiId != null) {
        _requests = _requests
            .map(
              (r) => r.pdiId == pdiId
                  ? r.copyWith(status: PdiRequestStatus.completed)
                  : r,
            )
            .toList();
      }
    });
  }

  void _quickFillSampleData(PdiInspectionState activeState) {
    _updateActiveState(
      activeState.copyWith(
        customerName: activeState.customerName.isEmpty
            ? 'Aarav Mehta'
            : activeState.customerName,
        customerEmail: activeState.customerEmail.isEmpty
            ? 'aarav.mehta@example.com'
            : activeState.customerEmail,
        whatsappNumber: activeState.whatsappNumber.isEmpty
            ? '+91 98201 44120'
            : activeState.whatsappNumber,
        dealershipLocation: activeState.dealershipLocation.isEmpty
            ? 'Apex Motors Yard · Bay 4'
            : activeState.dealershipLocation,
        make: activeState.make.isEmpty ? 'Hyundai' : activeState.make,
        model: activeState.model.isEmpty ? 'Creta EV' : activeState.model,
        variant: activeState.variant.isEmpty
            ? 'Excellence LR'
            : activeState.variant,
        color: activeState.color.isEmpty ? 'Abyss Black' : activeState.color,
        odometerKm:
            activeState.odometerKm.isEmpty ? '18' : activeState.odometerKm,
        vin: activeState.vin.isEmpty ? 'MALBM51BLPM094821' : activeState.vin,
        vinPhotoPath: activeState.vinPhotoPath ??
            'local://captures/${activeState.sessionId}/vin_sample.jpg',
        toolChecks: <String, bool>{
          for (final key in PdiInspectionState.toolLabels.keys) key: true,
        },
        baselineBatteryVolts: '12.62',
        batteryRestingVolts: '12.62',
        batterySohPct: '98',
        chargingVolts: '14.2',
        panels: PdiInspectionState.relabelPanelsForPowertrain(
          activeState.panels,
          activeState.powertrain,
        ),
      ),
    );
  }

  void _openTechnicianProfileSheet() {
    final tech = _technician;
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
                          tech?.name ?? 'Technician Profile & Build Info',
                          style: theme.textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        Text(
                          tech != null
                              ? '${tech.technicianId} · ${tech.email}'
                              : _metadata.packageName,
                          style: theme.textTheme.bodySmall,
                        ),
                      ],
                    ),
                  ),
                  Chip(label: Text(_metadata.environment.badgeLabel)),
                ],
              ),
              const Divider(height: 24),
              if (tech != null)
                _MetaRow(label: 'Assigned Zone', value: tech.bayZone),
              _MetaRow(label: 'App Build', value: 'v${_metadata.fullVersion}'),
              _MetaRow(label: 'Environment', value: _metadata.environment.name),
              _MetaRow(
                label: 'Supabase Sync',
                value: AppConfig.hasSupabaseConfig
                    ? 'Configured (--dart-define)'
                    : 'Offline / Not Configured',
              ),
              if (_activePdiId != null)
                _MetaRow(label: 'Active PDI ID', value: _activePdiId!),
            ],
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    // Stage 1: Home Page -> Technician Login
    if (_technician == null) {
      return TechnicianLoginScreen(
        metadata: _metadata,
        onLoginSuccess: _handleLoginSuccess,
      );
    }

    // Stage 2: Signed-in Technician -> Allotted PDI Request Queue
    final activePdiId = _activePdiId;
    if (activePdiId == null || !_drafts.containsKey(activePdiId)) {
      return AllottedPdiListScreen(
        technician: _technician!,
        metadata: _metadata,
        requests: _requests,
        onSelectRequest: _openPdiRequest,
        onCreateRequest: _createAndOpenRequest,
        onSignOut: _handleSignOut,
        onOpenProfile: _openTechnicianProfileSheet,
      );
    }

    // Stage 3: Active 5-Step PDI Inspection
    final activeState = _drafts[activePdiId]!;
    final screens = <Widget>[
      Step1IntakeScreen(
        state: activeState,
        onChanged: _updateActiveState,
        onQuickFillSample: () => _quickFillSampleData(activeState),
        onProceed: () => _goToStep(1),
      ),
      Step2PanelCaptureScreen(
        state: activeState,
        onChanged: _updateActiveState,
        onNextStep: () => _goToStep(2),
      ),
      Step3MetersObdScreen(
        state: activeState,
        onChanged: _updateActiveState,
        onNextStep: () => _goToStep(3),
      ),
      Step4RoadTrialScreen(
        state: activeState,
        onChanged: _updateActiveState,
        onNextStep: () => _goToStep(4),
      ),
      Step5FinalReportScreen(
        state: activeState,
        metadata: _metadata,
      ),
    ];

    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          tooltip: 'Back to Allotted Queue',
          icon: const Icon(Icons.arrow_back),
          onPressed: () => setState(() => _activePdiId = null),
        ),
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Row(
              children: <Widget>[
                Text(
                  activeState.pdiId,
                  style: const TextStyle(
                    fontWeight: FontWeight.w800,
                    fontSize: 16,
                  ),
                ),
                const SizedBox(width: 6),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 6,
                    vertical: 2,
                  ),
                  decoration: BoxDecoration(
                    color: activeState.powertrain == PowertrainType.ev
                        ? const Color(0xFFD1FAE5)
                        : const Color(0xFFFEF3C7),
                    borderRadius: BorderRadius.circular(4),
                  ),
                  child: Text(
                    activeState.powertrain.code,
                    style: TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w800,
                      color: activeState.powertrain == PowertrainType.ev
                          ? const Color(0xFF065F46)
                          : const Color(0xFF92400E),
                    ),
                  ),
                ),
              ],
            ),
            Text(
              '${activeState.customerId} · ${activeState.customerName}',
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: Theme.of(context).colorScheme.onSurfaceVariant,
                  ),
              overflow: TextOverflow.ellipsis,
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
          if (idx > 0 && !activeState.isStep1Complete) {
            ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(
                content: Text(
                  'Complete Step 1 intake, VIN photo & tools (or tap Quick Fill) first.',
                ),
              ),
            );
            return;
          }
          _goToStep(idx);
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
