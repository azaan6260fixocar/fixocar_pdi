import 'dart:convert';

import '../services/app_metadata_service.dart';
import '../services/supabase_pdi_service.dart';

enum PowertrainType {
  ice('ICE', 'ICE (Petrol / Diesel)'),
  amt('AMT', 'AMT / Automatic'),
  ev('EV', 'EV (High-Voltage)');

  const PowertrainType(this.code, this.label);
  final String code;
  final String label;

  static PowertrainType fromCode(String? raw) {
    switch (raw?.trim().toUpperCase()) {
      case 'EV':
        return PowertrainType.ev;
      case 'AMT':
        return PowertrainType.amt;
      default:
        return PowertrainType.ice;
    }
  }
}

enum UserRole {
  customer('customer', 'Customer'),
  inspector('inspector', 'Inspector'),
  technician('technician', 'Technician'),
  manager('manager', 'Dispatch Manager'),
  admin('admin', 'System Admin');

  const UserRole(this.dbValue, this.label);
  final String dbValue;
  final String label;

  static UserRole fromDb(String? raw) {
    switch (raw?.trim().toLowerCase()) {
      case 'inspector':
        return UserRole.inspector;
      case 'technician':
        return UserRole.technician;
      case 'manager':
        return UserRole.manager;
      case 'admin':
        return UserRole.admin;
      default:
        return UserRole.customer;
    }
  }
}

class UserProfileRecord {
  const UserProfileRecord({
    required this.id,
    required this.role,
    required this.fullName,
    required this.email,
    this.phone = '',
    this.customerCode,
    this.employeeCode,
    this.bayZone = '',
    this.department = '',
    this.authProvider = 'email',
    this.isActive = true,
    this.mustResetPassword = false,
    this.inviteStatus = 'active',
    this.isCloudAuthenticated = false,
  });

  final String id;
  final UserRole role;
  final String fullName;
  final String email;
  final String phone;
  final String? customerCode;
  final String? employeeCode;
  final String bayZone;
  final String department;
  final String authProvider; // 'email' | 'google'
  final bool isActive;
  final bool mustResetPassword;
  final String inviteStatus; // 'active' | 'invited' | 'reset_pending' | 'suspended'
  final bool isCloudAuthenticated;

  String get displayCode => employeeCode ?? customerCode ?? id;

  UserProfileRecord copyWith({
    UserRole? role,
    String? fullName,
    String? phone,
    String? customerCode,
    String? employeeCode,
    String? bayZone,
    String? department,
    bool? isActive,
    bool? mustResetPassword,
    String? inviteStatus,
    bool? isCloudAuthenticated,
  }) {
    return UserProfileRecord(
      id: id,
      role: role ?? this.role,
      fullName: fullName ?? this.fullName,
      email: email,
      phone: phone ?? this.phone,
      customerCode: customerCode ?? this.customerCode,
      employeeCode: employeeCode ?? this.employeeCode,
      bayZone: bayZone ?? this.bayZone,
      department: department ?? this.department,
      authProvider: authProvider,
      isActive: isActive ?? this.isActive,
      mustResetPassword: mustResetPassword ?? this.mustResetPassword,
      inviteStatus: inviteStatus ?? this.inviteStatus,
      isCloudAuthenticated: isCloudAuthenticated ?? this.isCloudAuthenticated,
    );
  }

  TechnicianAccount toTechnicianAccount() => TechnicianAccount(
        technicianId: employeeCode ?? id,
        name: fullName,
        email: email,
        bayZone: bayZone.isNotEmpty ? bayZone : 'Field Operations',
        isCloudAuthenticated: isCloudAuthenticated,
      );

  static String generateEmployeeCode(UserRole role) {
    final prefix = switch (role) {
      UserRole.admin => 'ADM',
      UserRole.manager => 'MGR',
      UserRole.inspector => 'INSP',
      UserRole.technician => 'TECH',
      UserRole.customer => 'CUST',
    };
    final tail = (DateTime.now().millisecondsSinceEpoch % 900 + 100).toString();
    return '$prefix-BLR-$tail';
  }

  static UserProfileRecord fromSupabaseRow(
    Map<String, dynamic> row, {
    bool isCloudAuthenticated = true,
  }) {
    return UserProfileRecord(
      id: (row['id'] as String?) ?? '',
      role: UserRole.fromDb(row['role'] as String?),
      fullName: (row['full_name'] as String?) ?? 'User',
      email: (row['email'] as String?) ?? '',
      phone: (row['phone'] as String?) ?? '',
      customerCode: row['customer_code'] as String?,
      employeeCode: row['employee_code'] as String?,
      bayZone: (row['bay_zone'] as String?) ?? '',
      department: (row['department'] as String?) ?? '',
      authProvider: (row['auth_provider'] as String?) ?? 'email',
      isActive: row['is_active'] != false,
      mustResetPassword: row['must_reset_password'] == true,
      inviteStatus: (row['invite_status'] as String?) ?? 'active',
      isCloudAuthenticated: isCloudAuthenticated,
    );
  }

  static List<UserProfileRecord> defaultProfiles() => const <UserProfileRecord>[
        UserProfileRecord(
          id: 'usr-cust-10482',
          role: UserRole.customer,
          customerCode: 'CUST-10482',
          fullName: 'Rohan Deshmukh',
          email: 'rohan.deshmukh@example.com',
          phone: '+91 98204 51732',
          authProvider: 'google',
        ),
        UserProfileRecord(
          id: 'usr-cust-10519',
          role: UserRole.customer,
          customerCode: 'CUST-10519',
          fullName: 'Ananya Kulkarni',
          email: 'ananya.kulkarni@example.com',
          phone: '+91 98451 62089',
          authProvider: 'email',
        ),
        UserProfileRecord(
          id: 'usr-insp-018',
          role: UserRole.inspector,
          employeeCode: 'INSP-BLR-018',
          fullName: 'Arjun Menon',
          email: 'arjun.menon@baycheckpdi.in',
          phone: '+91 98450 11204',
          bayZone: 'Bengaluru East · EV & Luxury Yards',
          department: 'Field Inspections',
        ),
        UserProfileRecord(
          id: 'usr-tech-024',
          role: UserRole.technician,
          employeeCode: 'TECH-BLR-024',
          fullName: 'Karthik Reddy',
          email: 'karthik.reddy@baycheckpdi.in',
          phone: '+91 97401 66390',
          bayZone: 'Hosur Road & Electronic City',
          department: 'Mechanical & Diagnostics',
        ),
        UserProfileRecord(
          id: 'usr-insp-031',
          role: UserRole.inspector,
          employeeCode: 'INSP-BLR-031',
          fullName: 'Sneha Patil',
          email: 'sneha.patil@baycheckpdi.in',
          phone: '+91 99801 44812',
          bayZone: 'Whitefield EV Hub',
          department: 'EV HV Certified',
          authProvider: 'google',
        ),
        UserProfileRecord(
          id: 'usr-mgr-004',
          role: UserRole.manager,
          employeeCode: 'MGR-BLR-004',
          fullName: 'Siddharth Rao',
          email: 'siddharth.rao@baycheckpdi.in',
          phone: '+91 98800 50211',
          bayZone: 'Bengaluru Metro Dispatch',
          department: 'Operations & Allotment',
        ),
        UserProfileRecord(
          id: 'usr-adm-001',
          role: UserRole.admin,
          employeeCode: 'ADM-HQ-001',
          fullName: 'Priya Nair',
          email: 'admin@baycheckpdi.in',
          phone: '+91 98450 00101',
          bayZone: 'Headquarters · All Regions',
          department: 'Platform Administration',
          authProvider: 'google',
        ),
      ];
}

class CustomerVehicleRecord {
  const CustomerVehicleRecord({
    required this.id,
    required this.ownerUserId,
    required this.customerCode,
    required this.make,
    required this.model,
    required this.variant,
    required this.color,
    required this.vin,
    required this.registrationNo,
    required this.odometerKm,
    required this.powertrain,
    required this.dealershipLocation,
  });

  final String id;
  final String ownerUserId;
  final String customerCode;
  final String make;
  final String model;
  final String variant;
  final String color;
  final String vin;
  final String registrationNo;
  final String odometerKm;
  final PowertrainType powertrain;
  final String dealershipLocation;

  static List<CustomerVehicleRecord> defaultVehicles() =>
      const <CustomerVehicleRecord>[
        CustomerVehicleRecord(
          id: 'veh-001',
          ownerUserId: 'usr-cust-10482',
          customerCode: 'CUST-10482',
          make: 'Tata',
          model: 'Nexon.ev',
          variant: 'Empowered+ LR',
          color: 'Pristine White Dual-Tone',
          vin: 'MAT627814PLB90214',
          registrationNo: 'New Delivery (Unregistered)',
          odometerKm: '19',
          powertrain: PowertrainType.ev,
          dealershipLocation: 'Tata EV Hub · Whitefield Stockyard Bay 3',
        ),
        CustomerVehicleRecord(
          id: 'veh-002',
          ownerUserId: 'usr-cust-10482',
          customerCode: 'CUST-10482',
          make: 'Honda',
          model: 'Elevate',
          variant: 'ZX CVT',
          color: 'Obsidian Blue Pearl',
          vin: 'MAKDG1850PN118402',
          registrationNo: 'KA-03-MX-8821',
          odometerKm: '22',
          powertrain: PowertrainType.amt,
          dealershipLocation: 'Dakshin Honda Stockyard · Lavelle Road',
        ),
        CustomerVehicleRecord(
          id: 'veh-003',
          ownerUserId: 'usr-cust-10519',
          customerCode: 'CUST-10519',
          make: 'Hyundai',
          model: 'Creta',
          variant: 'SX(O) 1.5 Petrol MT',
          color: 'Abyss Black Pearl',
          vin: 'MALC381CLRM441209',
          registrationNo: 'New Delivery (Unregistered)',
          odometerKm: '26',
          powertrain: PowertrainType.ice,
          dealershipLocation: 'Advaith Hyundai · Outer Ring Road Yard',
        ),
      ];
}

class CredentialAuditEvent {
  const CredentialAuditEvent({
    required this.id,
    required this.targetName,
    required this.performedByName,
    required this.summary,
    required this.timestampLabel,
  });

  final String id;
  final String targetName;
  final String performedByName;
  final String summary;
  final String timestampLabel;
}

class TechnicianAccount {
  const TechnicianAccount({
    required this.technicianId,
    required this.name,
    required this.email,
    required this.bayZone,
    this.isCloudAuthenticated = false,
  });

