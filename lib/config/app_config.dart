/// Runtime build configuration injected exclusively via `--dart-define`
/// or `--dart-define-from-file` (git-ignored).
///
/// SECURITY BOUNDARY:
/// Never place private API keys, Supabase `service_role` keys, database
/// credentials, or signing secrets in Dart source or `--dart-define` flags.
/// Only pass public, RLS-scoped client identifiers (such as `SUPABASE_ANON_KEY`)
/// and base endpoints.
enum AppEnvironment {
  development('development', 'DEV'),
  staging('staging', 'STAGING'),
  production('production', 'PROD');

  const AppEnvironment(this.name, this.badgeLabel);

  final String name;
  final String badgeLabel;

  static AppEnvironment parse(String raw) {
    switch (raw.trim().toLowerCase()) {
      case 'prod':
      case 'production':
        return AppEnvironment.production;
      case 'stage':
      case 'staging':
        return AppEnvironment.staging;
      default:
        return AppEnvironment.development;
    }
  }
}

class AppConfig {
  const AppConfig._();

  static const String rawEnvName = String.fromEnvironment(
    'ENV_NAME',
    defaultValue: 'development',
  );

  static const String supabaseUrl = String.fromEnvironment(
    'SUPABASE_URL',
    defaultValue: '',
  );

  /// Public anon/publishable client key only (protected by Row-Level Security).
  /// Never pass a service-role secret key here.
  static const String supabaseAnonKey = String.fromEnvironment(
    'SUPABASE_ANON_KEY',
    defaultValue: '',
  );

  static const String apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: '',
  );

  static AppEnvironment get environment => AppEnvironment.parse(rawEnvName);

  static String get envName => environment.name;

  static String get envBadgeLabel => environment.badgeLabel;

  static bool get isProduction => environment == AppEnvironment.production;

  static bool get hasSupabaseConfig =>
      _isSafeHttpUrl(supabaseUrl, requireHttps: isProduction) &&
      supabaseAnonKey.trim().isNotEmpty;

  static bool get hasApiBaseUrl =>
      _isSafeHttpUrl(apiBaseUrl, requireHttps: isProduction);

  static bool _isSafeHttpUrl(String value, {required bool requireHttps}) {
    final trimmed = value.trim();
    if (trimmed.isEmpty) return false;
    final uri = Uri.tryParse(trimmed);
    if (uri == null || !uri.hasAuthority) return false;
    if (requireHttps) return uri.scheme == 'https';
    return uri.scheme == 'https' || uri.scheme == 'http';
  }

  /// Validates required public runtime values during app startup without
  /// logging any key material.
  static List<String> validateForRelease() {
    final missing = <String>[];
    if (!hasApiBaseUrl) {
      missing.add(
        isProduction
            ? 'API_BASE_URL (must be https:// in production)'
            : 'API_BASE_URL',
      );
    }
    if (!hasSupabaseConfig) {
      missing.add('SUPABASE_URL / SUPABASE_ANON_KEY');
    }
    return missing;
  }
}
