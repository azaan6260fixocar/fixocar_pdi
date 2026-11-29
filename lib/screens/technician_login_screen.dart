import 'package:flutter/material.dart';

import '../config/app_config.dart';
import '../models/pdi_models.dart';
import '../services/app_metadata_service.dart';
import '../services/supabase_pdi_service.dart';

class TechnicianLoginScreen extends StatefulWidget {
  const TechnicianLoginScreen({
    super.key,
    required this.metadata,
    required this.onLoginSuccess,
  });

  final AppBuildMetadata metadata;
  final ValueChanged<TechnicianAccount> onLoginSuccess;

  @override
  State<TechnicianLoginScreen> createState() => _TechnicianLoginScreenState();
}

class _TechnicianLoginScreenState extends State<TechnicianLoginScreen> {
  final TextEditingController _emailController =
      TextEditingController(text: 'arjun.menon@baycheckpdi.in');
  final TextEditingController _passwordController = TextEditingController();
  bool _obscurePassword = true;
  bool _isSubmitting = false;
  String? _errorMessage;

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _handleSignIn() async {
    final email = _emailController.text.trim();
    final password = _passwordController.text;

    if (email.isEmpty || !email.contains('@') || !email.contains('.')) {
      setState(() {
        _errorMessage = 'Enter a valid technician email address.';
      });
      return;
    }

    if (password.length < 4) {
      setState(() {
        _errorMessage = 'Enter your technician password (at least 4 characters).';
      });
      return;
    }

    setState(() {
      _isSubmitting = true;
      _errorMessage = null;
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
          final fullName = (user.userMetadata?['full_name'] as String?) ??
              _deriveNameFromEmail(email);
          final techCode = (user.userMetadata?['technician_code'] as String?) ??
              'TECH-${user.id.substring(0, 6).toUpperCase()}';
          final bayZone = (user.userMetadata?['bay_zone'] as String?) ??
              'Assigned Stockyard Zone';
          widget.onLoginSuccess(
            TechnicianAccount(
              technicianId: techCode,
              name: fullName,
              email: email.toLowerCase(),
              bayZone: bayZone,
              isCloudAuthenticated: true,
            ),
          );
          return;
        }
      } catch (err) {
        if (!mounted) return;
        setState(() {
          _isSubmitting = false;
          _errorMessage =
              'Cloud login failed ($err). Check credentials or continue in Offline Field Mode below.';
        });
        return;
      }
    }

    // Local / offline technician dispatch sign-in when Supabase Auth is not configured
    if (!mounted) return;
    setState(() => _isSubmitting = false);
    widget.onLoginSuccess(
      TechnicianAccount(
        technicianId: 'TECH-BLR-018',
        name: _deriveNameFromEmail(email),
        email: email.toLowerCase(),
        bayZone: 'Bengaluru East · EV & ICE Yards',
        isCloudAuthenticated: false,
      ),
    );
  }

  void _handleQuickDemoLogin() {
    widget.onLoginSuccess(
      const TechnicianAccount(
        technicianId: 'TECH-BLR-018',
        name: 'Arjun Menon',
        email: 'arjun.menon@baycheckpdi.in',
        bayZone: 'Bengaluru East · EV & ICE Yards',
        isCloudAuthenticated: false,
      ),
    );
  }

  String _deriveNameFromEmail(String email) {
    final local = email.split('@').first;
    final parts = local
        .split(RegExp(r'[._-]+'))
        .where((p) => p.isNotEmpty)
        .map((p) => '${p[0].toUpperCase()}${p.substring(1).toLowerCase()}');
    final joined = parts.join(' ');
    return joined.isEmpty ? 'Field Technician' : joined;
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(20),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 440),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: <Widget>[
                  // Brand Hero Card
                  Container(
                    padding: const EdgeInsets.all(20),
                    decoration: BoxDecoration(
                      color: const Color(0xFF0F172A),
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        Row(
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
                                size: 26,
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
                                      fontSize: 20,
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                  Text(
                                    'Field Technician Inspection Terminal',
                                    style: TextStyle(
                                      color: Colors.white.withAlpha(185),
                                      fontSize: 12,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 8,
                                vertical: 4,
                              ),
                              decoration: BoxDecoration(
                                color: const Color(0xFF1E293B),
                                borderRadius: BorderRadius.circular(6),
                              ),
                              child: Text(
                                widget.metadata.environment.badgeLabel,
                                style: const TextStyle(
                                  color: Color(0xFF38BDF8),
                                  fontSize: 10,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 14),
                        Text(
                          'Sign in to view your allotted PDI requests, linked customer profiles, EV/ICE adaptive checklists, and live camera capture.',
                          style: TextStyle(
                            color: Colors.white.withAlpha(200),
                            fontSize: 12.5,
                            height: 1.4,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),

                  // Login Form Card
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(20),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: <Widget>[
                          Text(
                            'Technician Sign In',
                            style: theme.textTheme.titleMedium?.copyWith(
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            AppConfig.hasSupabaseConfig
                                ? 'Authenticate with your Supabase technician account to load your allotted queue.'
                                : 'Enter your technician credentials or open your allotted dispatch queue directly.',
                            style: theme.textTheme.bodySmall?.copyWith(
                              color: theme.colorScheme.onSurfaceVariant,
                            ),
                          ),
                          const SizedBox(height: 16),
                          TextField(
                            controller: _emailController,
                            keyboardType: TextInputType.emailAddress,
                            autofillHints: const <String>[AutofillHints.email],
                            decoration: const InputDecoration(
                              labelText: 'Technician Email ID',
                              prefixIcon: Icon(Icons.mail_outline),
                              border: OutlineInputBorder(),
                            ),
                          ),
                          const SizedBox(height: 12),
                          TextField(
                            controller: _passwordController,
                            obscureText: _obscurePassword,
                            autofillHints: const <String>[
                              AutofillHints.password,
                            ],
                            onSubmitted: (_) => _handleSignIn(),
                            decoration: InputDecoration(
                              labelText: 'Password',
                              prefixIcon: const Icon(Icons.lock_outline),
                              border: const OutlineInputBorder(),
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
                          const SizedBox(height: 16),
                          FilledButton.icon(
                            onPressed: _isSubmitting ? null : _handleSignIn,
                            icon: _isSubmitting
                                ? const SizedBox(
                                    width: 16,
                                    height: 16,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                      color: Colors.white,
                                    ),
                                  )
                                : const Icon(Icons.login),
                            label: Text(
                              _isSubmitting
                                  ? 'Signing In...'
                                  : 'Sign In to Allotted Queue',
                            ),
                            style: FilledButton.styleFrom(
                              minimumSize: const Size.fromHeight(48),
                            ),
                          ),
                          const SizedBox(height: 10),
                          OutlinedButton.icon(
                            onPressed:
                                _isSubmitting ? null : _handleQuickDemoLogin,
                            icon: const Icon(Icons.engineering_outlined),
                            label: const Text(
                              'Continue as Field Technician (Offline Preview)',
                            ),
                            style: OutlinedButton.styleFrom(
                              minimumSize: const Size.fromHeight(44),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    'Build v${widget.metadata.fullVersion} · ${widget.metadata.environment.name.toUpperCase()} · ${AppConfig.hasSupabaseConfig ? 'Cloud Sync Ready' : 'Offline Mode'}',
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