  final String technicianId;
  final String name;
  final String email;
  final String bayZone;
  final bool isCloudAuthenticated;
}

class CustomerRecord {
  const CustomerRecord({
    required this.customerId,
    required this.name,
    required this.email,
    required this.phone,
    this.userId,
  });

  final String customerId;
  final String? userId;
  final String name;
  final String email;
  final String phone;
}

enum PdiRequestStatus {
  requested('Requested'),
  accepted('Accepted'),
  assigned('Assigned'),
  inProgress('In Progress'),
  completed('Completed'),
  rejected('Rejected');

  const PdiRequestStatus(this.label);
  final String label;

  static PdiRequestStatus fromDb(String? raw) {
    switch (raw?.trim().toLowerCase()) {
      case 'requested':
        return PdiRequestStatus.requested;
      case 'accepted':
        return PdiRequestStatus.accepted;
      case 'in_progress':
      case 'in progress':
        return PdiRequestStatus.inProgress;
      case 'completed':
        return PdiRequestStatus.completed;
      case 'rejected':
        return PdiRequestStatus.rejected;
      default:
        return PdiRequestStatus.assigned;
    }
  }
}

class PdiRequestRecord {
  const PdiRequestRecord({
    required this.pdiId,
    required this.customer,
    required this.dealershipLocation,
    required this.make,
    required this.model,
    required this.variant,
    required this.color,
    required this.odometerKm,
    required this.vin,
    required this.powertrain,
    required this.scheduledSlot,
    this.status = PdiRequestStatus.assigned,
    this.priorityNote = '',
    this.assignedInspectorId,
    this.assignedInspectorName,
    this.assignedInspectorEmail,
    this.acceptedByName,
    this.rejectionReason,
    this.healthScore,
    this.verdictLabel,
    this.completedAt,
    this.reportHighlights = const <String>[],
  });

  final String pdiId;
  final CustomerRecord customer;
  final String dealershipLocation;
  final String make;
  final String model;
  final String variant;
  final String color;
  final String odometerKm;
  final String vin;
  final PowertrainType powertrain;
  final String scheduledSlot;
  final PdiRequestStatus status;
  final String priorityNote;
  final String? assignedInspectorId;
  final String? assignedInspectorName;
  final String? assignedInspectorEmail;
  final String? acceptedByName;
  final String? rejectionReason;
  final int? healthScore;
  final String? verdictLabel;
  final String? completedAt;
  final List<String> reportHighlights;

  PdiRequestRecord copyWith({
    CustomerRecord? customer,
    PdiRequestStatus? status,
    PowertrainType? powertrain,
    String? assignedInspectorId,
    String? assignedInspectorName,
    String? assignedInspectorEmail,
    String? acceptedByName,
    String? rejectionReason,
    int? healthScore,
    String? verdictLabel,
    String? completedAt,
    List<String>? reportHighlights,
  }) {
    return PdiRequestRecord(
      pdiId: pdiId,
      customer: customer ?? this.customer,
      dealershipLocation: dealershipLocation,
      make: make,
      model: model,
      variant: variant,
      color: color,
      odometerKm: odometerKm,
      vin: vin,
      powertrain: powertrain ?? this.powertrain,
      scheduledSlot: scheduledSlot,
      status: status ?? this.status,
      priorityNote: priorityNote,
      assignedInspectorId: assignedInspectorId ?? this.assignedInspectorId,
      assignedInspectorName:
          assignedInspectorName ?? this.assignedInspectorName,
      assignedInspectorEmail:
          assignedInspectorEmail ?? this.assignedInspectorEmail,
      acceptedByName: acceptedByName ?? this.acceptedByName,
      rejectionReason: rejectionReason ?? this.rejectionReason,
      healthScore: healthScore ?? this.healthScore,
      verdictLabel: verdictLabel ?? this.verdictLabel,
      completedAt: completedAt ?? this.completedAt,
      reportHighlights: reportHighlights ?? this.reportHighlights,
    );
  }

  static String generateUniquePdiId() {
    final now = DateTime.now();
    final tail = (now.millisecondsSinceEpoch % 10000).toString().padLeft(4, '0');
    return 'PDI-${now.year}-$tail';
  }

  static String generateUniqueCustomerId() {
    final now = DateTime.now();
    final tail =
        ((now.millisecondsSinceEpoch ~/ 7) % 100000).toString().padLeft(5, '0');
    return 'CUST-$tail';
  }

  static PdiRequestRecord fromSupabaseRow(Map<String, dynamic> row) {
    final custMap = row['pdi_customers'] is Map<String, dynamic>
        ? row['pdi_customers'] as Map<String, dynamic>
        : const <String, dynamic>{};
    return PdiRequestRecord(
      pdiId: (row['pdi_code'] as String?) ?? generateUniquePdiId(),
      customer: CustomerRecord(
        customerId:
            (custMap['customer_code'] as String?) ?? generateUniqueCustomerId(),
        userId: row['customer_user_id'] as String?,
        name: (custMap['full_name'] as String?) ?? 'Customer',
        email: (custMap['email'] as String?) ?? '',
        phone: (custMap['phone'] as String?) ?? '',
      ),
      dealershipLocation: (row['dealership_or_location'] as String?) ?? '',
      make: (row['vehicle_make'] as String?) ?? '',
      model: (row['vehicle_model'] as String?) ?? '',
      variant: (row['vehicle_variant'] as String?) ?? '',
      color: (row['vehicle_color'] as String?) ?? '',
      odometerKm: (row['odometer_km']?.toString()) ?? '0',
      vin: (row['vehicle_vin'] as String?) ?? '',
      powertrain: PowertrainType.fromCode(row['powertrain'] as String?),
      scheduledSlot: (row['scheduled_at'] as String?) ?? 'Today',
      status: PdiRequestStatus.fromDb(row['status'] as String?),
      priorityNote: (row['notes'] as String?) ?? '',
      assignedInspectorId: row['assigned_inspector_id'] as String?,
      assignedInspectorName: row['assigned_inspector_name'] as String?,
      assignedInspectorEmail: row['technician_email'] as String?,
      healthScore: row['health_score'] is int ? row['health_score'] as int : null,
      verdictLabel: row['verdict'] as String?,
    );
  }

  static List<PdiRequestRecord> defaultAllottedRequests() =>
      const <PdiRequestRecord>[
        PdiRequestRecord(
          pdiId: 'PDI-2026-4810',
          customer: CustomerRecord(
            customerId: 'CUST-10519',
            userId: 'usr-cust-10519',
            name: 'Ananya Kulkarni',
            email: 'ananya.kulkarni@example.com',
            phone: '+91 98451 62089',
          ),
          dealershipLocation: 'Advaith Hyundai · Outer Ring Road Yard',
          make: 'Hyundai',
          model: 'Creta',
          variant: 'SX(O) 1.5 Petrol MT',
          color: 'Abyss Black Pearl',
          odometerKm: '26',
          vin: 'MALC381CLRM441209',
          powertrain: PowertrainType.ice,
          scheduledSlot: 'Tomorrow · 11:00 AM',
          status: PdiRequestStatus.requested,
          priorityNote:
              'Customer requested extra check on dark pearl paint shade and clutch bite.',
        ),
        PdiRequestRecord(
          pdiId: 'PDI-2026-4809',
          customer: CustomerRecord(
            customerId: 'CUST-10495',
            name: 'Vikramaditya Nair',
            email: 'vikram.nair@example.com',
            phone: '+91 99001 61844',
          ),
          dealershipLocation: 'Nexa Stockyard · Electronic City Phase 2',
          make: 'Maruti Suzuki',
          model: 'Fronx',
          variant: 'Alpha 1.2 AGS (AMT)',
          color: 'Nexa Blue',
          odometerKm: '31',
          vin: 'MA3EJKD1S00812457',
          powertrain: PowertrainType.amt,
          scheduledSlot: 'Today · 02:30 PM',
          status: PdiRequestStatus.accepted,
          acceptedByName: 'Siddharth Rao',
          priorityNote:
              'Accepted by Dispatch Manager — ready to allot to an available inspector.',
        ),
        PdiRequestRecord(
          pdiId: 'PDI-2026-4801',
          customer: CustomerRecord(
            customerId: 'CUST-10482',
            userId: 'usr-cust-10482',
            name: 'Rohan Deshmukh',
            email: 'rohan.deshmukh@example.com',
            phone: '+91 98204 51732',
          ),
          dealershipLocation: 'Tata EV Hub · Whitefield Stockyard Bay 3',
          make: 'Tata',
          model: 'Nexon.ev',
          variant: 'Empowered+ LR',
          color: 'Pristine White Dual-Tone',
          odometerKm: '19',
          vin: 'MAT627814PLB90214',
          powertrain: PowertrainType.ev,
          scheduledSlot: 'Today · 10:30 AM',
          status: PdiRequestStatus.assigned,
          acceptedByName: 'Siddharth Rao',
          assignedInspectorId: 'usr-insp-018',
          assignedInspectorName: 'Arjun Menon',
          assignedInspectorEmail: 'arjun.menon@baycheckpdi.in',
          priorityNote:
              'EV High-Voltage protocol: verify HV skid plate, CCS2 port & inverter coolant.',
        ),
        PdiRequestRecord(
          pdiId: 'PDI-2026-4725',
          customer: CustomerRecord(
            customerId: 'CUST-10482',
            userId: 'usr-cust-10482',
            name: 'Rohan Deshmukh',
            email: 'rohan.deshmukh@example.com',
            phone: '+91 98204 51732',
          ),
          dealershipLocation: 'Dakshin Honda Stockyard · Lavelle Road',
          make: 'Honda',
          model: 'Elevate',
          variant: 'ZX CVT',
          color: 'Obsidian Blue Pearl',
          odometerKm: '22',
          vin: 'MAKDG1850PN118402',
          powertrain: PowertrainType.amt,
          scheduledSlot: '14 Sep 2026',
          status: PdiRequestStatus.completed,
          acceptedByName: 'Siddharth Rao',
          assignedInspectorId: 'usr-insp-018',
          assignedInspectorName: 'Arjun Menon',
          assignedInspectorEmail: 'arjun.menon@baycheckpdi.in',
          healthScore: 94,
          verdictLabel: 'Recommended for Delivery',
          completedAt: '14 Sep 2026 · 01:45 PM',
          reportHighlights: <String>[
            'All 22 panels factory paint (108–124 um), zero colour mismatch.',
            'Outer electricals, ORVMs, power windows & central locks verified OK.',
            '12V resting voltage 12.64V · 0 OBD2 DTCs · Clean road trial audio.',
          ],
        ),
      ];
}

