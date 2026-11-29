import 'dart:io';
import 'dart:typed_data';

import 'package:image/image.dart' as img;
import 'package:supabase_flutter/supabase_flutter.dart';

import '../config/app_config.dart';

/// Canonical bucket names created by `supabase/migrations/001_pdi_schema.sql`.
abstract final class PdiStorageBuckets {
  static const String media = 'pdi-media';
  static const String roadAudio = 'pdi-road-audio';
}

/// Normalized defect types matching the SQL check constraint in `pdi_imperfections`.
enum PdiDefectType {
  dent('dent'),
  scratch('scratch'),
  paintBlemish('paint_blemish'),
  chipCrack('chip_crack'),
  panelGap('panel_gap'),
  underbodyScrape('underbody_scrape');

  const PdiDefectType(this.dbValue);
  final String dbValue;
}

enum PdiSeverity {
  minor('minor'),
  moderate('moderate'),
  major('major');

  const PdiSeverity(this.dbValue);
  final String dbValue;
}

class PdiImperfectionPayload {
  const PdiImperfectionPayload({
    required this.defectType,
    required this.severity,
    required this.nx,
    required this.ny,
    this.pinNumber = 1,
    this.photoPath,
    this.nw,
    this.nh,
    this.note,
  });

  final PdiDefectType defectType;
  final PdiSeverity severity;
  final int pinNumber;
  final String? photoPath;
  final double nx;
  final double ny;
  final double? nw;
  final double? nh;
  final String? note;

  static double _clamp01(double value) => value.clamp(0.0, 1.0).toDouble();

  Map<String, dynamic> toRow({
    required String inspectionId,
    required String panelCaptureId,
    String? resolvedPhotoPath,
  }) {
    return <String, dynamic>{
      'inspection_id': inspectionId,
      'panel_capture_id': panelCaptureId,
      'photo_path': resolvedPhotoPath ?? photoPath,
      'pin_number': pinNumber < 1 ? 1 : pinNumber,
      'defect_type': defectType.dbValue,
      'severity': severity.dbValue,
      'nx': _clamp01(nx),
      'ny': _clamp01(ny),
      'nw': nw != null ? _clamp01(nw!) : null,
      'nh': nh != null ? _clamp01(nh!) : null,
      'note': note?.trim(),
    };
  }
}

class PdiPanelCapturePayload {
  const PdiPanelCapturePayload({
    required this.panelKey,
    required this.panelGroup,
    required this.status,
    this.photoPaths = const <String>[],
    this.videoPath,
    this.notes,
    this.imperfections = const <PdiImperfectionPayload>[],
  });

  final String panelKey;
  final String panelGroup;
  final String status; // 'pending' | 'clean' | 'flagged'
  final List<String> photoPaths;
  final String? videoPath;
  final String? notes;
  final List<PdiImperfectionPayload> imperfections;
}

class PdiInstrumentReadingsPayload {
  const PdiInstrumentReadingsPayload({
    this.paintReadings = const <String, dynamic>{},
    this.tyreReadings = const <String, dynamic>{},
    this.batteryRestingV,
    this.batteryHealthPct,
    this.chargingV,
    this.obdClean = false,
    this.obdDtcs = const <Map<String, dynamic>>[],
  });

  final Map<String, dynamic> paintReadings;
  final Map<String, dynamic> tyreReadings;
  final double? batteryRestingV;
  final double? batteryHealthPct;
  final double? chargingV;
  final bool obdClean;
  final List<Map<String, dynamic>> obdDtcs;

  Map<String, dynamic> toRow({required String inspectionId}) {
    return <String, dynamic>{
      'inspection_id': inspectionId,
      'paint_readings': paintReadings,
      'tyre_readings': tyreReadings,
      'battery_resting_v': batteryRestingV,
      'battery_health_pct': batteryHealthPct,
      'charging_v': chargingV,
      'obd_clean': obdClean,
      'obd_dtcs': obdDtcs,
    };
  }
}

class PdiAudioEventPayload {
  const PdiAudioEventPayload({
    required this.timestampSec,
    required this.eventLabel,
    this.severity = PdiSeverity.minor,
    this.note,
  });

