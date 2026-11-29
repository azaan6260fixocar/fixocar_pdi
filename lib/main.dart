import 'dart:async';

import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'config/app_config.dart';
import 'models/pdi_models.dart';
import 'screens/admin_console_screen.dart';
import 'screens/allotted_pdi_list_screen.dart';
import 'screens/customer_dashboard_screen.dart';
import 'screens/manager_dispatch_screen.dart';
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
  UserProfileRecord? _currentUser;
  String? _activePdiId;
  int _currentStep = 0;

  List<UserProfileRecord> _profiles = UserProfileRecord.defaultProfiles();
  List<CustomerVehicleRecord> _vehicles =
      CustomerVehicleRecord.defaultVehicles();
  List<PdiRequestRecord> _requests = PdiRequestRecord.defaultAllottedRequests();
  final List<CredentialAuditEvent> _audits = <CredentialAuditEvent>[];
  final Map<String, PdiInspectionState> _drafts =
      <String, PdiInspectionState>{};
  StreamSubscription<AuthState>? _authSub;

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
    _listenToSupabaseAuth();
  }

  @override
  void dispose() {
    _authSub?.cancel();
    super.dispose();
  }

  void _listenToSupabaseAuth() {
    if (!AppConfig.hasSupabaseConfig) return;
    try {
      _authSub = Supabase.instance.client.auth.onAuthStateChange.listen(
        (authState) async {
          if (authState.session == null) return;
          final row = await SupabasePdiService().fetchCurrentUserProfileRaw();
          if (!mounted) return;
          if (row != null) {
            final profile = UserProfileRecord.fromSupabaseRow(row);
            if (profile.isActive) {
              _handleAuthenticated(profile);
            }
          }
        },
      );
    } catch (_) {
      // Ignore when offline or Supabase not initialized.
    }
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

  Future<void> _handleAuthenticated(UserProfileRecord profile) async {
    setState(() {
      _currentUser = profile;
      _activePdiId = null;
      _currentStep = 0;
      if (!_profiles.any((p) => p.id == profile.id)) {
        _profiles = <UserProfileRecord>[profile, ..._profiles];
      }
    });

    if (profile.isCloudAuthenticated &&
        AppConfig.hasSupabaseConfig &&
        (profile.role == UserRole.inspector ||
            profile.role == UserRole.technician)) {
      try {
        final rows = await SupabasePdiService().fetchAllottedRequestsRaw(
          technicianEmail: profile.email,
        );
        if (mounted && rows.isNotEmpty) {
          setState(() {
            _requests = rows.map(PdiRequestRecord.fromSupabaseRow).toList();
          });
        }
      } catch (_) {
        // Keep seeded list when offline.
      }
    }
  }

  void _handleRegisterCustomer(UserProfileRecord profile) {
    setState(() {
      if (!_profiles.any(
        (p) => p.email.toLowerCase() == profile.email.toLowerCase(),
      )) {
        _profiles = <UserProfileRecord>[profile, ..._profiles];
      }
    });
  }

  Future<void> _handleSignOut() async {
    if (_currentUser?.isCloudAuthenticated == true &&
        AppConfig.hasSupabaseConfig) {
      try {
        await SupabasePdiService().signOutTechnician();
      } catch (_) {
        // Proceed with local sign-out.
      }
    }
    if (!mounted) return;
    setState(() {
      _currentUser = null;
      _activePdiId = null;
      _currentStep = 0;
    });
  }

  void _handleAddVehicle(CustomerVehicleRecord vehicle) {
    setState(() {
      _vehicles = <CustomerVehicleRecord>[vehicle, ..._vehicles];
    });
  }

  void _handleCustomerSubmitPdi(PdiRequestRecord request) {
    setState(() {
      _requests = <PdiRequestRecord>[request, ..._requests];
    });
  }

  void _handleAcceptRequest(String pdiId) {
    setState(() {
      _requests = _requests
          .map(
            (r) => r.pdiId == pdiId
                ? r.copyWith(
                    status: PdiRequestStatus.accepted,
                    acceptedByName: _currentUser?.fullName ?? 'Manager',
                  )
                : r,
          )
          .toList();
    });
  }

  void _handleRejectRequest(String pdiId, String reason) {
    setState(() {
      _requests = _requests
          .map(
            (r) => r.pdiId == pdiId
                ? r.copyWith(
                    status: PdiRequestStatus.rejected,
                    rejectionReason: reason,
                  )
                : r,
          )
          .toList();
    });
  }

  void _handleAllotInspector(String pdiId, UserProfileRecord inspector) {
    setState(() {
      _requests = _requests
          .map(
            (r) => r.pdiId == pdiId
                ? r.copyWith(
                    status: PdiRequestStatus.assigned,
                    assignedInspectorId: inspector.id,
                    assignedInspectorName: inspector.fullName,
                    assignedInspectorEmail: inspector.email,
                  )
                : r,
          )
          .toList();
    });
  }

  void _handleAdminCreateProfile(
    UserProfileRecord profile,
    String auditSummary,
  ) {
    setState(() {
      _profiles = <UserProfileRecord>[profile, ..._profiles];
      _audits.insert(
        0,
        CredentialAuditEvent(
          id: 'aud-${DateTime.now().millisecondsSinceEpoch}',
          targetName: profile.fullName,
          performedByName: _currentUser?.fullName ?? 'System Admin',
          summary: auditSummary,
          timestampLabel: 'Just now',
        ),
      );
    });
  }

  void _handleAdminUpdateProfile(
    UserProfileRecord updated,
    String auditSummary,
  ) {
    setState(() {
      _profiles =
          _profiles.map((p) => p.id == updated.id ? updated : p).toList();
      _audits.insert(
        0,
        CredentialAuditEvent(
          id: 'aud-${DateTime.now().millisecondsSinceEpoch}',
          targetName: updated.fullName,
          performedByName: _currentUser?.fullName ?? 'System Admin',
          summary: auditSummary,
          timestampLabel: 'Just now',
        ),
      );
    });
  }

  void _openPdiRequest(PdiRequestRecord request) {
    final existingDraft = _drafts[request.pdiId];
    final state = existingDraft ?? PdiInspectionState.fromRequest(request);
    _drafts[request.pdiId] = state;

    setState(() {
      _activePdiId = request.pdiId;
      _currentStep = request.status == PdiRequestStatus.completed ? 4 : 0;
      if (request.status == PdiRequestStatus.assigned &&
          _currentUser?.role != UserRole.customer) {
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
    final assigned = _currentUser != null
        ? created.copyWith(
            assignedInspectorId: _currentUser!.id,
            assignedInspectorName: _currentUser!.fullName,
            assignedInspectorEmail: _currentUser!.email,
          )
        : created;
    setState(() {
      _requests = <PdiRequestRecord>[assigned, ..._requests];
    });
    _openPdiRequest(assigned);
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
            userId: r.customer.userId,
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
      if (stepIdx == 4 &&
          pdiId != null &&
          _currentUser?.role != UserRole.customer) {
        final draft = _drafts[pdiId];
        final verdict = draft?.evaluateVerdict();
        _requests = _requests
            .map(
              (r) => r.pdiId == pdiId
                  ? r.copyWith(
                      status: PdiRequestStatus.completed,
                      healthScore: verdict?.healthScore,
                      verdictLabel: verdict?.verdictLabel,
                      completedAt: 'Completed just now',
                    )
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

  void _openProfileSheet() {
    final user = _currentUser;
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
              Text(
                user?.fullName ?? 'BayCheck Profile',
                style: theme.textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
              ),
              if (user != null)
                Text(
                  '${user.role.label} · ${user.displayCode} · ${user.email}',
                  style: theme.textTheme.bodySmall,
                ),
              const Divider(height: 24),
              _MetaRow(label: 'App Build', value: 'v${_metadata.fullVersion}'),
              _MetaRow(label: 'Environment', value: _metadata.environment.name),
              _MetaRow(
                label: 'Supabase Sync',
                value: AppConfig.hasSupabaseConfig
                    ? 'Configured (--dart-define)'
                    : 'Offline / Preview',
              ),
            ],
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final user = _currentUser;

    // Stage 1: Multi-Role Login / Customer Sign Up / Google Auth
    if (user == null) {
      return TechnicianLoginScreen(
        metadata: _metadata,
        profiles: _profiles,
        onAuthenticated: _handleAuthenticated,
        onRegisterCustomer: _handleRegisterCustomer,
      );
    }

    // Stage 2: Role-Specific Dashboards when no active inspection is open
    final activePdiId = _activePdiId;
    if (activePdiId == null || !_drafts.containsKey(activePdiId)) {
      switch (user.role) {
        case UserRole.customer:
          return CustomerDashboardScreen(
            currentUser: user,
            vehicles: _vehicles,
            requests: _requests,
            onAddVehicle: _handleAddVehicle,
            onSubmitPdiRequest: _handleCustomerSubmitPdi,
            onOpenCompletedReport: _openPdiRequest,
            onSignOut: _handleSignOut,
          );
        case UserRole.manager:
          return ManagerDispatchScreen(
            currentUser: user,
            requests: _requests,
            inspectors: _profiles,
            onAcceptRequest: _handleAcceptRequest,
            onRejectRequest: _handleRejectRequest,
            onAllotInspector: _handleAllotInspector,
            onSignOut: _handleSignOut,
          );
        case UserRole.admin:
          return AdminConsoleScreen(
            currentUser: user,
            profiles: _profiles,
            requests: _requests,
            audits: _audits,
            onCreateProfile: _handleAdminCreateProfile,
            onUpdateProfile: _handleAdminUpdateProfile,
            onLaunchInspection: _openPdiRequest,
            onSignOut: _handleSignOut,
          );
        case UserRole.inspector:
        case UserRole.technician:
          final mine = _requests
              .where(
                (r) =>
                    (r.status == PdiRequestStatus.assigned ||
                        r.status == PdiRequestStatus.inProgress ||
                        r.status == PdiRequestStatus.completed) &&
                    (r.assignedInspectorId == user.id ||
                        r.assignedInspectorEmail?.toLowerCase() ==
                            user.email.toLowerCase()),
              )
              .toList();
          final queue = mine.isNotEmpty
              ? mine
              : _requests
                  .where(
                    (r) =>
                        r.status == PdiRequestStatus.assigned ||
                        r.status == PdiRequestStatus.inProgress ||
                        r.status == PdiRequestStatus.completed,
                  )
                  .toList();
          return AllottedPdiListScreen(
            technician: user.toTechnicianAccount(),
            metadata: _metadata,
            requests: queue,
            onSelectRequest: _openPdiRequest,
            onCreateRequest: _createAndOpenRequest,
            onSignOut: _handleSignOut,
            onOpenProfile: _openProfileSheet,
          );
      }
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
          tooltip: 'Back to Dashboard',
          icon: const Icon(Icons.arrow_back),
          onPressed: () => setState(() => _activePdiId = null),
        ),
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Text(
              '${activeState.pdiId} · ${activeState.powertrain.code}',
              style: const TextStyle(
                fontWeight: FontWeight.w800,
                fontSize: 15.5,
              ),
            ),
            Text(
              '${activeState.customerId} · ${activeState.customerName}',
              style: Theme.of(context).textTheme.bodySmall,
              overflow: TextOverflow.ellipsis,
            ),
          ],
        ),
        actions: <Widget>[
          IconButton(
            tooltip: 'Profile & Build Info',
            icon: const Icon(Icons.verified_user_outlined),
            onPressed: _openProfileSheet,
          ),
        ],
      ),
      body: screens[_currentStep],
      bottomNavigationBar: user.role == UserRole.customer
          ? null
          : NavigationBar(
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