enum PanelStatus {
  pending('pending', 'Pending'),
  clean('clean', 'Clean'),
  flagged('flagged', 'Flagged');

  const PanelStatus(this.dbValue, this.label);
  final String dbValue;
  final String label;
}

enum DefectCategory {
  dent('Dent', PdiDefectType.dent),
  scratch('Scratch', PdiDefectType.scratch),
  paintBlemish('Paint Blemish / Repaint', PdiDefectType.paintBlemish),
  chipCrack('Chip / Crack', PdiDefectType.chipCrack),
  panelGap('Panel Gap', PdiDefectType.panelGap),
  underbodyScrape('Underbody / Battery Scrape', PdiDefectType.underbodyScrape);

  const DefectCategory(this.label, this.dbType);
  final String label;
  final PdiDefectType dbType;
}

enum DefectSeverity {
  minor('Minor', PdiSeverity.minor, 3),
  moderate('Moderate', PdiSeverity.moderate, 7),
  major('Major', PdiSeverity.major, 15);

  const DefectSeverity(this.label, this.dbSeverity, this.penaltyPoints);
  final String label;
  final PdiSeverity dbSeverity;
  final int penaltyPoints;
}

enum ExteriorSideKey {
  left('left', 'Left Side Photo'),
  right('right', 'Right Side Photo'),
  front('front', 'Front Photo'),
  rear('rear', 'Rear Photo');

  const ExteriorSideKey(this.code, this.label);
  final String code;
  final String label;
}

class ExteriorSideOverview {
  const ExteriorSideOverview({
    required this.side,
    this.photoPath,
    this.hasColourMismatch = false,
    this.mismatchNote = '',
  });

  final ExteriorSideKey side;
  final String? photoPath;
  final bool hasColourMismatch;
  final String mismatchNote;

  ExteriorSideOverview copyWith({
    String? photoPath,
    bool clearPhoto = false,
    bool? hasColourMismatch,
    String? mismatchNote,
  }) {
    return ExteriorSideOverview(
      side: side,
      photoPath: clearPhoto ? null : (photoPath ?? this.photoPath),
      hasColourMismatch: hasColourMismatch ?? this.hasColourMismatch,
      mismatchNote: mismatchNote ?? this.mismatchNote,
    );
  }

  Map<String, dynamic> toJson() => <String, dynamic>{
        'side': side.code,
        'photo_path': photoPath,
        'colour_mismatch': hasColourMismatch,
        'mismatch_note': mismatchNote,
      };
}

enum CheckItemStatus {
  pending('Pending'),
  ok('OK'),
  issue('Issue'),
  notApplicable('N/A');

  const CheckItemStatus(this.label);
  final String label;
}

class ElectricalCheckItem {
  const ElectricalCheckItem({
    required this.key,
    required this.group,
    required this.label,
    this.evLabel,
    this.status = CheckItemStatus.pending,
    this.note = '',
    this.supportsDirections = false,
    this.dirUp = true,
    this.dirDown = true,
    this.dirLeft = true,
    this.dirRight = true,
  });

  final String key;
  final String group;
  final String label;
  final String? evLabel;
  final CheckItemStatus status;
  final String note;
  final bool supportsDirections;
  final bool dirUp;
  final bool dirDown;
  final bool dirLeft;
  final bool dirRight;

  String displayLabelFor(PowertrainType powertrain) =>
      powertrain == PowertrainType.ev && evLabel != null ? evLabel! : label;

  bool get hasDirectionFault =>
      supportsDirections && !(dirUp && dirDown && dirLeft && dirRight);

  bool get isFlagged => status == CheckItemStatus.issue || hasDirectionFault;

  ElectricalCheckItem copyWith({
    CheckItemStatus? status,
    String? note,
    bool? dirUp,
    bool? dirDown,
    bool? dirLeft,
    bool? dirRight,
  }) {
    return ElectricalCheckItem(
      key: key,
      group: group,
      label: label,
      evLabel: evLabel,
      status: status ?? this.status,
      note: note ?? this.note,
      supportsDirections: supportsDirections,
      dirUp: dirUp ?? this.dirUp,
      dirDown: dirDown ?? this.dirDown,
      dirLeft: dirLeft ?? this.dirLeft,
      dirRight: dirRight ?? this.dirRight,
    );
  }

  Map<String, dynamic> toJson() => <String, dynamic>{
        'key': key,
        'group': group,
        'label': label,
        'status': status.name,
        'note': note,
        if (supportsDirections)
          'directions': <String, bool>{
            'up': dirUp,
            'down': dirDown,
            'left': dirLeft,
            'right': dirRight,
          },
      };
}

enum FluidLevelStatus {
  pending('Pending'),
  normal('Normal'),
  low('Low'),
  abnormal('Abnormal'),
  notApplicable('N/A');

  const FluidLevelStatus(this.label);
  final String label;
}

class FluidCheckItem {
  const FluidCheckItem({
    required this.key,
    required this.label,
    this.evLabel,
    this.powertrains = const <PowertrainType>[
      PowertrainType.ice,
      PowertrainType.amt,
      PowertrainType.ev,
    ],
    this.level = FluidLevelStatus.pending,
    this.leakNoted = false,
    this.note = '',
  });

  final String key;
  final String label;
  final String? evLabel;
  final List<PowertrainType> powertrains;
  final FluidLevelStatus level;
  final bool leakNoted;
  final String note;

  bool appliesTo(PowertrainType powertrain) => powertrains.contains(powertrain);

  String displayLabelFor(PowertrainType powertrain) =>
      powertrain == PowertrainType.ev && evLabel != null ? evLabel! : label;

  bool get isFlagged =>
      level == FluidLevelStatus.low ||
      level == FluidLevelStatus.abnormal ||
      leakNoted;

  FluidCheckItem copyWith({
    FluidLevelStatus? level,
    bool? leakNoted,
    String? note,
  }) {
    return FluidCheckItem(
      key: key,
      label: label,
      evLabel: evLabel,
      powertrains: powertrains,
      level: level ?? this.level,
      leakNoted: leakNoted ?? this.leakNoted,
      note: note ?? this.note,
    );
  }

  Map<String, dynamic> toJson({PowertrainType? powertrain}) => <String, dynamic>{
        'key': key,
        'label': powertrain != null ? displayLabelFor(powertrain) : label,
        'level': level.name,
        'leak_noted': leakNoted,
        'note': note,
      };
}

class MechanicalCheckItem {
  const MechanicalCheckItem({
    required this.key,
    required this.group,
    required this.label,
    this.powertrains = const <PowertrainType>[
      PowertrainType.ice,
      PowertrainType.amt,
      PowertrainType.ev,
    ],
    this.isMajorOnIssue = false,
    this.status = CheckItemStatus.pending,
    this.conditionTag = '',
    this.note = '',
    this.quickTags = const <String>[],
  });

  final String key;
  final String group;
  final String label;
  final List<PowertrainType> powertrains;
  final bool isMajorOnIssue;
  final CheckItemStatus status;
  final String conditionTag;
  final String note;
  final List<String> quickTags;

  bool appliesTo(PowertrainType powertrain) => powertrains.contains(powertrain);

  bool get isFlagged => status == CheckItemStatus.issue;

  MechanicalCheckItem copyWith({
    CheckItemStatus? status,
    String? conditionTag,
    String? note,
  }) {
    return MechanicalCheckItem(
      key: key,
      group: group,
      label: label,
      powertrains: powertrains,
      isMajorOnIssue: isMajorOnIssue,
      status: status ?? this.status,
      conditionTag: conditionTag ?? this.conditionTag,
      note: note ?? this.note,
      quickTags: quickTags,
    );
  }

  Map<String, dynamic> toJson() => <String, dynamic>{
        'key': key,
        'group': group,
        'label': label,
        'status': status.name,
        'condition_tag': conditionTag,
        'note': note,
      };
}

class ImperfectionPin {
  const ImperfectionPin({
    required this.id,
    required this.pinNumber,
    required this.nx,
    required this.ny,
    required this.defectType,
    required this.severity,
    this.note = '',
    this.photoPath,
  });

  final String id;
  final int pinNumber;
  final double nx;
  final double ny;
  final DefectCategory defectType;
  final DefectSeverity severity;
  final String note;
  final String? photoPath;

  ImperfectionPin copyWith({
    int? pinNumber,
    double? nx,
    double? ny,
    DefectCategory? defectType,
    DefectSeverity? severity,
    String? note,
    String? photoPath,
  }) {
    return ImperfectionPin(
      id: id,
      pinNumber: pinNumber ?? this.pinNumber,
      nx: nx ?? this.nx,
      ny: ny ?? this.ny,
      defectType: defectType ?? this.defectType,
      severity: severity ?? this.severity,
      note: note ?? this.note,
      photoPath: photoPath ?? this.photoPath,
    );
  }

  Map<String, dynamic> toMlJson() => <String, dynamic>{
        'pin_number': pinNumber,
        'defect_type': defectType.dbType.dbValue,
        'severity': severity.dbSeverity.dbValue,
        'nx': double.parse(nx.clamp(0.0, 1.0).toStringAsFixed(4)),
        'ny': double.parse(ny.clamp(0.0, 1.0).toStringAsFixed(4)),
        'note': note,
      };
}

class PanelCaptureRecord {
  const PanelCaptureRecord({
    required this.panelKey,
    required this.panelGroup,
    required this.title,
    required this.framingTip,
    this.paintPanelKey,
    this.status = PanelStatus.pending,
    this.photoPaths = const <String>[],
    this.videoPath,
    this.videoDurationSec = 0,
    this.notes = '',
    this.imperfections = const <ImperfectionPin>[],
  });

  final String panelKey;
  final String panelGroup;
  final String title;
  final String framingTip;
  final String? paintPanelKey;
  final PanelStatus status;
  final List<String> photoPaths;
  final String? videoPath;
  final int videoDurationSec;
  final String notes;
  final List<ImperfectionPin> imperfections;