  final double timestampSec;
  final String eventLabel;
  final PdiSeverity severity;
  final String? note;

  Map<String, dynamic> toRow({
    required String inspectionId,
    required String roadTrialAudioId,
  }) {
    return <String, dynamic>{
      'inspection_id': inspectionId,
      'road_trial_audio_id': roadTrialAudioId,
      'timestamp_sec': timestampSec < 0 ? 0.0 : timestampSec,
      'event_label': eventLabel.trim(),
      'severity': severity.dbValue,
      'note': note?.trim(),
    };
  }
}

class PdiRoadTrialAudioPayload {
  const PdiRoadTrialAudioPayload({
    this.audioPath,
    this.durationSec = 0,
    this.drivingPrompts = const <String, bool>{},
    this.notes,
    this.events = const <PdiAudioEventPayload>[],
  });

  final String? audioPath;
  final int durationSec;
  final Map<String, bool> drivingPrompts;
  final String? notes;
  final List<PdiAudioEventPayload> events;
}

/// Complete offline-first PDI session object ready to sync to Supabase.
class PdiInspectionSession {
  const PdiInspectionSession({
    required this.sessionId,
    required this.customerName,
    required this.customerPhone,
    required this.dealershipOrLocation,
    required this.vehicleMake,
    required this.vehicleModel,
    required this.vehicleVariant,
    required this.vehicleVin,
    required this.vehicleColor,
    required this.odometerKm,
    required this.powertrain,
    this.pdiCode,
    this.customerCode,
    this.customerEmail,
    this.technicianId,
    this.vinOdometerPhotoPath,
    this.toolChecks = const <String, bool>{},
    this.baselineBatteryVolts,
    this.healthScore,
    this.verdict,
    this.appVersion,
    this.status = 'completed',
    this.panelCaptures = const <PdiPanelCapturePayload>[],
    this.instrumentReadings,
    this.roadTrialAudio,
  });

  final String sessionId;
  final String? pdiCode;
  final String? customerCode;
  final String? customerEmail;
  final String? technicianId;
  final String customerName;
  final String customerPhone;
  final String dealershipOrLocation;
  final String vehicleMake;
  final String vehicleModel;
  final String vehicleVariant;
  final String vehicleVin;
  final String vehicleColor;
  final int odometerKm;
  final String powertrain; // 'ICE' | 'AMT' | 'EV'
  final String? vinOdometerPhotoPath;
  final Map<String, bool> toolChecks;
  final double? baselineBatteryVolts;
  final int? healthScore;
  final String? verdict;
  final String? appVersion;
  final String status; // 'draft' | 'completed' | 'synced'
  final List<PdiPanelCapturePayload> panelCaptures;
  final PdiInstrumentReadingsPayload? instrumentReadings;
  final PdiRoadTrialAudioPayload? roadTrialAudio;
}

class PdiSyncResult {
  const PdiSyncResult({
    required this.inspectionId,
    required this.sessionId,
    required this.panelsSynced,
    required this.imperfectionsSynced,
    required this.audioEventsSynced,
    required this.uploadedMediaPaths,
    this.uploadedAudioPath,
  });

  final String inspectionId;
  final String sessionId;
  final int panelsSynced;
  final int imperfectionsSynced;
  final int audioEventsSynced;
  final List<String> uploadedMediaPaths;
  final String? uploadedAudioPath;
}

/// Supabase client bootstrapper and offline-to-cloud PDI sync service.
///
/// Reads `SUPABASE_URL` and `SUPABASE_ANON_KEY` exclusively from [AppConfig]
/// (`--dart-define`). Never hardcode secrets or service-role keys in Dart code.
class SupabasePdiService {
  SupabasePdiService({SupabaseClient? client}) : _injectedClient = client;

  final SupabaseClient? _injectedClient;

  /// Call once in `main()` before `runApp()`.
  static Future<SupabaseClient> initialize() async {
    if (!AppConfig.hasSupabaseConfig) {
      throw StateError(
        'Supabase configuration is missing. Pass --dart-define=SUPABASE_URL=... '
        'and --dart-define=SUPABASE_ANON_KEY=... at build/run time.',
      );
    }

    final initialized = await Supabase.initialize(
      url: AppConfig.supabaseUrl.trim(),
      anonKey: AppConfig.supabaseAnonKey.trim(),
    );
    return initialized.client;
  }

