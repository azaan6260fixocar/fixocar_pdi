import 'package:flutter/material.dart';

import '../config/app_config.dart';
import '../models/pdi_models.dart';
import '../services/app_metadata_service.dart';
import '../services/supabase_pdi_service.dart';

class TechnicianLoginScreen extends StatefulWidget {
  const TechnicianLoginScreen({
    super.key,
    required this.metadata,
    required this.profiles,
    required this.onAuthenticated,
    required this.onRegisterCustomer,
  });

  final AppBuildMetadata metadata;
  final List<UserProfileRecord> profiles;
  final ValueChanged<UserProfileRecord> onAuthenticated;
  final ValueChanged<UserProfileRecord> onRegisterCustomer;

  @override
  State<TechnicianLoginScreen> createState() => _TechnicianLoginScreenState();
}

class _TechnicianLoginScreenState extends State<TechnicianLoginScreen> {
  bool _isSignUpMode = false;
  final TextEditingController _nameController = TextEditingController();
  final TextEditingController _phoneController = TextEditingController();
  final TextEditingController _emailController = TextEditingController();
  final TextEditingController _passwordController = TextEditingController();
  bool _obscurePassword = true;
  bool _isSubmitting = false;
  String? _errorMessage;
  String? _noticeMessage;

  @override
  void dispose() {
    _nameController.dispose();
    _phoneController.dispose();
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _handleEmailSubmit() async {
    final email = _emailController.text.trim().toLowerCase();
    final password = _passwordController.text;

    if (email.isEmpty || !email.contains('@') || !email.contains('.')) {
      setState(() {
        _errorMessage = 'Enter a valid email address.';
        _noticeMessage = null;
      });
      return;
    }

    if (_isSignUpMode) {
      final fullName = _nameController.text.trim();
      final phone = _phoneController.text.trim();
      if (fullName.length < 2) {
        setState(() => _errorMessage = 'Enter your full name.');
        return;
      }
      if (phone.length < 8) {
        setState(() => _errorMessage = 'Enter a valid mobile / WhatsApp number.');
        return;
      }
      if (password.length < 8) {
        setState(
          () => _errorMessage = 'Choose a password with at least 8 characters.',
        );
        return;
      }

      setState(() {
        _isSubmitting = true;
        _errorMessage = null;
        _noticeMessage = null;
      });

      if (AppConfig.hasSupabaseConfig) {
        try {
          final res = await SupabasePdiService().signUpCustomer(
            fullName: fullName,
            email: email,
            phone: phone,
            password: password,
          );
          if (!mounted) return;
          if (res.session == null) {
            setState(() {
              _isSubmitting = false;
              _isSignUpMode = false;
              _noticeMessage =
                  'Confirmation email sent to $email. Verify your inbox, then sign in.';
            });
            return;
          }
          final row = await SupabasePdiService().fetchCurrentUserProfileRaw();
          if (!mounted) return;
          final profile = row != null
              ? UserProfileRecord.fromSupabaseRow(row)
              : UserProfileRecord(
                  id: res.user?.id ?? 'usr-cust-${DateTime.now().millisecondsSinceEpoch}',
                  role: UserRole.customer,
                  customerCode: PdiRequestRecord.generateUniqueCustomerId(),
                  fullName: fullName,
                  email: email,
                  phone: phone,
                  authProvider: 'email',
                  isCloudAuthenticated: true,
                );
          widget.onRegisterCustomer(profile);
          widget.onAuthenticated(profile);
          return;
        } catch (err) {
          if (!mounted) return;
          setState(() {
            _isSubmitting = false;
            _errorMessage = 'Sign-up failed: $err';
          });
          return;
        }
      }

      // Local preview Customer self-registration (strictly customer role)
      final created = UserProfileRecord(
        id: 'usr-cust-${DateTime.now().millisecondsSinceEpoch}',
        role: UserRole.customer,
        customerCode: PdiRequestRecord.generateUniqueCustomerId(),
        fullName: fullName,
        email: email,
        phone: phone,
        authProvider: 'email',
      );
      if (!mounted) return;
      setState(() => _isSubmitting = false);
      widget.onRegisterCustomer(created);
      widget.onAuthenticated(created);
      return;
    }

    // Sign-In Flow
    if (password.length < 6) {
      setState(
        () => _errorMessage = 'Enter your password (minimum 6 characters).',
      );
      return;
    }

    setState(() {
      _isSubmitting = true;
      _errorMessage = null;
      _noticeMessage = null;
    });

    if (AppConfig.hasSupabaseConfig) {
      try {
        final response = await SupabasePdiService().signInTechnician(
          email: email,
          password: password,
        );
        final user = response.user;
        if (!mounted) return;
        if (user != null) {
          final row = await SupabasePdiService().fetchCurrentUserProfileRaw();
          if (!mounted) return;
          final profile = row != null
              ? UserProfileRecord.fromSupabaseRow(row)
              : UserProfileRecord(
                  id: user.id,
                  role: UserRole.customer,
                  customerCode: PdiRequestRecord.generateUniqueCustomerId(),
                  fullName: (user.userMetadata?['full_name'] as String?) ??
                      _deriveNameFromEmail(email),
                  email: email,
                  phone: (user.userMetadata?['phone'] as String?) ?? '',
                  isCloudAuthenticated: true,
                );
          if (!profile.isActive) {
            setState(() {
              _isSubmitting = false;
              _errorMessage =
                  'This account is suspended. Contact your System Administrator.';
            });
            return;
          }
          widget.onAuthenticated(profile);
          return;
        }
      } catch (err) {
        if (!mounted) return;
        setState(() {
          _isSubmitting = false;
          _errorMessage =
              'Sign-in failed ($err). Check credentials or use Quick Role Preview below.';
        });
        return;
      }
    }

    // Local preview match against known profiles
    if (!mounted) return;
    setState(() => _isSubmitting = false);
    final match = widget.profiles.where(
      (u) => u.email.toLowerCase() == email,
    );
    if (match.isEmpty) {
      setState(() {
        _errorMessage =
            'No account found for $email. Switch to Customer Sign Up or select a preview role below.';
      });
      return;
    }
    final account = match.first;
    if (!account.isActive) {
      setState(() {
        _errorMessage =
            'This account is currently suspended by an administrator.';
      });
      return;
    }
    widget.onAuthenticated(account);
  }

  Future<void> _handleGoogleSignIn() async {
    setState(() {
      _errorMessage = null;
      _noticeMessage = null;
    });

    if (AppConfig.hasSupabaseConfig) {
      setState(() => _isSubmitting = true);
      try {
        await SupabasePdiService().signInWithGoogle();
        if (mounted) {
          setState(() {
            _isSubmitting = false;
            _noticeMessage =
                'Complete Google authentication in your browser to return to BayCheck PDI.';
          });
        }
      } catch (err) {
        if (mounted) {
          setState(() {
            _isSubmitting = false;
            _errorMessage = 'Google sign-in could not start: $err';
          });
        }
      }
      return;
    }

    // Offline preview Google chooser sheet
    final googleProfiles = widget.profiles
        .where((u) => u.authProvider == 'google' && u.isActive)
        .toList();
    if (!mounted) return;
    await showModalBottomSheet<void>(
      context: context,
      builder: (ctx) {
        return SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 20),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: <Widget>[
                Text(
                  'Choose a Google Account (Preview)',
                  style: Theme.of(ctx).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w800,
                      ),
                ),
                const SizedBox(height: 8),
                ...googleProfiles.map(
                  (acc) => ListTile(
                    leading: const CircleAvatar(
                      child: Icon(Icons.g_mobiledata, size: 28),
                    ),
                    title: Text(acc.fullName),
                    subtitle: Text('${acc.email} · ${acc.role.label}'),
                    onTap: () {
                      Navigator.of(ctx).pop();
                      widget.onAuthenticated(acc);
                    },
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  String _deriveNameFromEmail(String email) {
    final local = email.split('@').first;
    final parts = local
        .split(RegExp(r'[._-]+'))
        .where((p) => p.isNotEmpty)
        .map((p) => '${p[0].toUpperCase()}${p.substring(1).toLowerCase()}');
    final joined = parts.join(' ');
    return joined.isEmpty ? 'BayCheck User' : joined;
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final previewAccounts = <UserProfileRecord>[
      for (final role in UserRole.values)
        ...widget.profiles.where((u) => u.role == role && u.isActive).take(1),
    ];

    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(20),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 460),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: <Widget>[
                  Container(
                    padding: const EdgeInsets.all(18),
                    decoration: BoxDecoration(
                      color: const Color(0xFF0F172A),
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: Row(
                      children: <Widget>[
                        Container(
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            color: const Color(0xFF1E293B),
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: const Icon(
                            Icons.verified_user,
                            color: Color(0xFF38BDF8),
                            size: 24,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: <Widget>[
                              const Text(
                                'BayCheck PDI',
                                style: TextStyle(
                                  color: Colors.white,
                                  fontSize: 19,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                              Text(
                                'Customer · Manager · Inspector · Admin Portal',
                                style: TextStyle(
                                  color: Colors.white.withAlpha(190),
                                  fontSize: 11.5,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),

                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(18),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: <Widget>[
                          SegmentedButton<bool>(
                            segments: const <ButtonSegment<bool>>[
                              ButtonSegment<bool>(
                                value: false,
                                label: Text('Sign In'),
                              ),
                              ButtonSegment<bool>(
                                value: true,
                                label: Text('Customer Sign Up'),
                              ),
                            ],
                            selected: <bool>{_isSignUpMode},
                            onSelectionChanged: (sel) => setState(() {
                              _isSignUpMode = sel.first;
                              _errorMessage = null;
                              _noticeMessage = null;
                            }),
                          ),
                          const SizedBox(height: 14),

                          // Google Sign-In / Sign-Up
                          OutlinedButton.icon(
                            onPressed:
                                _isSubmitting ? null : _handleGoogleSignIn,
                            icon: const Icon(Icons.g_mobiledata, size: 26),
                            label: Text(
                              _isSignUpMode
                                  ? 'Sign up with Google'
                                  : 'Continue with Google',
                            ),
                            style: OutlinedButton.styleFrom(
                              minimumSize: const Size.fromHeight(46),
                            ),
                          ),
                          const SizedBox(height: 12),
                          Row(
                            children: <Widget>[
                              const Expanded(child: Divider()),
                              Padding(
                                padding:
                                    const EdgeInsets.symmetric(horizontal: 10),
                                child: Text(
                                  'OR WITH EMAIL',
                                  style: theme.textTheme.labelSmall?.copyWith(
                                    color: theme.colorScheme.onSurfaceVariant,
                                  ),
                                ),
                              ),
                              const Expanded(child: Divider()),
                            ],
                          ),
                          const SizedBox(height: 12),

                          if (_isSignUpMode) ...<Widget>[
                            TextField(
                              controller: _nameController,
                              decoration: const InputDecoration(
                                labelText: 'Full Name',
                                prefixIcon: Icon(Icons.person_outline),
                                border: OutlineInputBorder(),
                                isDense: true,
                              ),
                            ),
                            const SizedBox(height: 10),
                            TextField(
                              controller: _phoneController,
                              keyboardType: TextInputType.phone,
                              decoration: const InputDecoration(
                                labelText: 'Mobile / WhatsApp Number',
                                prefixIcon: Icon(Icons.phone_outlined),
                                border: OutlineInputBorder(),
                                isDense: true,
                              ),
                            ),
                            const SizedBox(height: 10),
                          ],

                          TextField(
                            controller: _emailController,
                            keyboardType: TextInputType.emailAddress,
                            decoration: const InputDecoration(
                              labelText: 'Email Address',
                              prefixIcon: Icon(Icons.mail_outline),
                              border: OutlineInputBorder(),
                              isDense: true,
                            ),
                          ),
                          const SizedBox(height: 10),
                          TextField(
                            controller: _passwordController,
                            obscureText: _obscurePassword,
                            onSubmitted: (_) => _handleEmailSubmit(),
                            decoration: InputDecoration(
                              labelText: 'Password',
                              prefixIcon: const Icon(Icons.lock_outline),
                              border: const OutlineInputBorder(),
                              isDense: true,
                              suffixIcon: IconButton(
                                icon: Icon(
                                  _obscurePassword
                                      ? Icons.visibility_outlined
                                      : Icons.visibility_off_outlined,
                                ),
                                onPressed: () => setState(
                                  () => _obscurePassword = !_obscurePassword,
                                ),
                              ),
                            ),
                          ),

                          if (_errorMessage != null) ...<Widget>[
                            const SizedBox(height: 10),
                            Container(
                              padding: const EdgeInsets.all(10),
                              decoration: BoxDecoration(
                                color: const Color(0xFFFEF2F2),
                                borderRadius: BorderRadius.circular(8),
                                border: Border.all(
                                  color: const Color(0xFFFCA5A5),
                                ),
                              ),
                              child: Text(
                                _errorMessage!,
                                style: const TextStyle(
                                  color: Color(0xFF991B1B),
                                  fontSize: 12,
                                ),
                              ),
                            ),
                          ],

                          if (_noticeMessage != null) ...<Widget>[
                            const SizedBox(height: 10),
                            Container(
                              padding: const EdgeInsets.all(10),
                              decoration: BoxDecoration(
                                color: const Color(0xFFECFDF5),
                                borderRadius: BorderRadius.circular(8),
                                border: Border.all(
                                  color: const Color(0xFF6EE7B7),
                                ),
                              ),
                              child: Text(
                                _noticeMessage!,
                                style: const TextStyle(
                                  color: Color(0xFF065F46),
                                  fontSize: 12,
                                ),
                              ),
                            ),
                          ],

                          const SizedBox(height: 14),
                          FilledButton(
                            onPressed:
                                _isSubmitting ? null : _handleEmailSubmit,
                            style: FilledButton.styleFrom(
                              minimumSize: const Size.fromHeight(46),
                            ),
                            child: Text(
                              _isSubmitting
                                  ? 'Please wait...'
                                  : (_isSignUpMode
                                      ? 'Create Customer Account'
                                      : 'Sign In'),
                            ),
                          ),

                          const SizedBox(height: 16),
                          const Divider(),
                          const SizedBox(height: 8),
                          Text(
                            'Quick Role Preview (5 Roles)',
                            style: theme.textTheme.labelMedium?.copyWith(
                              fontWeight: FontWeight.w700,
                              color: theme.colorScheme.onSurfaceVariant,
                            ),
                          ),
                          const SizedBox(height: 8),
                          ...previewAccounts.map(
                            (acc) => Padding(
                              padding: const EdgeInsets.only(bottom: 6),
                              child: OutlinedButton(
                                onPressed: () => widget.onAuthenticated(acc),
                                style: OutlinedButton.styleFrom(
                                  alignment: Alignment.centerLeft,
                                  minimumSize: const Size.fromHeight(40),
                                ),
                                child: Row(
                                  children: <Widget>[
                                    Expanded(
                                      child: Text(
                                        '${acc.role.label} · ${acc.fullName}',
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                    ),
                                    Text(
                                      acc.displayCode,
                                      style: const TextStyle(
                                        fontFamily: 'monospace',
                                        fontSize: 11,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  Text(
                    'v${widget.metadata.fullVersion} · ${AppConfig.hasSupabaseConfig ? 'Supabase Connected' : 'Preview Mode'}',
                    textAlign: TextAlign.center,
                    style: theme.textTheme.bodySmall?.copyWith(
                      color: theme.colorScheme.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