  PanelCaptureRecord copyWith({
    String? title,
    String? framingTip,
    PanelStatus? status,
    List<String>? photoPaths,
    String? videoPath,
    bool clearVideo = false,
    int? videoDurationSec,
    String? notes,
    List<ImperfectionPin>? imperfections,
  }) {
    return PanelCaptureRecord(
      panelKey: panelKey,
      panelGroup: panelGroup,
      title: title ?? this.title,
      framingTip: framingTip ?? this.framingTip,
      paintPanelKey: paintPanelKey,
      status: status ?? this.status,
      photoPaths: photoPaths ?? this.photoPaths,
      videoPath: clearVideo ? null : (videoPath ?? this.videoPath),
      videoDurationSec: videoDurationSec ?? this.videoDurationSec,
      notes: notes ?? this.notes,
      imperfections: imperfections ?? this.imperfections,
    );
  }
}

enum PaintStatus {
  unmeasured('Pending'),
  factory('Factory'),
  thickPolish('Thick / Polish'),
  repaintAlert('Repaint / Filler Alert');

  const PaintStatus(this.label);
  final String label;
}

class PaintPanelReading {
  const PaintPanelReading({
    required this.panelKey,
    required this.panelLabel,
    this.topUm,
    this.midUm,
    this.lowUm,
  });

  final String panelKey;
  final String panelLabel;
  final double? topUm;
  final double? midUm;
  final double? lowUm;

  double? get meanUm {
    final values = <double>[
      if (topUm != null) topUm!,
      if (midUm != null) midUm!,
      if (lowUm != null) lowUm!,
    ];
    if (values.isEmpty) return null;
    final sum = values.fold<double>(0.0, (a, b) => a + b);
    return sum / values.length;
  }

  PaintStatus get status {
    final avg = meanUm;
    if (avg == null) return PaintStatus.unmeasured;
    if (avg > 220.0 || avg < 70.0) return PaintStatus.repaintAlert;
    if (avg > 150.0) return PaintStatus.thickPolish;
    return PaintStatus.factory;
  }

  PaintPanelReading copyWith({
    double? topUm,
    bool clearTop = false,
    double? midUm,
    bool clearMid = false,
    double? lowUm,
    bool clearLow = false,
  }) {
    return PaintPanelReading(
      panelKey: panelKey,
      panelLabel: panelLabel,
      topUm: clearTop ? null : (topUm ?? this.topUm),
      midUm: clearMid ? null : (midUm ?? this.midUm),
      lowUm: clearLow ? null : (lowUm ?? this.lowUm),
    );
  }

  Map<String, dynamic> toJson() => <String, dynamic>{
        'top': topUm,
        'mid': midUm,
        'low': lowUm,
        'mean':
            meanUm != null ? double.parse(meanUm!.toStringAsFixed(1)) : null,
        'status': status.name,
      };
}

enum TyreSidewallCondition {
  ok('OK'),
  bulge('Bulge'),
  cut('Cut');

  const TyreSidewallCondition(this.label);
  final String label;
}

class TyreReading {
  const TyreReading({
    required this.positionCode,
    required this.positionLabel,
    this.innerMm,
    this.centerMm,
    this.outerMm,
    this.dotCode = '',
    this.pressurePsi,
    this.sidewall = TyreSidewallCondition.ok,
  });

  final String positionCode;
  final String positionLabel;
  final double? innerMm;
  final double? centerMm;
  final double? outerMm;
  final String dotCode;
  final double? pressurePsi;
  final TyreSidewallCondition sidewall;

  double? get minTreadMm {
    final values = <double>[
      if (innerMm != null) innerMm!,
      if (centerMm != null) centerMm!,
      if (outerMm != null) outerMm!,
    ];
    if (values.isEmpty) return null;
    return values.reduce((a, b) => a < b ? a : b);
  }

  bool get hasLowTread => minTreadMm != null && minTreadMm! < 3.0;

  bool get hasSidewallIssue => sidewall != TyreSidewallCondition.ok;

  bool get isFlagged => hasLowTread || hasSidewallIssue;

  TyreReading copyWith({
    double? innerMm,
    bool clearInner = false,
    double? centerMm,
    bool clearCenter = false,
    double? outerMm,
    bool clearOuter = false,
    String? dotCode,
    double? pressurePsi,
    bool clearPressure = false,
    TyreSidewallCondition? sidewall,
  }) {
    return TyreReading(
      positionCode: positionCode,
      positionLabel: positionLabel,
      innerMm: clearInner ? null : (innerMm ?? this.innerMm),
      centerMm: clearCenter ? null : (centerMm ?? this.centerMm),
      outerMm: clearOuter ? null : (outerMm ?? this.outerMm),
      dotCode: dotCode ?? this.dotCode,
      pressurePsi: clearPressure ? null : (pressurePsi ?? this.pressurePsi),
      sidewall: sidewall ?? this.sidewall,
    );
  }

  Map<String, dynamic> toJson() => <String, dynamic>{
        'inner_mm': innerMm,
        'center_mm': centerMm,
        'outer_mm': outerMm,
        'dot': dotCode,
        'psi': pressurePsi,
        'sidewall': sidewall.label,
        'flagged': isFlagged,
      };
}

class ObdDtcEntry {
  const ObdDtcEntry({
    required this.id,
    required this.code,
    required this.moduleName,
    required this.status,
    this.note = '',
  });

  final String id;
  final String code;
  final String moduleName;
  final String status; // Active | Pending | Historic
  final String note;

  Map<String, dynamic> toJson() => <String, dynamic>{
        'code': code,
        'module': moduleName,
        'status': status,
        'note': note,
      };
}

class AcousticEvent {
  const AcousticEvent({
    required this.id,
    required this.timestampSeconds,
    required this.label,
    this.note = '',
  });

  final String id;
  final double timestampSeconds;
  final String label;
  final String note;

  Map<String, dynamic> toJson() => <String, dynamic>{
        'id': id,
        'timestamp_sec': double.parse(timestampSeconds.toStringAsFixed(1)),
        'label': label,
        'note': note,
      };
}

class PdiVerdictReport {
  const PdiVerdictReport({
    required this.healthScore,
    required this.verdictLabel,
    required this.deductions,
  });

  final int healthScore;
  final String verdictLabel;
  final List<String> deductions;
}

class PdiInspectionState {
  const PdiInspectionState({
    required this.sessionId,
    required this.pdiId,
    required this.customerId,
    required this.customerName,
    required this.customerEmail,
    required this.whatsappNumber,
    required this.dealershipLocation,
    required this.make,
    required this.model,
    required this.variant,
    required this.color,
    required this.odometerKm,
    required this.vin,
    required this.powertrain,
    required this.vinPhotoPath,
    required this.toolChecks,
    required this.baselineBatteryVolts,
    required this.sideOverviews,
    required this.panels,
    required this.electricalChecks,
    required this.fluidChecks,
    required this.mechanicalChecks,
    required this.paintReadings,
    required this.tyreReadings,
    required this.batteryRestingVolts,
    required this.batterySohPct,
    required this.chargingVolts,
    required this.obdZeroDtcs,
    required this.obdDtcs,
    required this.drivingPrompts,
    required this.roadTrialAudioPath,
    required this.roadTrialDurationSec,
    required this.acousticEvents,
  });

  final String sessionId;
  final String pdiId;
  final String customerId;
  final String customerName;
  final String customerEmail;
  final String whatsappNumber;
  final String dealershipLocation;
  final String make;
  final String model;
  final String variant;
  final String color;
  final String odometerKm;
  final String vin;
  final PowertrainType powertrain;
  final String? vinPhotoPath;
  final Map<String, bool> toolChecks;
  final String baselineBatteryVolts;

  final List<ExteriorSideOverview> sideOverviews;
  final List<PanelCaptureRecord> panels;
  final List<ElectricalCheckItem> electricalChecks;
  final List<FluidCheckItem> fluidChecks;
  final List<MechanicalCheckItem> mechanicalChecks;

  final List<PaintPanelReading> paintReadings;
  final List<TyreReading> tyreReadings;

  final String batteryRestingVolts;
  final String batterySohPct;
  final String chargingVolts;
  final bool obdZeroDtcs;
  final List<ObdDtcEntry> obdDtcs;

  final Map<String, bool> drivingPrompts;
  final String? roadTrialAudioPath;
  final int roadTrialDurationSec;
  final List<AcousticEvent> acousticEvents;

  static const Map<String, String> toolLabels = <String, String>{
    'paint_gauge': 'Digital Paint Thickness Gauge',
    'tyre_gauge': 'Digital Tyre Tread Gauge',
    'multimeter': 'Digital Multimeter',
    'battery_tester': '12V Battery Tester',
    'obd_scanner': 'OBD2 Diagnostic Scanner',
  };

  static const Map<String, String> drivingPromptLabels = <String, String>{
    'straight_accel': 'Straight Acceleration',
    'speed_breakers': 'Speed Breakers / Rough Patch',
    'full_lock_turns': 'Full-Lock Left / Right Turns',
    'braking_test': 'Braking Test',
  };

  static const List<String> acousticTagPresets = <String>[
    'Suspension Clunk / Knock',
    'Steering Creak / Play',
    'Brake Squeal / Grind',
    'Cabin Rattle',
    'Motor / Gear / Engine Whine',
  ];

  bool get allToolsChecked =>
      toolLabels.keys.every((key) => toolChecks[key] == true);

  double? get parsedBaselineVolts =>
      double.tryParse(baselineBatteryVolts.trim());

  bool get isStep1Complete {
    final baseline = parsedBaselineVolts;
    final trimmedEmail = customerEmail.trim();
    final emailValid =
        trimmedEmail.contains('@') && trimmedEmail.contains('.');
    return pdiId.trim().isNotEmpty &&
        customerId.trim().isNotEmpty &&
        customerName.trim().isNotEmpty &&
        emailValid &&
        whatsappNumber.trim().isNotEmpty &&
        dealershipLocation.trim().isNotEmpty &&
        make.trim().isNotEmpty &&
        model.trim().isNotEmpty &&
        variant.trim().isNotEmpty &&
        color.trim().isNotEmpty &&
        odometerKm.trim().isNotEmpty &&
        vin.trim().isNotEmpty &&
        vinPhotoPath != null &&
        vinPhotoPath!.trim().isNotEmpty &&
        allToolsChecked &&
        baseline != null &&
        baseline >= 9.0 &&
        baseline <= 16.0;
  }

  List<FluidCheckItem> get activeFluidChecks =>
      fluidChecks.where((f) => f.appliesTo(powertrain)).toList();

  List<MechanicalCheckItem> get activeMechanicalChecks =>
      mechanicalChecks.where((m) => m.appliesTo(powertrain)).toList();

  int get totalImperfections => panels.fold<int>(
        0,
        (total, panel) => total + panel.imperfections.length,
      );

  int get colourMismatchCount =>
      sideOverviews.where((s) => s.hasColourMismatch).length;