  SupabaseClient get client => _injectedClient ?? Supabase.instance.client;

  /// Signs in any user via Supabase email/password authentication.
  Future<AuthResponse> signInTechnician({
    required String email,
    required String password,
  }) {
    return client.auth.signInWithPassword(
      email: email.trim().toLowerCase(),
      password: password,
    );
  }

  /// Registers a new Customer account (trigger enforces 'customer' role server-side).
  Future<AuthResponse> signUpCustomer({
    required String fullName,
    required String email,
    required String phone,
    required String password,
  }) {
    return client.auth.signUp(
      email: email.trim().toLowerCase(),
      password: password,
      data: <String, dynamic>{
        'full_name': fullName.trim(),
        'phone': phone.trim(),
      },
    );
  }

  /// Initiates Google OAuth Sign-In / Sign-Up with Android deep-link callback.
  Future<bool> signInWithGoogle() {
    return client.auth.signInWithOAuth(
      OAuthProvider.google,
      redirectTo: 'com.baycheck.pdi://login-callback',
      authScreenLaunchMode: LaunchMode.externalApplication,
    );
  }

  /// Dispatches a Supabase password reset email (never stores plaintext passwords).
  Future<void> sendPasswordResetEmail(String email) {
    return client.auth.resetPasswordForEmail(email.trim().toLowerCase());
  }

  /// Fetches the authenticated user's profile from `public.user_profiles`.
  Future<Map<String, dynamic>?> fetchCurrentUserProfileRaw() async {
    final uid = client.auth.currentUser?.id;
    if (uid == null) return null;
    final row = await client
        .from('user_profiles')
        .select('*')
        .eq('id', uid)
        .maybeSingle();
    return row;
  }

  /// Admin helper to update a user profile (role, zone, active status, rotation flag).
  Future<void> updateUserProfileRaw({
    required String userId,
    required Map<String, dynamic> updates,
  }) async {
    await client.from('user_profiles').update(updates).eq('id', userId);
  }

  /// Signs out the currently authenticated user.
  Future<void> signOutTechnician() async {
    await client.auth.signOut();
  }

  /// Fetches PDI requests allotted to [technicianEmail] joined with customer records.
  Future<List<Map<String, dynamic>>> fetchAllottedRequestsRaw({
    required String technicianEmail,
  }) async {
    final rows = await client
        .from('pdi_requests')
        .select(
          'id, pdi_code, customer_user_id, dealership_or_location, scheduled_at, '
          'vehicle_make, vehicle_model, vehicle_variant, vehicle_vin, '
          'vehicle_color, odometer_km, powertrain, status, notes, '
          'assigned_inspector_id, assigned_inspector_name, technician_email, '
          'health_score, verdict, '
          'pdi_customers(customer_code, full_name, email, phone)',
        )
        .eq('technician_email', technicianEmail.trim().toLowerCase())
        .order('scheduled_at', ascending: true);
    return List<Map<String, dynamic>>.from(rows as List<dynamic>);
  }

  /// Uploads a local photo or walk-around video file to the private `pdi-media` bucket.
  /// Returns the canonical storage object path (`<prefix>/<sessionId>/<folder>/<file>`).
  Future<String> uploadMediaFile({
    required File file,
    required String sessionId,
    required String folder,
    String? technicianPrefix,
  }) async {
    return _uploadFileToBucket(
      bucket: PdiStorageBuckets.media,
      file: file,
      sessionId: sessionId,
      folder: folder,
      technicianPrefix: technicianPrefix,
    );
  }

  /// Uploads a local road-trial audio clip to the private `pdi-road-audio` bucket.
  Future<String> uploadRoadTrialAudioFile({
    required File file,
    required String sessionId,
    String? technicianPrefix,
  }) async {
    return _uploadFileToBucket(
      bucket: PdiStorageBuckets.roadAudio,
      file: file,
      sessionId: sessionId,
      folder: 'road-trial',
      technicianPrefix: technicianPrefix,
    );
  }

