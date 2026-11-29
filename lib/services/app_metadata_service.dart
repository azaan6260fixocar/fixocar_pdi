import 'package:package_info_plus/package_info_plus.dart';

import '../config/app_config.dart';

/// Immutable app build metadata shown in Technician Settings and stamped
/// onto every generated PDI report footer and ML export payload.
class AppBuildMetadata {
  const AppBuildMetadata({
    required this.appName,
    required this.packageName,
    required this.versionName,
    required this.versionCode,
    required this.environment,
  });

  final String appName;
  final String packageName;
  final String versionName;
  final String versionCode;
  final AppEnvironment environment;

  /// Canonical semantic version + build number string, e.g. `1.0.0+1`.
  String get fullVersion => '$versionName+$versionCode';

  /// Compact report footer provenance line, e.g. `BayCheck PDI v1.0.0+1 (PROD)`.
  String get reportFooterLabel =>
      '$appName v$fullVersion (${environment.badgeLabel})';

  Map<String, dynamic> toJson() => <String, dynamic>{
        'app_name': appName,
        'package_name': packageName,
        'version_name': versionName,
        'version_code': versionCode,
        'full_version': fullVersion,
        'environment': environment.name,
      };
}

/// Resolves live `versionName` and `versionCode` from the compiled native
/// bundle via `package_info_plus` (reflecting `pubspec.yaml` and any
/// `--build-name` / `--build-number` CI overrides).
class AppMetadataService {
  AppMetadataService._();

  static AppBuildMetadata? _cached;

  static Future<AppBuildMetadata> load({bool forceRefresh = false}) async {
    if (_cached != null && !forceRefresh) {
      return _cached!;
    }

    final info = await PackageInfo.fromPlatform();
    final metadata = AppBuildMetadata(
      appName: info.appName.isNotEmpty ? info.appName : 'BayCheck PDI',
      packageName: info.packageName,
      versionName: info.version.isNotEmpty ? info.version : '1.0.0',
      versionCode: info.buildNumber.isNotEmpty ? info.buildNumber : '1',
      environment: AppConfig.environment,
    );
    _cached = metadata;
    return metadata;
  }
}