  int get electricalIssueCount =>
      electricalChecks.where((e) => e.isFlagged).length;

  int get fluidIssueCount => activeFluidChecks.where((f) => f.isFlagged).length;

  int get mechanicalIssueCount =>
      activeMechanicalChecks.where((m) => m.isFlagged).length;

  PdiVerdictReport evaluateVerdict() {
    var score = 100;
    final deductions = <String>[];

    for (final side in sideOverviews) {
      if (side.hasColourMismatch) {
        score -= 8;
        deductions.add(
          'Colour mismatch on ${side.side.label}${side.mismatchNote.isNotEmpty ? ' (${side.mismatchNote})' : ''} -8',
        );
      }
    }

    for (final panel in panels) {
      for (final pin in panel.imperfections) {
        score -= pin.severity.penaltyPoints;
        deductions.add(
          '${panel.title}: ${pin.defectType.label} (${pin.severity.label}) -${pin.severity.penaltyPoints}',
        );
      }
    }

    for (final item in electricalChecks) {
      if (item.isFlagged) {
        score -= 4;
        deductions.add(
          'Electrical · ${item.displayLabelFor(powertrain)}${item.note.isNotEmpty ? ' (${item.note})' : ''} -4',
        );
      }
    }

    for (final fluid in activeFluidChecks) {
      final fluidName = fluid.displayLabelFor(powertrain);
      if (fluid.leakNoted) {
        score -= 10;
        deductions.add('Fluid Leak Noted · $fluidName -10');
      }
      if (fluid.level == FluidLevelStatus.low ||
          fluid.level == FluidLevelStatus.abnormal) {
        score -= 5;
        deductions.add(
          'Fluid ${fluid.level.label} · $fluidName -5',
        );
      }
    }

    for (final mech in activeMechanicalChecks) {
      if (mech.isFlagged) {
        final pts = mech.isMajorOnIssue ? 10 : 6;
        score -= pts;
        deductions.add(
          '${powertrain == PowertrainType.ev ? 'EV / Chassis' : 'Mechanical'} · ${mech.label}${mech.conditionTag.isNotEmpty ? ' [${mech.conditionTag}]' : ''} -$pts',
        );
      }
    }

    for (final paint in paintReadings) {
      if (paint.status == PaintStatus.repaintAlert) {
        score -= 12;
        deductions.add(
          'Paint alert on ${paint.panelLabel} (${paint.meanUm?.toStringAsFixed(0)} um) -12',
        );
      } else if (paint.status == PaintStatus.thickPolish) {
        score -= 4;
        deductions.add(
          'Thick clearcoat on ${paint.panelLabel} (${paint.meanUm?.toStringAsFixed(0)} um) -4',
        );
      }
    }

    for (final tyre in tyreReadings) {
      if (tyre.hasSidewallIssue) {
        score -= 14;
        deductions.add(
          'Tyre ${tyre.positionCode} sidewall ${tyre.sidewall.label} -14',
        );
      }
      if (tyre.hasLowTread) {
        score -= 10;
        deductions.add(
          'Tyre ${tyre.positionCode} low tread (${tyre.minTreadMm?.toStringAsFixed(1)} mm) -10',
        );
      }
    }

    final restV =
        double.tryParse(batteryRestingVolts.trim()) ?? parsedBaselineVolts;
    if (restV != null && restV < 12.2) {
      score -= 8;
      deductions
          .add('Low 12V resting voltage (${restV.toStringAsFixed(2)}V) -8');
    }

    final soh = double.tryParse(batterySohPct.trim());
    if (soh != null && soh < 80.0) {
      score -= 8;
      deductions.add('Battery SOH below 80% (${soh.toStringAsFixed(0)}%) -8');
    }

    if (!obdZeroDtcs && obdDtcs.isNotEmpty) {
      final dtcPenalty = obdDtcs.length * 10;
      score -= dtcPenalty;
      deductions.add('${obdDtcs.length} OBD fault code(s) found -$dtcPenalty');
    }

    if (acousticEvents.isNotEmpty) {
      final audioPenalty = acousticEvents.length * 5;
      score -= audioPenalty;
      deductions.add(
        '${acousticEvents.length} road-trial acoustic anomaly marker(s) -$audioPenalty',
      );
    }

    final clamped = score.clamp(0, 100);
    final verdict = clamped >= 85
        ? 'Recommended for Delivery'
        : (clamped >= 65
            ? 'Minor Rectification Needed'
            : 'Hold Delivery — Major Issues');

    return PdiVerdictReport(
      healthScore: clamped,
      verdictLabel: verdict,
      deductions: deductions,
    );
  }

  String buildWhatsAppSummary(AppBuildMetadata metadata) {
    final report = evaluateVerdict();
    final paintAlerts =
        paintReadings.where((p) => p.status == PaintStatus.repaintAlert).length;
    final tyreAlerts = tyreReadings.where((t) => t.isFlagged).length;
    final buf = StringBuffer()
      ..writeln('*BayCheck PDI Executive Report*')
      ..writeln('PDI ID: *$pdiId* | Customer ID: *$customerId*')
      ..writeln('Verdict: *${report.verdictLabel}* (${report.healthScore}/100)')
      ..writeln('')
      ..writeln('*Vehicle & Customer*')
      ..writeln('Customer: $customerName ($whatsappNumber)')
      ..writeln('Email: $customerEmail')
      ..writeln('Location: $dealershipLocation')
      ..writeln('Vehicle: $make $model $variant ($color)')
      ..writeln(
        'VIN: ${vin.toUpperCase()} | Odo: $odometerKm km | ${powertrain.code}',
      )
      ..writeln('')
      ..writeln('*Inspection Highlights*')
      ..writeln(
        '• 4-Side Colour Mismatch Flags: $colourMismatchCount',
      )
      ..writeln(
        '• Panels Captured: ${panels.where((p) => p.status != PanelStatus.pending).length}/${panels.length} ($totalImperfections pins)',
      )
      ..writeln('• Outer Electricals & Controls Issues: $electricalIssueCount')
      ..writeln(
        '• ${powertrain == PowertrainType.ev ? 'EV Drivetrain, Fluids & Chassis' : 'Fluids, Leaks & Mechanical'} Issues: ${fluidIssueCount + mechanicalIssueCount}',
      )
      ..writeln('• Paint Repaint/Filler Alerts: $paintAlerts')
      ..writeln('• Flagged Tyres: $tyreAlerts')
      ..writeln(
        '• 12V Battery Resting: ${batteryRestingVolts.isNotEmpty ? batteryRestingVolts : baselineBatteryVolts} V',
      )
      ..writeln(
        '• OBD Status: ${obdZeroDtcs ? '0 DTCs Found' : '${obdDtcs.length} DTC(s) logged'}',
      )
      ..writeln('• Road Trial Audio Markers: ${acousticEvents.length}')
      ..writeln('');

    if (report.deductions.isNotEmpty) {
      buf.writeln('*Key Findings*');
      for (final item in report.deductions.take(12)) {
        buf.writeln('• $item');
      }
      buf.writeln('');
    }

    buf.writeln('Generated by ${metadata.reportFooterLabel}');
    return buf.toString();
  }

  String buildMlJsonExport(AppBuildMetadata metadata) {
    final report = evaluateVerdict();
    final payload = <String, dynamic>{
      'schema_version': '1.2',
      'session_id': sessionId,
      'pdi_id': pdiId,
      'customer': <String, dynamic>{
        'customer_id': customerId,
        'name': customerName,
        'email': customerEmail,
        'phone': whatsappNumber,
      },
      'app_build': metadata.toJson(),
      'vehicle': <String, dynamic>{
        'make': make,
        'model': model,
        'variant': variant,
        'color': color,
        'vin': vin.toUpperCase(),
        'odometer_km': int.tryParse(odometerKm.trim()) ?? 0,
        'powertrain': powertrain.code,
      },
      'verdict': <String, dynamic>{
        'health_score': report.healthScore,
        'label': report.verdictLabel,
      },
      'exterior_four_sides': sideOverviews.map((s) => s.toJson()).toList(),
      'panels': panels
          .map(
            (p) => <String, dynamic>{
              'panel_key': p.panelKey,
              'panel_group': p.panelGroup,
              'status': p.status.dbValue,
              'photo_paths': p.photoPaths,
              'video_path': p.videoPath,
              'imperfections':
                  p.imperfections.map((pin) => pin.toMlJson()).toList(),
            },
          )
          .toList(),
      'outer_electricals': electricalChecks.map((e) => e.toJson()).toList(),
      'powertrain_and_chassis': <String, dynamic>{
        'protocol': powertrain.code,
        'fluids': activeFluidChecks
            .map((f) => f.toJson(powertrain: powertrain))
            .toList(),
        'checks': activeMechanicalChecks.map((m) => m.toJson()).toList(),
      },
      'instruments': <String, dynamic>{
        'paint_microns': <String, dynamic>{
          for (final p in paintReadings) p.panelKey: p.toJson(),
        },
        'tyres': <String, dynamic>{
          for (final t in tyreReadings) t.positionCode: t.toJson(),
        },
        'battery_resting_v':
            double.tryParse(batteryRestingVolts.trim()) ?? parsedBaselineVolts,
        'battery_soh_pct': double.tryParse(batterySohPct.trim()),
        'charging_v': double.tryParse(chargingVolts.trim()),
        'obd_clean': obdZeroDtcs,
        'obd_dtcs': obdDtcs.map((d) => d.toJson()).toList(),
      },
      'road_trial': <String, dynamic>{
        'audio_path': roadTrialAudioPath,
        'duration_sec': roadTrialDurationSec,
        'driving_prompts': drivingPrompts,
        'acoustic_events': acousticEvents.map((e) => e.toJson()).toList(),
      },
    };
    return const JsonEncoder.withIndent('  ').convert(payload);
  }

