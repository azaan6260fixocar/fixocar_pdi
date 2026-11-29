import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  AuthProviderType,
  CustomerVehicleRecord,
  PdiRequestRecord,
  PdiRequestStatus,
  PowertrainType,
  UserProfileRecord,
  UserRole,
} from '../types/pdi';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

let cachedClient: SupabaseClient | null = null;

export function isSupabaseWebConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

export function getSupabaseWebClient(): SupabaseClient | null {
  if (!isSupabaseWebConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return cachedClient;
}

function mapRole(raw: unknown): UserRole {
  const val = String(raw ?? '').toLowerCase();
  if (
    val === 'customer' ||
    val === 'technician' ||
    val === 'inspector' ||
    val === 'manager' ||
    val === 'admin'
  ) {
    return val;
  }
  return 'customer';
}

function mapProvider(raw: unknown): AuthProviderType {
  return String(raw ?? '').toLowerCase() === 'google' ? 'google' : 'email';
}

function mapRequestStatus(raw: unknown): PdiRequestStatus {
  const val = String(raw ?? '').toLowerCase();
  switch (val) {
    case 'requested':
      return 'Requested';
    case 'accepted':
      return 'Accepted';
    case 'assigned':
      return 'Assigned';
    case 'in_progress':
      return 'In Progress';
    case 'completed':
      return 'Completed';
    case 'rejected':
      return 'Rejected';
    default:
      return 'Requested';
  }
}

export function statusToDbValue(status: PdiRequestStatus): string {
  switch (status) {
    case 'Requested':
      return 'requested';
    case 'Accepted':
      return 'accepted';
    case 'Assigned':
      return 'assigned';
    case 'In Progress':
      return 'in_progress';
    case 'Completed':
      return 'completed';
    case 'Rejected':
      return 'rejected';
  }
}

export function mapProfileRow(row: Record<string, unknown>): UserProfileRecord {
  return {
    id: String(row.id ?? ''),
    role: mapRole(row.role),
    fullName: String(row.full_name ?? 'User'),
    email: String(row.email ?? ''),
    phone: String(row.phone ?? ''),
    customerCode: row.customer_code ? String(row.customer_code) : undefined,
    employeeCode: row.employee_code ? String(row.employee_code) : undefined,
    bayZone: row.bay_zone ? String(row.bay_zone) : undefined,
    department: row.department ? String(row.department) : undefined,
    avatarUrl: row.avatar_url ? String(row.avatar_url) : undefined,
    authProvider: mapProvider(row.auth_provider),
    isActive: row.is_active !== false,
    mustResetPassword: Boolean(row.must_reset_password),
    inviteStatus: (row.invite_status as UserProfileRecord['inviteStatus']) ?? 'active',
    lastCredentialActionAt: row.last_credential_action_at
      ? String(row.last_credential_action_at)
      : undefined,
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

export async function signInWithEmailPassword(
  email: string,
  password: string
): Promise<{ profile: UserProfileRecord | null; error: string | null }> {
  const client = getSupabaseWebClient();
  if (!client) {
    return { profile: null, error: 'Supabase is not configured for this environment.' };
  }
  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error || !data.user) {
    return { profile: null, error: error?.message ?? 'Unable to sign in.' };
  }
  const profile = await fetchCurrentUserProfile();
  return { profile, error: null };
}

export async function signUpCustomerWithEmail(params: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}): Promise<{
  profile: UserProfileRecord | null;
  requiresEmailConfirmation: boolean;
  error: string | null;
}> {
  const client = getSupabaseWebClient();
  if (!client) {
    return {
      profile: null,
      requiresEmailConfirmation: false,
      error: 'Supabase is not configured for this environment.',
    };
  }
  const { data, error } = await client.auth.signUp({
    email: params.email.trim().toLowerCase(),
    password: params.password,
    options: {
      data: {
        full_name: params.fullName.trim(),
        phone: params.phone.trim(),
      },
    },
  });
  if (error) {
    return {
      profile: null,
      requiresEmailConfirmation: false,
      error: error.message,
    };
  }
  if (!data.session) {
    return {
      profile: null,
      requiresEmailConfirmation: true,
      error: null,
    };
  }
  const profile = await fetchCurrentUserProfile();
  return { profile, requiresEmailConfirmation: false, error: null };
}

export async function signInWithGoogleOAuth(): Promise<{ error: string | null }> {
  const client = getSupabaseWebClient();
  if (!client) {
    return {
      error: 'Supabase Google OAuth requires VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
    };
  }
  const { error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
      queryParams: {
        access_type: 'offline',
        prompt: 'select_account',
      },
    },
  });
  return { error: error?.message ?? null };
}

export async function sendPasswordResetEmail(
  email: string
): Promise<{ ok: boolean; message: string }> {
  const client = getSupabaseWebClient();
  if (!client) {
    return {
      ok: true,
      message: `Password reset workflow logged for ${email} (connect Supabase to dispatch email).`,
    };
  }
  const { error } = await client.auth.resetPasswordForEmail(
    email.trim().toLowerCase(),
    { redirectTo: window.location.origin }
  );
  if (error) {
    return { ok: false, message: error.message };
  }
  return {
    ok: true,
    message: `Password reset email dispatched to ${email}.`,
  };
}