  /// Creates a short-lived signed URL for viewing private bucket media.
  Future<String> createSignedUrl({
    required String bucket,
    required String storagePath,
    int expiresInSeconds = 3600,
  }) {
    return client.storage
        .from(bucket)
        .createSignedUrl(storagePath, expiresInSeconds);
  }

  /// Uploads all local files attached to [session] and upserts the full PDI
  /// hierarchy (`pdi_inspections`, `pdi_panel_captures`, `pdi_imperfections`,
  /// `pdi_instrument_readings`, `pdi_road_trial_audio`, `pdi_audio_events`).
  Future<PdiSyncResult> syncInspectionSession(
    PdiInspectionSession session,
  ) async {
    final activeUid = client.auth.currentUser?.id;
    final techPrefix = activeUid ?? session.technicianId;
    final uploadedMediaPaths = <String>[];

    // 1. Upload Step 1 VIN/odometer photo if it points to a local file on device
    final remoteVinPhotoPath = await _uploadIfLocalFile(
      rawPath: session.vinOdometerPhotoPath,
      bucket: PdiStorageBuckets.media,
      sessionId: session.sessionId,
      folder: 'intake',
      technicianPrefix: techPrefix,
      uploadedTracker: uploadedMediaPaths,
    );

    // 2. Upsert parent `pdi_inspections` record on `session_id`
    final inspectionPayload = <String, dynamic>{
      'session_id': session.sessionId,
      if (session.pdiCode != null && session.pdiCode!.trim().isNotEmpty)
        'pdi_code': session.pdiCode!.trim(),
      if (session.customerCode != null &&
          session.customerCode!.trim().isNotEmpty)
        'customer_code': session.customerCode!.trim(),
      if (session.customerEmail != null &&
          session.customerEmail!.trim().isNotEmpty)
        'customer_email': session.customerEmail!.trim().toLowerCase(),
      'technician_id': activeUid ?? session.technicianId,
      'customer_name': session.customerName.trim(),
      'customer_phone': session.customerPhone.trim(),
      'dealership_or_location': session.dealershipOrLocation.trim(),
      'vehicle_make': session.vehicleMake.trim(),
      'vehicle_model': session.vehicleModel.trim(),
      'vehicle_variant': session.vehicleVariant.trim(),
      'vehicle_vin': session.vehicleVin.trim().toUpperCase(),
      'vehicle_color': session.vehicleColor.trim(),
      'odometer_km': session.odometerKm < 0 ? 0 : session.odometerKm,
      'powertrain': session.powertrain,
      'vin_odometer_photo_path': remoteVinPhotoPath,
      'tool_checks': session.toolChecks,
      'baseline_battery_volts': session.baselineBatteryVolts,
      'health_score': session.healthScore,
      'verdict': session.verdict,
      'app_version': session.appVersion,
      'status': session.status,
    };

    final inspectionRow = await client
        .from('pdi_inspections')
        .upsert(inspectionPayload, onConflict: 'session_id')
        .select('id')
        .single();

    final inspectionId = inspectionRow['id'] as String;

    // 3. Upload panel photos/videos and upsert `pdi_panel_captures` + `pdi_imperfections`
    var panelsSynced = 0;
    var imperfectionsSynced = 0;

    // Clear previous imperfection pins for this inspection before inserting the latest set
    // so removed or renumbered pins never leave stale rows behind on re-sync.
    await client
        .from('pdi_imperfections')
        .delete()
        .eq('inspection_id', inspectionId);

    for (final panel in session.panelCaptures) {
      final pathMap = <String, String>{};
      final resolvedPhotoPaths = <String>[];

      for (final localOrRemote in panel.photoPaths) {
        final resolved = await _uploadIfLocalFile(
          rawPath: localOrRemote,
          bucket: PdiStorageBuckets.media,
          sessionId: session.sessionId,
          folder: 'panels/${panel.panelKey}',
          technicianPrefix: techPrefix,
          uploadedTracker: uploadedMediaPaths,
        );
        if (resolved != null && resolved.isNotEmpty) {
          pathMap[localOrRemote] = resolved;
          resolvedPhotoPaths.add(resolved);
        }
      }

      final resolvedVideoPath = await _uploadIfLocalFile(
        rawPath: panel.videoPath,
        bucket: PdiStorageBuckets.media,
        sessionId: session.sessionId,
        folder: 'panels/${panel.panelKey}',
        technicianPrefix: techPrefix,
        uploadedTracker: uploadedMediaPaths,
      );

      final panelRow = await client
          .from('pdi_panel_captures')
          .upsert(
            <String, dynamic>{
              'inspection_id': inspectionId,
              'panel_key': panel.panelKey,
              'panel_group': panel.panelGroup,
              'status': panel.status,
              'photo_paths': resolvedPhotoPaths,
              'video_path': resolvedVideoPath,
              'notes': panel.notes?.trim(),
            },
            onConflict: 'inspection_id,panel_key',
          )
          .select('id')
          .single();

      panelsSynced += 1;
      final panelCaptureId = panelRow['id'] as String;

      if (panel.imperfections.isNotEmpty) {
        final pinRows = panel.imperfections.map((pin) {
          final mappedPhoto =
              pin.photoPath != null ? pathMap[pin.photoPath] ?? pin.photoPath : null;
          return pin.toRow(
            inspectionId: inspectionId,
            panelCaptureId: panelCaptureId,
            resolvedPhotoPath: mappedPhoto,
          );
        }).toList(growable: false);

        await client.from('pdi_imperfections').insert(pinRows);
        imperfectionsSynced += pinRows.length;
      }
    }

    // 4. Upsert Step 3 `pdi_instrument_readings`
    if (session.instrumentReadings != null) {
      await client.from('pdi_instrument_readings').upsert(
            session.instrumentReadings!.toRow(inspectionId: inspectionId),
            onConflict: 'inspection_id',
          );
    }

    // 5. Upload road-trial audio and upsert `pdi_road_trial_audio` + `pdi_audio_events`
    String? uploadedAudioPath;
    var audioEventsSynced = 0;

    if (session.roadTrialAudio != null) {
      final roadAudio = session.roadTrialAudio!;
      uploadedAudioPath = await _uploadIfLocalFile(
        rawPath: roadAudio.audioPath,
        bucket: PdiStorageBuckets.roadAudio,
        sessionId: session.sessionId,
        folder: 'road-trial',
        technicianPrefix: techPrefix,
      );

      final audioRow = await client
          .from('pdi_road_trial_audio')
          .upsert(
            <String, dynamic>{
              'inspection_id': inspectionId,
              'audio_path': uploadedAudioPath,
              'duration_sec': roadAudio.durationSec < 0 ? 0 : roadAudio.durationSec,
              'driving_prompts': roadAudio.drivingPrompts,
              'notes': roadAudio.notes?.trim(),
            },
            onConflict: 'inspection_id',
          )
          .select('id')
          .single();

      final roadTrialAudioId = audioRow['id'] as String;

      await client
          .from('pdi_audio_events')
          .delete()
          .eq('road_trial_audio_id', roadTrialAudioId);

      if (roadAudio.events.isNotEmpty) {
        final eventRows = roadAudio.events
            .map(
              (evt) => evt.toRow(
                inspectionId: inspectionId,
                roadTrialAudioId: roadTrialAudioId,
              ),
            )
            .toList(growable: false);
        await client.from('pdi_audio_events').insert(eventRows);
        audioEventsSynced = eventRows.length;
      }
    }

    // 6. Mark parent inspection as synced once all child payloads succeed
    await client
        .from('pdi_inspections')
        .update(<String, dynamic>{'status': 'synced'})
        .eq('id', inspectionId);

    return PdiSyncResult(
      inspectionId: inspectionId,
      sessionId: session.sessionId,
      panelsSynced: panelsSynced,
      imperfectionsSynced: imperfectionsSynced,
      audioEventsSynced: audioEventsSynced,
      uploadedMediaPaths: uploadedMediaPaths,
      uploadedAudioPath: uploadedAudioPath,
    );
  }