  PdiInspectionSession toSupabaseSession(AppBuildMetadata metadata) {
    final report = evaluateVerdict();
    return PdiInspectionSession(
      sessionId: sessionId,
      pdiCode: pdiId,
      customerCode: customerId,
      customerEmail: customerEmail,
      customerName: customerName,
      customerPhone: whatsappNumber,
      dealershipOrLocation: dealershipLocation,
      vehicleMake: make,
      vehicleModel: model,
      vehicleVariant: variant,
      vehicleVin: vin,
      vehicleColor: color,
      odometerKm: int.tryParse(odometerKm.trim()) ?? 0,
      powertrain: powertrain.code,
      vinOdometerPhotoPath: vinPhotoPath,
      toolChecks: toolChecks,
      baselineBatteryVolts: parsedBaselineVolts,
      healthScore: report.healthScore,
      verdict: report.verdictLabel,
      appVersion: metadata.fullVersion,
      status: 'completed',
      panelCaptures: panels
          .map(
            (p) => PdiPanelCapturePayload(
              panelKey: p.panelKey,
              panelGroup: p.panelGroup,
              status: p.status.dbValue,
              photoPaths: p.photoPaths,
              videoPath: p.videoPath,
              notes: p.notes,
              imperfections: p.imperfections
                  .map(
                    (pin) => PdiImperfectionPayload(
                      defectType: pin.defectType.dbType,
                      severity: pin.severity.dbSeverity,
                      nx: pin.nx,
                      ny: pin.ny,
                      pinNumber: pin.pinNumber,
                      photoPath: pin.photoPath,
                      note: pin.note,
                    ),
                  )
                  .toList(),
            ),
          )
          .toList(),
      instrumentReadings: PdiInstrumentReadingsPayload(
        paintReadings: <String, dynamic>{
          for (final p in paintReadings) p.panelKey: p.toJson(),
          '_exterior_four_sides': sideOverviews.map((s) => s.toJson()).toList(),
          '_outer_electricals':
              electricalChecks.map((e) => e.toJson()).toList(),
          '_mechanical_fluids': activeFluidChecks
              .map((f) => f.toJson(powertrain: powertrain))
              .toList(),
          '_mechanical_checks':
              activeMechanicalChecks.map((m) => m.toJson()).toList(),
        },
        tyreReadings: <String, dynamic>{
          for (final t in tyreReadings) t.positionCode: t.toJson(),
        },
        batteryRestingV:
            double.tryParse(batteryRestingVolts.trim()) ?? parsedBaselineVolts,
        batteryHealthPct: double.tryParse(batterySohPct.trim()),
        chargingV: double.tryParse(chargingVolts.trim()),
        obdClean: obdZeroDtcs,
        obdDtcs: obdDtcs.map((d) => d.toJson()).toList(),
      ),
      roadTrialAudio: PdiRoadTrialAudioPayload(
        audioPath: roadTrialAudioPath,
        durationSec: roadTrialDurationSec,
        drivingPrompts: drivingPrompts,
        events: acousticEvents
            .map(
              (e) => PdiAudioEventPayload(
                timestampSec: e.timestampSeconds,
                eventLabel: e.label,
                note: e.note,
              ),
            )
            .toList(),
      ),
    );
  }

  PdiInspectionState copyWith({
    String? pdiId,
    String? customerId,
    String? customerName,
    String? customerEmail,
    String? whatsappNumber,
    String? dealershipLocation,
    String? make,
    String? model,
    String? variant,
    String? color,
    String? odometerKm,
    String? vin,
    PowertrainType? powertrain,
    String? vinPhotoPath,
    Map<String, bool>? toolChecks,
    String? baselineBatteryVolts,
    List<ExteriorSideOverview>? sideOverviews,
    List<PanelCaptureRecord>? panels,
    List<ElectricalCheckItem>? electricalChecks,
    List<FluidCheckItem>? fluidChecks,
    List<MechanicalCheckItem>? mechanicalChecks,
    List<PaintPanelReading>? paintReadings,
    List<TyreReading>? tyreReadings,
    String? batteryRestingVolts,
    String? batterySohPct,
    String? chargingVolts,
    bool? obdZeroDtcs,
    List<ObdDtcEntry>? obdDtcs,
    Map<String, bool>? drivingPrompts,
    String? roadTrialAudioPath,
    int? roadTrialDurationSec,
    List<AcousticEvent>? acousticEvents,
  }) {
    return PdiInspectionState(
      sessionId: sessionId,
      pdiId: pdiId ?? this.pdiId,
      customerId: customerId ?? this.customerId,
      customerName: customerName ?? this.customerName,
      customerEmail: customerEmail ?? this.customerEmail,
      whatsappNumber: whatsappNumber ?? this.whatsappNumber,
      dealershipLocation: dealershipLocation ?? this.dealershipLocation,
      make: make ?? this.make,
      model: model ?? this.model,
      variant: variant ?? this.variant,
      color: color ?? this.color,
      odometerKm: odometerKm ?? this.odometerKm,
      vin: vin ?? this.vin,
      powertrain: powertrain ?? this.powertrain,
      vinPhotoPath: vinPhotoPath ?? this.vinPhotoPath,
      toolChecks: toolChecks ?? this.toolChecks,
      baselineBatteryVolts: baselineBatteryVolts ?? this.baselineBatteryVolts,
      sideOverviews: sideOverviews ?? this.sideOverviews,
      panels: panels ?? this.panels,
      electricalChecks: electricalChecks ?? this.electricalChecks,
      fluidChecks: fluidChecks ?? this.fluidChecks,
      mechanicalChecks: mechanicalChecks ?? this.mechanicalChecks,
      paintReadings: paintReadings ?? this.paintReadings,
      tyreReadings: tyreReadings ?? this.tyreReadings,
      batteryRestingVolts: batteryRestingVolts ?? this.batteryRestingVolts,
      batterySohPct: batterySohPct ?? this.batterySohPct,
      chargingVolts: chargingVolts ?? this.chargingVolts,
      obdZeroDtcs: obdZeroDtcs ?? this.obdZeroDtcs,
      obdDtcs: obdDtcs ?? this.obdDtcs,
      drivingPrompts: drivingPrompts ?? this.drivingPrompts,
      roadTrialAudioPath: roadTrialAudioPath ?? this.roadTrialAudioPath,
      roadTrialDurationSec: roadTrialDurationSec ?? this.roadTrialDurationSec,
      acousticEvents: acousticEvents ?? this.acousticEvents,
    );
  }

  static PdiInspectionState initial() {
    final pdiId = PdiRequestRecord.generateUniquePdiId();
    final customerId = PdiRequestRecord.generateUniqueCustomerId();
    return PdiInspectionState(
      sessionId: pdiId,
      pdiId: pdiId,
      customerId: customerId,
      customerName: '',
      customerEmail: '',
      whatsappNumber: '',
      dealershipLocation: '',
      make: '',
      model: '',
      variant: '',
      color: '',
      odometerKm: '',
      vin: '',
      powertrain: PowertrainType.ev,
      vinPhotoPath: null,
      toolChecks: <String, bool>{
        for (final key in toolLabels.keys) key: false,
      },
      baselineBatteryVolts: '',
      sideOverviews: buildDefaultSideOverviews(),
      panels: buildDefaultPanels(PowertrainType.ev),
      electricalChecks: buildDefaultElectricalChecks(),
      fluidChecks: buildDefaultFluidChecks(),
      mechanicalChecks: buildDefaultMechanicalChecks(),
      paintReadings: buildDefaultPaintReadings(),
      tyreReadings: buildDefaultTyreReadings(),
      batteryRestingVolts: '',
      batterySohPct: '',
      chargingVolts: '',
      obdZeroDtcs: true,
      obdDtcs: const <ObdDtcEntry>[],
      drivingPrompts: <String, bool>{
        for (final key in drivingPromptLabels.keys) key: false,
      },
      roadTrialAudioPath: null,
      roadTrialDurationSec: 0,
      acousticEvents: const <AcousticEvent>[],
    );
  }

  static PdiInspectionState fromRequest(PdiRequestRecord req) {
    return PdiInspectionState(
      sessionId: req.pdiId,
      pdiId: req.pdiId,
      customerId: req.customer.customerId,
      customerName: req.customer.name,
      customerEmail: req.customer.email,
      whatsappNumber: req.customer.phone,
      dealershipLocation: req.dealershipLocation,
      make: req.make,
      model: req.model,
      variant: req.variant,
      color: req.color,
      odometerKm: req.odometerKm,
      vin: req.vin,
      powertrain: req.powertrain,
      vinPhotoPath: null,
      toolChecks: <String, bool>{
        for (final key in toolLabels.keys) key: false,
      },
      baselineBatteryVolts: '',
      sideOverviews: buildDefaultSideOverviews(),
      panels: buildDefaultPanels(req.powertrain),
      electricalChecks: buildDefaultElectricalChecks(),
      fluidChecks: buildDefaultFluidChecks(),
      mechanicalChecks: buildDefaultMechanicalChecks(),
      paintReadings: buildDefaultPaintReadings(),
      tyreReadings: buildDefaultTyreReadings(),
      batteryRestingVolts: '',
      batterySohPct: '',
      chargingVolts: '',
      obdZeroDtcs: true,
      obdDtcs: const <ObdDtcEntry>[],
      drivingPrompts: <String, bool>{
        for (final key in drivingPromptLabels.keys) key: false,
      },
      roadTrialAudioPath: null,
      roadTrialDurationSec: 0,
      acousticEvents: const <AcousticEvent>[],
    );
  }

  static List<ExteriorSideOverview> buildDefaultSideOverviews() =>
      const <ExteriorSideOverview>[
        ExteriorSideOverview(side: ExteriorSideKey.left),
        ExteriorSideOverview(side: ExteriorSideKey.right),
        ExteriorSideOverview(side: ExteriorSideKey.front),
        ExteriorSideOverview(side: ExteriorSideKey.rear),
      ];

