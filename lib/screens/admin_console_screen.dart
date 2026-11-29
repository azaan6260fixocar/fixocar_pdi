import 'package:flutter/material.dart';

import '../config/app_config.dart';
import '../models/pdi_models.dart';
import '../services/supabase_pdi_service.dart';

class AdminConsoleScreen extends StatefulWidget {
  const AdminConsoleScreen({
    super.key,
    required this.currentUser,
    required this.profiles,
    required this.requests,
    required this.audits,
    required this.onCreateProfile,
    required this.onUpdateProfile,
    required this.onLaunchInspection,
    required this.onSignOut,
  });

  final UserProfileRecord currentUser;
  final List<UserProfileRecord> profiles;
  final List<PdiRequestRecord> requests;
  final List<CredentialAuditEvent> audits;
  final void Function(UserProfileRecord profile, String auditSummary)
      onCreateProfile;
  final void Function(UserProfileRecord profile, String auditSummary)
      onUpdateProfile;
  final ValueChanged<PdiRequestRecord> onLaunchInspection;
  final VoidCallback onSignOut;

  @override
  State<AdminConsoleScreen> createState() => _AdminConsoleScreenState();
}

class _AdminConsoleScreenState extends State<AdminConsoleScreen> {
  int _tabIndex = 0;

  Future<void> _openAddEmployeeSheet() async {
    final nameCtrl = TextEditingController();
    final emailCtrl = TextEditingController();
    final phoneCtrl = TextEditingController();
    final zoneCtrl = TextEditingController();
    var role = UserRole.inspector;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => StatefulBuilder(
        builder: (sheetCtx, setSheetState) {
          return Padding(
            padding: EdgeInsets.fromLTRB(
              16,
              16,
              16,
              MediaQuery.of(sheetCtx).viewInsets.bottom + 20,
            ),
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: <Widget>[
                  Text(
                    'Add Employee / User Profile',
                    style: Theme.of(sheetCtx).textTheme.titleMedium?.copyWith(
                          fontWeight: FontWeight.w800,
                        ),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: nameCtrl,
                    decoration: const InputDecoration(
                      labelText: 'Full Name *',
                      border: OutlineInputBorder(),
                      isDense: true,
                    ),
                  ),
                  const SizedBox(height: 8),
                  TextField(
                    controller: emailCtrl,
                    keyboardType: TextInputType.emailAddress,
                    decoration: const InputDecoration(
                      labelText: 'Email Address *',
                      border: OutlineInputBorder(),
                      isDense: true,
                    ),
                  ),
                  const SizedBox(height: 8),
                  TextField(
                    controller: phoneCtrl,
                    keyboardType: TextInputType.phone,
                    decoration: const InputDecoration(
                      labelText: 'Phone Number',
                      border: OutlineInputBorder(),
                      isDense: true,
                    ),
                  ),
                  const SizedBox(height: 8),
                  TextField(
                    controller: zoneCtrl,
                    decoration: const InputDecoration(
                      labelText: 'Bay Zone / Region',
                      border: OutlineInputBorder(),
                      isDense: true,
                    ),
                  ),
                  const SizedBox(height: 10),
                  DropdownButtonFormField<UserRole>(
                    value: role,
                    decoration: const InputDecoration(
                      labelText: 'Assigned Role',
                      border: OutlineInputBorder(),
                      isDense: true,
                    ),
                    items: UserRole.values
                        .map(
                          (r) => DropdownMenuItem<UserRole>(
                            value: r,
                            child: Text(r.label),
                          ),
                        )
                        .toList(),
                    onChanged: (next) {
                      if (next != null) setSheetState(() => role = next);
                    },
                  ),
                  const SizedBox(height: 14),
                  FilledButton(
                    onPressed: () {
                      final name = nameCtrl.text.trim();
                      final email = emailCtrl.text.trim().toLowerCase();
                      if (name.isEmpty || !email.contains('@')) return;
                      final created = UserProfileRecord(
                        id: 'usr-${role.dbValue}-${DateTime.now().millisecondsSinceEpoch}',
                        role: role,
                        fullName: name,
                        email: email,
                        phone: phoneCtrl.text.trim(),
                        customerCode: role == UserRole.customer
                            ? PdiRequestRecord.generateUniqueCustomerId()
                            : null,
                        employeeCode: role != UserRole.customer
                            ? UserProfileRecord.generateEmployeeCode(role)
                            : null,
                        bayZone: zoneCtrl.text.trim(),
                        inviteStatus: 'invited',
                        mustResetPassword: true,
                      );
                      widget.onCreateProfile(
                        created,
                        'Provisioned ${role.label} (${created.displayCode}) & queued invite reset email',
                      );
                      Navigator.of(sheetCtx).pop();
                    },
                    child: const Text('Create Profile & Send Invite'),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  Future<void> _sendResetLink(UserProfileRecord profile) async {
    if (AppConfig.hasSupabaseConfig) {
      try {
        await SupabasePdiService().sendPasswordResetEmail(profile.email);
      } catch (_) {
        // Record locally if offline
      }
    }
    widget.onUpdateProfile(
      profile.copyWith(inviteStatus: 'reset_pending'),
      'Dispatched Supabase password reset link to ${profile.email}',
    );
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('Password reset sent to ${profile.email}')),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            const Text(
              'Admin Master Console',
              style: TextStyle(fontWeight: FontWeight.w800, fontSize: 17),
            ),
            Text(
              '${widget.currentUser.fullName} · ${widget.currentUser.displayCode}',
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ],
        ),
        actions: <Widget>[
          IconButton(
            tooltip: 'Sign Out',
            icon: const Icon(Icons.logout),
            onPressed: widget.onSignOut,
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _openAddEmployeeSheet,
        icon: const Icon(Icons.person_add),
        label: const Text('Add User'),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 90),
        children: <Widget>[
          SegmentedButton<int>(
            segments: <ButtonSegment<int>>[
              ButtonSegment(
                value: 0,
                label: Text('Profiles (${widget.profiles.length})'),
              ),
              const ButtonSegment(value: 1, label: Text('Credentials')),
              ButtonSegment(
                value: 2,
                label: Text('PDIs (${widget.requests.length})'),
              ),
            ],
            selected: <int>{_tabIndex},
            onSelectionChanged: (sel) => setState(() => _tabIndex = sel.first),
          ),
          const SizedBox(height: 14),

          if (_tabIndex == 0)
            ...widget.profiles.map(
              (u) => Card(
                margin: const EdgeInsets.only(bottom: 10),
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Row(
                        children: <Widget>[
                          Expanded(
                            child: Text(
                              '${u.fullName} (${u.displayCode})',
                              style: const TextStyle(
                                fontWeight: FontWeight.w800,
                                fontSize: 14.5,
                              ),
                            ),
                          ),
                          Text(
                            u.isActive ? 'Active' : 'Suspended',
                            style: TextStyle(
                              fontWeight: FontWeight.w700,
                              fontSize: 12,
                              color: u.isActive
                                  ? const Color(0xFF15803D)
                                  : const Color(0xFFB91C1C),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '${u.email} · ${u.authProvider.toUpperCase()}',
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                      const SizedBox(height: 8),
                      Row(
                        children: <Widget>[
                          Expanded(
                            child: DropdownButton<UserRole>(
                              isExpanded: true,
                              value: u.role,
                              items: UserRole.values
                                  .map(
                                    (r) => DropdownMenuItem<UserRole>(
                                      value: r,
                                      child: Text(r.label),
                                    ),
                                  )
                                  .toList(),
                              onChanged: u.id == widget.currentUser.id
                                  ? null
                                  : (nextRole) {
                                      if (nextRole == null ||
                                          nextRole == u.role) {
                                        return;
                                      }
                                      widget.onUpdateProfile(
                                        u.copyWith(
                                          role: nextRole,
                                          employeeCode: nextRole ==
                                                  UserRole.customer
                                              ? null
                                              : (u.employeeCode ??
                                                  UserProfileRecord
                                                      .generateEmployeeCode(
                                                    nextRole,
                                                  )),
                                        ),
                                        'Changed role for ${u.fullName} to ${nextRole.label}',
                                      );
                                    },
                            ),
                          ),
                          const SizedBox(width: 8),
                          OutlinedButton(
                            onPressed: u.id == widget.currentUser.id
                                ? null
                                : () {
                                    final nextActive = !u.isActive;
                                    widget.onUpdateProfile(
                                      u.copyWith(
                                        isActive: nextActive,
                                        inviteStatus: nextActive
                                            ? 'active'
                                            : 'suspended',
                                      ),
                                      nextActive
                                          ? 'Reactivated ${u.email}'
                                          : 'Suspended ${u.email}',
                                    );
                                  },
                            child: Text(u.isActive ? 'Suspend' : 'Activate'),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ),

          if (_tabIndex == 1) ...<Widget>[
            ...widget.profiles.map(
              (u) => Card(
                margin: const EdgeInsets.only(bottom: 10),
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Text(
                        '${u.fullName} · ${u.role.label}',
                        style: const TextStyle(fontWeight: FontWeight.w800),
                      ),
                      Text(
                        '${u.email} · Status: ${u.inviteStatus}${u.mustResetPassword ? ' · Rotation Required' : ''}',
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                      const SizedBox(height: 10),
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: <Widget>[
                          OutlinedButton.icon(
                            onPressed: () => _sendResetLink(u),
                            icon: const Icon(Icons.key, size: 16),
                            label: const Text('Send Reset Link'),
                          ),
                          OutlinedButton(
                            onPressed: () {
                              final nextFlag = !u.mustResetPassword;
                              widget.onUpdateProfile(
                                u.copyWith(mustResetPassword: nextFlag),
                                nextFlag
                                    ? 'Required password rotation for ${u.email}'
                                    : 'Cleared rotation flag for ${u.email}',
                              );
                            },
                            child: Text(
                              u.mustResetPassword
                                  ? 'Clear Rotation'
                                  : 'Force Rotate',
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ),
            if (widget.audits.isNotEmpty) ...<Widget>[
              const SizedBox(height: 12),
              Text(
                'Credential Audit Log',
                style: Theme.of(context).textTheme.titleSmall?.copyWith(
                      fontWeight: FontWeight.w800,
                    ),
              ),
              const SizedBox(height: 8),
              ...widget.audits.take(8).map(
                    (a) => Card(
                      margin: const EdgeInsets.only(bottom: 6),
                      child: ListTile(
                        dense: true,
                        title: Text(a.targetName),
                        subtitle: Text('${a.summary} · By ${a.performedByName}'),
                      ),
                    ),
                  ),
            ],
          ],

          if (_tabIndex == 2)
            ...widget.requests.map(
              (req) => Card(
                margin: const EdgeInsets.only(bottom: 10),
                child: ListTile(
                  title: Text('${req.pdiId} · ${req.make} ${req.model}'),
                  subtitle: Text(
                    '${req.customer.name} · ${req.status.label} · ${req.assignedInspectorName ?? 'Unassigned'}',
                  ),
                  trailing: FilledButton.tonal(
                    onPressed: () => widget.onLaunchInspection(req),
                    child: Text(
                      req.status == PdiRequestStatus.completed
                          ? 'Report'
                          : 'Open',
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