  Future<String?> _uploadIfLocalFile({
    required String? rawPath,
    required String bucket,
    required String sessionId,
    required String folder,
    String? technicianPrefix,
    List<String>? uploadedTracker,
  }) async {
    final trimmed = rawPath?.trim();
    if (trimmed == null || trimmed.isEmpty) return null;

    // Already a Supabase storage path or remote URL
    if (!trimmed.startsWith('/') && !trimmed.contains(':\\')) {
      return trimmed;
    }

    final file = File(trimmed);
    if (!await file.exists()) {
      return trimmed;
    }

    final storagePath = await _uploadFileToBucket(
      bucket: bucket,
      file: file,
      sessionId: sessionId,
      folder: folder,
      technicianPrefix: technicianPrefix,
    );
    uploadedTracker?.add(storagePath);
    return storagePath;
  }

  Future<String> _uploadFileToBucket({
    required String bucket,
    required File file,
    required String sessionId,
    required String folder,
    String? technicianPrefix,
  }) async {
    if (!await file.exists()) {
      throw FileSystemException('Local media file not found', file.path);
    }

    final safeSession = _sanitizeSegment(sessionId);
    final safeFolder = folder
        .split('/')
        .map(_sanitizeSegment)
        .where((s) => s.isNotEmpty)
        .join('/');
    final baseName = file.uri.pathSegments.isNotEmpty
        ? file.uri.pathSegments.last
        : 'capture_${DateTime.now().millisecondsSinceEpoch}';
    final safeFileName = _sanitizeFileName(baseName);

    final prefix = technicianPrefix != null && technicianPrefix.trim().isNotEmpty
        ? '${_sanitizeSegment(technicianPrefix)}/'
        : '';
    final objectPath = '$prefix$safeSession/$safeFolder/$safeFileName';

    var bytes = await file.readAsBytes();
    final mime = _inferMimeType(safeFileName);

    if (mime.startsWith('image/') && !mime.contains('svg')) {
      try {
        final decoded = img.decodeImage(bytes);
        if (decoded != null) {
          img.Image processed = decoded;
          if (decoded.width > 1600 || decoded.height > 1600) {
            processed = img.copyResize(
              decoded,
              width: decoded.width >= decoded.height ? 1600 : null,
              height: decoded.height > decoded.width ? 1600 : null,
            );
          }
          bytes = Uint8List.fromList(img.encodeJpg(processed, quality: 80));
        }
      } catch (_) {
        // Fallback to raw bytes if decoding fails
      }
    }

    await client.storage.from(bucket).uploadBinary(
          objectPath,
          bytes,
          fileOptions: FileOptions(
            upsert: true,
            contentType: mime.startsWith('image/') ? 'image/jpeg' : mime,
          ),
        );

    return objectPath;
  }