  static List<ElectricalCheckItem> buildDefaultElectricalChecks() =>
      const <ElectricalCheckItem>[
        // Exterior Lights & Horn
        ElectricalCheckItem(
          key: 'headlamps_drls',
          group: 'Exterior Lights & Horn',
          label: 'Headlamps (Low / High Beam) & DRLs',
        ),
        ElectricalCheckItem(
          key: 'fog_lamps',
          group: 'Exterior Lights & Horn',
          label: 'Fog Lamps (Front / Rear)',
        ),
        ElectricalCheckItem(
          key: 'turn_signals_hazards',
          group: 'Exterior Lights & Horn',
          label: 'Turn Signals / Indicators & Hazard Lights',
        ),
        ElectricalCheckItem(
          key: 'tail_brake_reverse_lights',
          group: 'Exterior Lights & Horn',
          label: 'Tail Lamps, Brake Lights & Reverse Lamp',
        ),
        ElectricalCheckItem(
          key: 'horn',
          group: 'Exterior Lights & Horn',
          label: 'Horn (Low / High Tone)',
        ),

        // ORVMs
        ElectricalCheckItem(
          key: 'orvm_left_fold',
          group: 'ORVMs (Left & Right)',
          label: 'Left ORVM Folding / Unfolding',
        ),
        ElectricalCheckItem(
          key: 'orvm_right_fold',
          group: 'ORVMs (Left & Right)',
          label: 'Right ORVM Folding / Unfolding',
        ),
        ElectricalCheckItem(
          key: 'orvm_left_adjust',
          group: 'ORVMs (Left & Right)',
          label: 'Left ORVM Mirror Adjust (Up / Down / Left / Right)',
          supportsDirections: true,
        ),
        ElectricalCheckItem(
          key: 'orvm_right_adjust',
          group: 'ORVMs (Left & Right)',
          label: 'Right ORVM Mirror Adjust (Up / Down / Left / Right)',
          supportsDirections: true,
        ),

        // Sensors, Infotainment & Starting
        ElectricalCheckItem(
          key: 'reverse_parking_sensors',
          group: 'Sensors, Infotainment & Starting',
          label: 'Reverse Parking Sensors & Camera',
        ),
        ElectricalCheckItem(
          key: 'infotainment_system',
          group: 'Sensors, Infotainment & Starting',
          label: 'Infotainment System (Touch, Audio, BT / CarPlay)',
        ),
        ElectricalCheckItem(
          key: 'vehicle_starting',
          group: 'Sensors, Infotainment & Starting',
          label: 'Vehicle Starting / Ignition',
          evLabel: 'EV Ready Mode & HV Contactor Engagement',
        ),

        // Steering & Power Windows
        ElectricalCheckItem(
          key: 'steering_function',
          group: 'Steering & Power Windows',
          label: 'Steering Feel, Centering & Lock',
        ),
        ElectricalCheckItem(
          key: 'steering_control_buttons',
          group: 'Steering & Power Windows',
          label: 'Steering Mounted Control Buttons',
        ),
        ElectricalCheckItem(
          key: 'power_windows_master',
          group: 'Steering & Power Windows',
          label: 'Power Windows — Master Driver Switch (All 4 + Lock)',
        ),
        ElectricalCheckItem(
          key: 'power_windows_local',
          group: 'Steering & Power Windows',
          label: 'Power Windows — Local Door Switches (FL / FR / RL / RR)',
        ),

        // Central Locking & Openers
        ElectricalCheckItem(
          key: 'central_lock_remote',
          group: 'Central Locking & Openers',
          label: 'Central Lock — Remote Key Fob',
        ),
        ElectricalCheckItem(
          key: 'central_lock_manual',
          group: 'Central Locking & Openers',
          label: 'Central Lock — Manual Physical Key',
        ),
        ElectricalCheckItem(
          key: 'fuel_charge_lid_opener',
          group: 'Central Locking & Openers',
          label: 'Fuel Lid Opener & Latch',
          evLabel: 'Charging Port Flap Opener & Weather Seal',
        ),
        ElectricalCheckItem(
          key: 'dicky_boot_opener',
          group: 'Central Locking & Openers',
          label: 'Dicky / Boot / Tailgate Opener',
        ),
        ElectricalCheckItem(
          key: 'bonnet_opener',
          group: 'Central Locking & Openers',
          label: 'Bonnet / Hood Opener & Safety Catch',
          evLabel: 'Bonnet / Frunk Opener & Safety Catch',
        ),
      ];

  static List<FluidCheckItem> buildDefaultFluidChecks() =>
      const <FluidCheckItem>[
        FluidCheckItem(
          key: 'engine_oil',
          label: 'Engine Oil Level',
          powertrains: <PowertrainType>[PowertrainType.ice, PowertrainType.amt],
        ),
        FluidCheckItem(
          key: 'coolant',
          label: 'Engine Coolant Level',
          evLabel: 'HV Battery & Inverter Coolant Level',
          powertrains: <PowertrainType>[
            PowertrainType.ice,
            PowertrainType.amt,
            PowertrainType.ev,
          ],
        ),
        FluidCheckItem(
          key: 'fuel_soc',
          label: 'Fuel Level',
          evLabel: 'HV Battery State of Charge (SoC %)',
          powertrains: <PowertrainType>[
            PowertrainType.ice,
            PowertrainType.amt,
            PowertrainType.ev,
          ],
        ),
        FluidCheckItem(
          key: 'brake_oil',
          label: 'Brake Oil / Fluid Level',
          powertrains: <PowertrainType>[
            PowertrainType.ice,
            PowertrainType.amt,
            PowertrainType.ev,
          ],
        ),
        FluidCheckItem(
          key: 'steering_oil',
          label: 'Steering Oil Level (if hydraulic)',
          powertrains: <PowertrainType>[PowertrainType.ice, PowertrainType.amt],
        ),
        FluidCheckItem(
          key: 'clutch_oil',
          label: 'Clutch Oil Level (if applicable)',
          powertrains: <PowertrainType>[PowertrainType.ice, PowertrainType.amt],
        ),
        FluidCheckItem(
          key: 'wiper_water',
          label: 'Wiper Washer Water Level',
          powertrains: <PowertrainType>[
            PowertrainType.ice,
            PowertrainType.amt,
            PowertrainType.ev,
          ],
        ),
      ];

  static List<MechanicalCheckItem> buildDefaultMechanicalChecks() =>
      const <MechanicalCheckItem>[
        // ICE / AMT Engine & Transmission Checks (excluded on EV)
        MechanicalCheckItem(
          key: 'engine_noise',
          group: 'Engine & Under-Hood Health (ICE / AMT)',
          label: 'Engine Abnormal Noise (Belts, Tappets & Knock)',
          powertrains: <PowertrainType>[PowertrainType.ice, PowertrainType.amt],
          quickTags: <String>[
            'Quiet / Normal',
            'Belt Squeal',
            'Tappet / Knock',
            'Bearing Whine',
          ],
        ),
        MechanicalCheckItem(
          key: 'engine_missing',
          group: 'Engine & Under-Hood Health (ICE / AMT)',
          label: 'Engine Missing / Misfire / Rough Idle',
          powertrains: <PowertrainType>[PowertrainType.ice, PowertrainType.amt],
          isMajorOnIssue: true,
          quickTags: <String>[
            'No Misfire',
            'Rough Cold Idle',
            'Throttle Hesitation',
            'RPM Hunting',
          ],
        ),
        MechanicalCheckItem(
          key: 'clutch_feel',
          group: 'Clutch & Gearbox (ICE / AMT)',
          label: 'Clutch Pedal Feel & Bite Point',
          powertrains: <PowertrainType>[PowertrainType.ice, PowertrainType.amt],
          quickTags: <String>[
            'Light / Normal',
            'Hard Pedal',
            'Spongy',
            'High Bite / Judder',
            'N/A (AMT)',
          ],
        ),
        MechanicalCheckItem(
          key: 'gear_shifting',
          group: 'Clutch & Gearbox (ICE / AMT)',
          label: 'Gear Shifting & Selector Smoothness',
          powertrains: <PowertrainType>[PowertrainType.ice, PowertrainType.amt],
          quickTags: <String>[
            'Crisp / Smooth',
            'Notchy 1st/2nd',
            'Hard Reverse',
            'AMT Jerk',
          ],
        ),

        // EV High-Voltage Drivetrain Checks (excluded on ICE / AMT)
        MechanicalCheckItem(
          key: 'ev_hv_skid_plate',
          group: 'EV High-Voltage Battery & Drivetrain',
          label: 'Underbody HV Battery Pack & Skid Plate Integrity',
          powertrains: <PowertrainType>[PowertrainType.ev],
          isMajorOnIssue: true,
          quickTags: <String>[
            'Undamaged / Normal',
            'Minor Scrape',
            'Skid Dent',
            'Loose Fastener',
          ],
        ),
        MechanicalCheckItem(
          key: 'ev_charging_port_ac_dc',
          group: 'EV High-Voltage Battery & Drivetrain',
          label: 'AC / DC CCS2 Charging Port, Pins & Lock Actuator',
          powertrains: <PowertrainType>[PowertrainType.ev],
          isMajorOnIssue: true,
          quickTags: <String>[
            'Clean & Locks Smoothly',
            'Bent Pin',
            'Lock Actuator Jam',
            'Weather Seal Gap',
          ],
        ),
        MechanicalCheckItem(
          key: 'ev_hv_harness_inverter',
          group: 'EV High-Voltage Battery & Drivetrain',
          label: 'HV Orange Harness Routing & Inverter Bay Visual Check',
          powertrains: <PowertrainType>[PowertrainType.ev],
          quickTags: <String>[
            'Properly Clipped / Normal',
            'Loose Loom Clip',
            'Inverter Bay Seepage',
          ],
        ),
        MechanicalCheckItem(
          key: 'ev_motor_noise_regen',
          group: 'EV High-Voltage Battery & Drivetrain',
          label: 'Electric Motor Drive, Gear Selector & Regen Braking',
          powertrains: <PowertrainType>[PowertrainType.ev],
          quickTags: <String>[
            'Silent & Smooth',
            'High-Pitch Inverter Whine',
            'Regen Transition Jerk',
            'Drive Selector Hesitation',
          ],
        ),

        // Common Chassis, Leaks, Suspension, Steering & Brakes (EV + ICE + AMT)
        MechanicalCheckItem(
          key: 'fluid_leaks_check',
          group: 'Common Chassis: Suspension, Steering & Brakes',
          label: 'Visible Fluid Leaks (Under-Hood & Underbody)',
          powertrains: <PowertrainType>[
            PowertrainType.ice,
            PowertrainType.amt,
            PowertrainType.ev,
          ],
          isMajorOnIssue: true,
          quickTags: <String>[
            'Dry / Clean',
            'Coolant Drip',
            'Brake Fluid Wetness',
            'Oil / Gearbox Seepage',
          ],
        ),
        MechanicalCheckItem(
          key: 'engine_vibrations',
          group: 'Common Chassis: Suspension, Steering & Brakes',
          label: 'Cabin & Drivetrain Vibrations (Mounts / NVH)',
          powertrains: <PowertrainType>[
            PowertrainType.ice,
            PowertrainType.amt,
            PowertrainType.ev,
          ],
          quickTags: <String>[
            'Smooth',
            'Mild Idle Shake',
            'Harsh Mount Vibration',
            'Steering Buzz',
          ],
        ),
        MechanicalCheckItem(
          key: 'suspension_steering_mech',
          group: 'Common Chassis: Suspension, Steering & Brakes',
          label: 'Suspension Struts, Bushings & Steering Rack Play',
          powertrains: <PowertrainType>[
            PowertrainType.ice,
            PowertrainType.amt,
            PowertrainType.ev,
          ],
          quickTags: <String>[
            'Tight / Normal',
            'Strut Leak',
            'Steering Play / Knock',
            'Pulls Left / Right',
          ],
        ),
        MechanicalCheckItem(
          key: 'brakes_condition',
          group: 'Common Chassis: Suspension, Steering & Brakes',
          label: 'Brakes Condition (Pedal Bite, Discs & Handbrake / EPB)',
          powertrains: <PowertrainType>[
            PowertrainType.ice,
            PowertrainType.amt,
            PowertrainType.ev,
          ],
          isMajorOnIssue: true,
          quickTags: <String>[
            'Firm Bite',
            'Spongy Pedal',
            'Squeal / Scrape',
            'Weak Handbrake / EPB',
          ],
        ),
      ];