export async function signOutSupabase(): Promise<void> {
  const client = getSupabaseWebClient();
  if (!client) return;
  await client.auth.signOut();
}

export async function fetchCurrentUserProfile(): Promise<UserProfileRecord | null> {
  const client = getSupabaseWebClient();
  if (!client) return null;
  const { data: userRes } = await client.auth.getUser();
  const user = userRes.user;
  if (!user) return null;

  const { data, error } = await client
    .from('user_profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (error || !data) {
    return {
      id: user.id,
      role: 'customer',
      fullName:
        String(user.user_metadata?.full_name ?? user.user_metadata?.name ?? '') ||
        (user.email?.split('@')[0] ?? 'Customer'),
      email: user.email ?? '',
      phone: String(user.user_metadata?.phone ?? ''),
      customerCode: `CUST-${user.id.slice(0, 5).toUpperCase()}`,
      authProvider:
        user.app_metadata?.provider === 'google' ? 'google' : 'email',
      isActive: true,
      mustResetPassword: false,
      inviteStatus: 'active',
      createdAt: user.created_at ?? new Date().toISOString(),
    };
  }
  return mapProfileRow(data as Record<string, unknown>);
}

export async function syncAdminProfileUpdate(
  profile: UserProfileRecord
): Promise<void> {
  const client = getSupabaseWebClient();
  if (!client) return;
  await client
    .from('user_profiles')
    .update({
      role: profile.role,
      full_name: profile.fullName,
      phone: profile.phone,
      employee_code: profile.employeeCode ?? null,
      bay_zone: profile.bayZone ?? '',
      department: profile.department ?? '',
      is_active: profile.isActive,
      must_reset_password: profile.mustResetPassword,
      invite_status: profile.inviteStatus,
      last_credential_action_at: profile.lastCredentialActionAt ?? null,
    })
    .eq('id', profile.id);
}

export async function syncCustomerVehicleToSupabase(
  vehicle: CustomerVehicleRecord
): Promise<void> {
  const client = getSupabaseWebClient();
  if (!client) return;
  await client.from('customer_vehicles').upsert({
    id: vehicle.id,
    owner_user_id: vehicle.ownerUserId,
    customer_code: vehicle.customerCode,
    make: vehicle.make,
    model: vehicle.model,
    variant: vehicle.variant,
    color: vehicle.color,
    vin: vehicle.vinNumber,
    registration_no: vehicle.registrationNo,
    odometer_km: Number.parseInt(vehicle.odometerKm, 10) || 0,
    powertrain: vehicle.powertrain,
    dealership_or_location: vehicle.dealershipLocation,
  });
}

export async function fetchSupabasePdiRequests(): Promise<PdiRequestRecord[] | null> {
  const client = getSupabaseWebClient();
  if (!client) return null;
  const { data, error } = await client
    .from('pdi_requests')
    .select(
      '*, pdi_customers(customer_code, full_name, email, phone)'
    )
    .order('created_at', { ascending: false });
  if (error || !data) return null;

  return (data as Record<string, unknown>[]).map((row) => {
    const cust = (row.pdi_customers ?? {}) as Record<string, unknown>;
    return {
      pdiId: String(row.pdi_code ?? ''),
      customer: {
        customerId: String(cust.customer_code ?? 'CUST-00000'),
        userId: row.customer_user_id ? String(row.customer_user_id) : undefined,
        name: String(cust.full_name ?? 'Customer'),
        email: String(cust.email ?? ''),
        phone: String(cust.phone ?? ''),
      },
      vehicleId: row.vehicle_id ? String(row.vehicle_id) : undefined,
      dealershipLocation: String(row.dealership_or_location ?? ''),
      make: String(row.vehicle_make ?? ''),
      model: String(row.vehicle_model ?? ''),
      variant: String(row.vehicle_variant ?? ''),
      color: String(row.vehicle_color ?? ''),
      vinNumber: String(row.vehicle_vin ?? ''),
      odometerKm: String(row.odometer_km ?? '0'),
      powertrain: (String(row.powertrain ?? 'ICE') as PowertrainType),
      scheduledSlot: String(row.scheduled_at ?? 'Scheduled'),
      status: mapRequestStatus(row.status),
      priorityNote: row.notes ? String(row.notes) : undefined,
      assignedInspectorId: row.assigned_inspector_id
        ? String(row.assigned_inspector_id)
        : undefined,
      assignedInspectorName: row.assigned_inspector_name
        ? String(row.assigned_inspector_name)
        : undefined,
      assignedInspectorEmail: row.technician_email
        ? String(row.technician_email)
        : undefined,
      healthScore:
        typeof row.health_score === 'number' ? row.health_score : undefined,
      verdictLabel: row.verdict ? String(row.verdict) : undefined,
    };
  });
}