  String _sanitizeSegment(String raw) {
    final cleaned = raw.trim().replaceAll(RegExp(r'[^A-Za-z0-9_-]'), '_');
    return cleaned.isEmpty ? 'item' : cleaned;
  }

  String _sanitizeFileName(String raw) {
    final cleaned = raw.trim().replaceAll(RegExp(r'[^A-Za-z0-9._-]'), '_');
    // Prevent hidden dotfiles or traversal tricks
    final stripped = cleaned.replaceAll(RegExp(r'\.{2,}'), '_');
    return stripped.startsWith('.') ? 'file$stripped' : stripped;
  }

  String _inferMimeType(String fileName) {
    final lower = fileName.toLowerCase();
    if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
    if (lower.endsWith('.png')) return 'image/png';
    if (lower.endsWith('.webp')) return 'image/webp';
    if (lower.endsWith('.heic')) return 'image/heic';
    if (lower.endsWith('.mp4')) return 'video/mp4';
    if (lower.endsWith('.mov')) return 'video/quicktime';
    if (lower.endsWith('.webm')) return 'video/webm';
    if (lower.endsWith('.m4a')) return 'audio/mp4';
    if (lower.endsWith('.aac')) return 'audio/aac';
    if (lower.endsWith('.mp3')) return 'audio/mpeg';
    if (lower.endsWith('.wav')) return 'audio/wav';
    if (lower.endsWith('.ogg')) return 'audio/ogg';
    return 'application/octet-stream';
  }
}
