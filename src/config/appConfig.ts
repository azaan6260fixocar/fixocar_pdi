export type AppEnvName = 'development' | 'staging' | 'production';

export interface AppBuildMetadata {
  appName: string;
  packageName: string;
  versionName: string;
  versionCode: string;
  fullVersion: string;
  envName: AppEnvName;
  envBadgeLabel: 'DEV' | 'STAGING' | 'PROD';
}

export interface TechnicianProfile {
  name: string;
  inspectorId: string;
}

function parseEnvName(raw: string | undefined): AppEnvName {
  const normalized = (raw ?? '').trim().toLowerCase();
  if (normalized === 'prod' || normalized === 'production') return 'production';
  if (normalized === 'stage' || normalized === 'staging') return 'staging';
  return 'development';
}

function getEnvBadgeLabel(env: AppEnvName): 'DEV' | 'STAGING' | 'PROD' {
  if (env === 'production') return 'PROD';
  if (env === 'staging') return 'STAGING';
  return 'DEV';
}

function isSafeHttpUrl(raw: string | undefined, requireHttps: boolean): boolean {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (requireHttps) return parsed.protocol === 'https:';
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const envName = parseEnvName(import.meta.env.VITE_ENV_NAME);
const versionName =
  (import.meta.env.VITE_APP_VERSION_NAME ?? '').trim() || '1.0.0';
const versionCode =
  (import.meta.env.VITE_APP_VERSION_CODE ?? '').trim() || '1';

export const APP_BUILD_METADATA: AppBuildMetadata = {
  appName: 'BayCheck PDI',
  packageName: 'com.baycheck.pdi',
  versionName,
  versionCode,
  fullVersion: `${versionName}+${versionCode}`,
  envName,
  envBadgeLabel: getEnvBadgeLabel(envName),
};

// Public runtime endpoint presence flags only — never expose raw tokens in UI or logs.
export const APP_RUNTIME_CONFIG = {
  envName,
  envBadgeLabel: APP_BUILD_METADATA.envBadgeLabel,
  hasApiBaseUrl: isSafeHttpUrl(
    import.meta.env.VITE_API_BASE_URL,
    envName === 'production'
  ),
  hasSupabaseConfig:
    isSafeHttpUrl(
      import.meta.env.VITE_SUPABASE_URL,
      envName === 'production'
    ) && Boolean((import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim()),
} as const;

export const DEFAULT_TECHNICIAN_PROFILE: TechnicianProfile = {
  name: 'Aarav Menon',
  inspectorId: 'PDI-TECH-042',
};

export function getEnvBadgeClasses(
  badge: AppBuildMetadata['envBadgeLabel']
): string {
  if (badge === 'PROD') {
    return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  }
  if (badge === 'STAGING') {
    return 'bg-amber-50 text-amber-800 border-amber-200';
  }
  return 'bg-blue-50 text-blue-800 border-blue-200';
}