  static List<PanelCaptureRecord> buildDefaultPanels(
      PowertrainType powertrain) {
    final isEv = powertrain == PowertrainType.ev;
    return <PanelCaptureRecord>[
      // Front (4)
      const PanelCaptureRecord(
        panelKey: 'front_bumper',
        panelGroup: 'Front',
        title: 'Front Bumper & Grille',
        framingTip:
            'Capture dead-center and 45-degree corners to inspect lip scrapes and sensor alignment.',
      ),
      const PanelCaptureRecord(
        panelKey: 'bonnet',
        panelGroup: 'Front',
        title: 'Bonnet / Hood',
        paintPanelKey: 'bonnet',
        framingTip:
            'Use a low 45-degree reflection angle to reveal transit dings or clearcoat haze.',
      ),
      const PanelCaptureRecord(
        panelKey: 'front_windshield',
        panelGroup: 'Front',
        title: 'Front Windshield & Wipers',
        framingTip:
            'Check edges for stone chips, VIN etching clarity, and wiper cowl fitment.',
      ),
      const PanelCaptureRecord(
        panelKey: 'headlamps_drls',
        panelGroup: 'Front',
        title: 'Headlamps & DRL Assembly',
        framingTip:
            'Inspect lenses for condensation, micro-scratches, and bumper-to-lamp gap symmetry.',
      ),
      // Left Side (4)
      const PanelCaptureRecord(
        panelKey: 'fl_fender',
        panelGroup: 'Left Side',
        title: 'Front-Left Fender & Wheel Arch',
        paintPanelKey: 'fl_fender',
        framingTip:
            'Frame fender-to-bonnet and fender-to-door shut lines at 45 degrees.',
      ),
      const PanelCaptureRecord(
        panelKey: 'fl_door',
        panelGroup: 'Left Side',
        title: 'Front-Left Door & ORVM',
        paintPanelKey: 'fl_door',
        framingTip:
            'Stand 2 meters back at waist height to catch vertical reflection ripples.',
      ),
      const PanelCaptureRecord(
        panelKey: 'rl_door',
        panelGroup: 'Left Side',
        title: 'Rear-Left Door & Rocker Sill',
        paintPanelKey: 'rl_door',
        framingTip:
            'Inspect lower rocker cladding and door-handle recess for fingernail or transit marks.',
      ),
      const PanelCaptureRecord(
        panelKey: 'left_quarter',
        panelGroup: 'Left Side',
        title: 'Left Rear Quarter Panel',
        paintPanelKey: 'left_quarter',
        framingTip:
            'Capture C-pillar seam, fuel/charge flap flushness, and tail-lamp transition.',
      ),
      // Rear (4)
      const PanelCaptureRecord(
        panelKey: 'rear_bumper',
        panelGroup: 'Rear',
        title: 'Rear Bumper & Diffuser',
        framingTip:
            'Inspect loading lip, parking sensors, reflectors, and diffuser tabs.',
      ),
      const PanelCaptureRecord(
        panelKey: 'tailgate_boot',
        panelGroup: 'Rear',
        title: 'Tailgate / Boot Lid',
        paintPanelKey: 'boot',
        framingTip:
            'Check badge alignment, rear camera lens, and left/right shut-line symmetry.',
      ),
      const PanelCaptureRecord(
        panelKey: 'rear_glass',
        panelGroup: 'Rear',
        title: 'Rear Windshield & Spoiler',
        framingTip:
            'Verify defogger lines, high-mount stop lamp, and spoiler edge paint.',
      ),
      const PanelCaptureRecord(
        panelKey: 'taillamps',
        panelGroup: 'Rear',
        title: 'Tail Lamps & Light Bar',
        framingTip:
            'Check for moisture ingress, lens crazing, and flush body alignment.',
      ),
      // Right Side (4)
      const PanelCaptureRecord(
        panelKey: 'fr_fender',
        panelGroup: 'Right Side',
        title: 'Front-Right Fender & Wheel Arch',
        paintPanelKey: 'fr_fender',
        framingTip:
            'Frame fender-to-bonnet seam and inspect alloy rim lip for curb rash.',
      ),
      const PanelCaptureRecord(
        panelKey: 'fr_door',
        panelGroup: 'Right Side',
        title: 'Front-Right Door & ORVM',
        paintPanelKey: 'fr_door',
        framingTip:
            'Capture 45-degree reflection sweep across the beltline crease.',
      ),
      const PanelCaptureRecord(
        panelKey: 'rr_door',
        panelGroup: 'Right Side',
        title: 'Rear-Right Door & Rocker Sill',
        paintPanelKey: 'rr_door',
        framingTip:
            'Check lower sill edges and B-pillar gloss trim for swirl marks.',
      ),
      const PanelCaptureRecord(
        panelKey: 'right_quarter',
        panelGroup: 'Right Side',
        title: 'Right Rear Quarter Panel',
        paintPanelKey: 'right_quarter',
        framingTip:
            'Check quarter-to-bumper corner fit and wheel arch liner fasteners.',
      ),
      // Roof & Interior (3)
      const PanelCaptureRecord(
        panelKey: 'roof_sunroof',
        panelGroup: 'Roof & Interior',
        title: 'Roof Panel & Sunroof Glass',
        paintPanelKey: 'roof',
        framingTip:
            'Capture elevated corner angle to spot hail dimples, rail alignment, and seal sit.',
      ),
      const PanelCaptureRecord(
        panelKey: 'cabin_front',
        panelGroup: 'Roof & Interior',
        title: 'Front Cockpit, Dash & Infotainment',
        framingTip:
            'Capture steering trim, cluster screen, and center console for scuffs.',
      ),
      const PanelCaptureRecord(
        panelKey: 'cabin_rear_boot',
        panelGroup: 'Roof & Interior',
        title: 'Rear Seats, Headliner & Boot Bay',
        framingTip:
            'Verify upholstery stitching, spare kit/inflator, and parcel tray fitment.',
      ),
      // Powertrain / Underbody (3)
      PanelCaptureRecord(
        panelKey: 'powertrain_bay',
        panelGroup: 'Powertrain & Underbody',
        title: isEv
            ? 'Frunk, Inverter & HV Orange Cabling'
            : 'Engine Bay, Fluids & Belt Routing',
        framingTip: isEv
            ? 'Check orange HV loom clips, coolant reservoir level, and 12V auxiliary terminals.'
            : 'Verify coolant/brake fluid levels, hose clamps, and dry valve-cover seams.',
      ),
      PanelCaptureRecord(
        panelKey: 'charge_or_drivetrain',
        panelGroup: 'Powertrain & Underbody',
        title: isEv
            ? 'CCS2 Charging Port & Flap Seal'
            : (powertrain == PowertrainType.amt
                ? 'AMT Actuator & Transmission Mounts'
                : 'Clutch, Gearbox & Exhaust Shield'),
        framingTip: isEv
            ? 'Inspect AC/DC pins, locking actuator pin, and weather gasket integrity.'
            : 'Inspect for seepage around gearbox casing, mount bolts, and heat shields.',
      ),
      PanelCaptureRecord(
        panelKey: 'underbody_skid',
        panelGroup: 'Powertrain & Underbody',
        title: isEv
            ? 'Underbody HV Battery Skid Plate'
            : 'Underbody Floor Pan & Subframe',
        framingTip: isEv
            ? 'Sweep low under both sills to verify zero scrapes or dents on the battery enclosure.'
            : 'Check sump guard, suspension arms, and underbody anti-rust coating.',
      ),
    ];
  }

  static List<PaintPanelReading> buildDefaultPaintReadings() =>
      const <PaintPanelReading>[
        PaintPanelReading(panelKey: 'bonnet', panelLabel: 'Bonnet'),
        PaintPanelReading(panelKey: 'roof', panelLabel: 'Roof'),
        PaintPanelReading(panelKey: 'fl_fender', panelLabel: 'FL Fender'),
        PaintPanelReading(panelKey: 'fr_fender', panelLabel: 'FR Fender'),
        PaintPanelReading(panelKey: 'fl_door', panelLabel: 'FL Door'),
        PaintPanelReading(panelKey: 'fr_door', panelLabel: 'FR Door'),
        PaintPanelReading(panelKey: 'rl_door', panelLabel: 'RL Door'),
        PaintPanelReading(panelKey: 'rr_door', panelLabel: 'RR Door'),
        PaintPanelReading(panelKey: 'left_quarter', panelLabel: 'L Quarter'),
        PaintPanelReading(panelKey: 'right_quarter', panelLabel: 'R Quarter'),
        PaintPanelReading(panelKey: 'boot', panelLabel: 'Boot / Tailgate'),
      ];

  static List<TyreReading> buildDefaultTyreReadings() => const <TyreReading>[
        TyreReading(positionCode: 'FL', positionLabel: 'Front Left'),
        TyreReading(positionCode: 'FR', positionLabel: 'Front Right'),
        TyreReading(positionCode: 'RL', positionLabel: 'Rear Left'),
        TyreReading(positionCode: 'RR', positionLabel: 'Rear Right'),
        TyreReading(positionCode: 'SP', positionLabel: 'Spare / Mobility'),
      ];

  static List<PanelCaptureRecord> relabelPanelsForPowertrain(
    List<PanelCaptureRecord> existing,
    PowertrainType powertrain,
  ) {
    final defaults = <String, PanelCaptureRecord>{
      for (final p in buildDefaultPanels(powertrain)) p.panelKey: p,
    };
    return existing.map((panel) {
      final template = defaults[panel.panelKey];
      if (template == null) return panel;
      return panel.copyWith(
        title: template.title,
        framingTip: template.framingTip,
      );
    }).toList();
  }
}
