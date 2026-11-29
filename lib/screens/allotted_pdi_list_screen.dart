import 'package:flutter/material.dart';

import '../models/pdi_models.dart';
import '../services/app_metadata_service.dart';

class AllottedPdiListScreen extends StatefulWidget {
  const AllottedPdiListScreen({
    super.key,
    required this.technician,
    required this.metadata,
    required this.requests,
    required this.onSelectRequest,
    required this.onCreateRequest,
    required this.onSignOut,
    required this.onOpenProfile,
  });

  final TechnicianAccount technician;
  final AppBuildMetadata metadata;
  final List<PdiRequestRecord> requests;
  final ValueChanged<PdiRequestRecord> onSelectRequest;
  final ValueChanged<PdiRequestRecord> onCreateRequest;
  final VoidCallback onSignOut;
  final VoidCallback onOpenProfile;

  @override
  State<AllottedPdiListScreen> createState() => _AllottedPdiListScreenState();
}

class _AllottedPdiListScreenState extends State<AllottedPdiListScreen> {
  PdiRequestStatus? _statusFilter;
  String _searchQuery = '';

  List<PdiRequestRecord> get _filteredRequests {
    final q = _searchQuery.trim().toLowerCase();
    return widget.requests.where((req) {
      if (_statusFilter != null && req.status != _statusFilter) {
        return false;
      }
      if (q.isEmpty) return true;
      return req.pdiId.toLowerCase().contains(q) ||
          req.customer.customerId.toLowerCase().contains(q) ||
          req.customer.name.toLowerCase().contains(q) ||
          req.customer.email.toLowerCase().contains(q) ||
          req.customer.phone.toLowerCase().contains(q) ||
          req.make.toLowerCase().contains(q) ||
          req.model.toLowerCase().contains(q) ||
          req.vin.toLowerCase().contains(q);
    }).toList();
  }

  Future<void> _openCreateRequestSheet() async {
    final generatedPdiId = PdiRequestRecord.generateUniquePdiId();
    final generatedCustomerId = PdiRequestRecord.generateUniqueCustomerId();

    final nameCtrl = TextEditingController();
    final emailCtrl = TextEditingController();
    final phoneCtrl = TextEditingController();
    final locationCtrl = TextEditingController();
    final makeCtrl = TextEditingController();
    final modelCtrl = TextEditingController();
    final variantCtrl = TextEditingController();
    final colorCtrl = TextEditingController();
    final vinCtrl = TextEditingController();
    final odoCtrl = TextEditingController(text: '15');
    var powertrain = PowertrainType.ev;
    String? formError;

    final created = await showModalBottomSheet<PdiRequestRecord>(
      context: context,
      isScrollControlled: true,
      builder: (sheetCtx) {
        return StatefulBuilder(
          builder: (ctx, setSheetState) {
            return Padding(
              padding: EdgeInsets.fromLTRB(
                16,
                16,
                16,
                MediaQuery.of(ctx).viewInsets.bottom + 20,
              ),
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: <Widget>[
                    Text(
                      'New Allotted PDI Request',
                      style: Theme.of(ctx).textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.w800,
                          ),
                    ),
                    const SizedBox(height: 6),
                    Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: const Color(0xFFF1F5F9),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Text(
                        'PDI ID: $generatedPdiId  ·  Customer ID: $generatedCustomerId',
                        style: const TextStyle(
                          fontFamily: 'monospace',
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: nameCtrl,
                      decoration: const InputDecoration(
                        labelText: 'Customer Full Name *',
                        border: OutlineInputBorder(),
                        isDense: true,
                      ),
                    ),
                    const SizedBox(height: 8),
                    TextField(
                      controller: emailCtrl,
                      keyboardType: TextInputType.emailAddress,
                      decoration: const InputDecoration(
                        labelText: 'Customer Email ID *',
                        border: OutlineInputBorder(),
                        isDense: true,
                      ),
                    ),
                    const SizedBox(height: 8),
                    TextField(
                      controller: phoneCtrl,
                      keyboardType: TextInputType.phone,
                      decoration: const InputDecoration(
                        labelText: 'Customer Phone / WhatsApp *',
                        border: OutlineInputBorder(),
                        isDense: true,
                      ),
                    ),
                    const SizedBox(height: 8),
                    TextField(
                      controller: locationCtrl,
                      decoration: const InputDecoration(
                        labelText: 'Dealership / Stockyard Location *',
                        border: OutlineInputBorder(),
                        isDense: true,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Row(
                      children: <Widget>[
                        Expanded(
                          child: TextField(
                            controller: makeCtrl,
                            decoration: const InputDecoration(
                              labelText: 'Make *',
                              border: OutlineInputBorder(),
                              isDense: true,
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: TextField(
                            controller: modelCtrl,
                            decoration: const InputDecoration(
                              labelText: 'Model *',
                              border: OutlineInputBorder(),
                              isDense: true,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Row(
                      children: <Widget>[
                        Expanded(
                          child: TextField(
                            controller: variantCtrl,
                            decoration: const InputDecoration(
                              labelText: 'Variant *',
                              border: OutlineInputBorder(),
                              isDense: true,
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: TextField(
                            controller: colorCtrl,
                            decoration: const InputDecoration(
                              labelText: 'Color *',
                              border: OutlineInputBorder(),
                              isDense: true,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Row(
                      children: <Widget>[
                        Expanded(
                          flex: 2,
                          child: TextField(
                            controller: vinCtrl,
                            decoration: const InputDecoration(
                              labelText: 'VIN / Chassis No. *',
                              border: OutlineInputBorder(),
                              isDense: true,
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: TextField(
                            controller: odoCtrl,
                            keyboardType: TextInputType.number,
                            decoration: const InputDecoration(
                              labelText: 'Odo (km)',
                              border: OutlineInputBorder(),
                              isDense: true,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    const Text(
                      'Powertrain (Adapts Checklist for EV vs ICE)',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 6),
                    SegmentedButton<PowertrainType>(
                      segments: PowertrainType.values
                          .map(
                            (pt) => ButtonSegment<PowertrainType>(
                              value: pt,
                              label: Text(pt.code),
                            ),
                          )
                          .toList(),
                      selected: <PowertrainType>{powertrain},
                      onSelectionChanged: (sel) =>
                          setSheetState(() => powertrain = sel.first),
                    ),
                    if (formError != null) ...<Widget>[
                      const SizedBox(height: 8),
                      Text(
                        formError!,
                        style: const TextStyle(
                          color: Color(0xFFB91C1C),
                          fontSize: 12,
                        ),
                      ),
                    ],
                    const SizedBox(height: 14),
                    FilledButton.icon(
                      onPressed: () {
                        final email = emailCtrl.text.trim();
                        if (nameCtrl.text.trim().isEmpty ||
                            !email.contains('@') ||
                            !email.contains('.') ||
                            phoneCtrl.text.trim().isEmpty ||
                            makeCtrl.text.trim().isEmpty ||
                            modelCtrl.text.trim().isEmpty) {
                          setSheetState(() {
                            formError =
                                'Fill customer name, valid email, phone, and vehicle make/model.';
                          });
                          return;
                        }
                        Navigator.of(ctx).pop(
                          PdiRequestRecord(
                            pdiId: generatedPdiId,
                            customer: CustomerRecord(
                              customerId: generatedCustomerId,
                              name: nameCtrl.text.trim(),
                              email: email.toLowerCase(),
                              phone: phoneCtrl.text.trim(),
                            ),
                            dealershipLocation: locationCtrl.text.trim().isEmpty
                                ? 'Walk-in Dealership Bay'
                                : locationCtrl.text.trim(),
                            make: makeCtrl.text.trim(),
                            model: modelCtrl.text.trim(),
                            variant: variantCtrl.text.trim().isEmpty
                                ? 'Standard'
                                : variantCtrl.text.trim(),
                            color: colorCtrl.text.trim().isEmpty
                                ? 'Factory'
                                : colorCtrl.text.trim(),
                            odometerKm: odoCtrl.text.trim().isEmpty
                                ? '15'
                                : odoCtrl.text.trim(),
                            vin: vinCtrl.text.trim().toUpperCase(),
                            powertrain: powertrain,
                            scheduledSlot: 'Now · Walk-In',
                            status: PdiRequestStatus.assigned,
                            priorityNote: powertrain == PowertrainType.ev
                                ? 'EV checklist active (no engine/clutch checks).'
                                : 'ICE/AMT full engine & drivetrain checklist.',
                          ),
                        );
                      },
                      icon: const Icon(Icons.play_arrow),
                      label: const Text('Create & Begin PDI'),
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );

    nameCtrl.dispose();
    emailCtrl.dispose();
    phoneCtrl.dispose();
    locationCtrl.dispose();
    makeCtrl.dispose();
    modelCtrl.dispose();
    variantCtrl.dispose();
    colorCtrl.dispose();
    vinCtrl.dispose();
    odoCtrl.dispose();

    if (created != null) {
      widget.onCreateRequest(created);
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final filtered = _filteredRequests;

    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            const Text(
              'Allotted PDI Queue',
              style: TextStyle(fontWeight: FontWeight.w800, fontSize: 18),
            ),
            Text(
              '${widget.technician.name} · ${widget.technician.technicianId}',
              style: theme.textTheme.bodySmall?.copyWith(
                color: theme.colorScheme.onSurfaceVariant,
              ),
            ),
          ],
        ),
        actions: <Widget>[
          IconButton(
            tooltip: 'Technician Profile & Build Info',
            icon: const Icon(Icons.verified_user_outlined),
            onPressed: widget.onOpenProfile,
          ),
          IconButton(
            tooltip: 'Sign Out',
            icon: const Icon(Icons.logout),
            onPressed: widget.onSignOut,
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _openCreateRequestSheet,
        icon: const Icon(Icons.add),
        label: const Text('New PDI'),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 88),
        children: <Widget>[
          // Search Bar
          TextField(
            decoration: const InputDecoration(
              hintText: 'Search PDI ID, Customer ID, name, email, phone or VIN',
              prefixIcon: Icon(Icons.search),
              border: OutlineInputBorder(),
              isDense: true,
              filled: true,
              fillColor: Colors.white,
            ),
            onChanged: (v) => setState(() => _searchQuery = v),
          ),
          const SizedBox(height: 10),

          // Status Filters
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: <Widget>[
                Padding(
                  padding: const EdgeInsets.only(right: 6),
                  child: ChoiceChip(
                    label: Text('All (${widget.requests.length})'),
                    selected: _statusFilter == null,
                    onSelected: (_) => setState(() => _statusFilter = null),
                  ),
                ),
                ...const <PdiRequestStatus>[
                  PdiRequestStatus.assigned,
                  PdiRequestStatus.inProgress,
                  PdiRequestStatus.completed,
                ].map((status) {
                  final count =
                      widget.requests.where((r) => r.status == status).length;
                  return Padding(
                    padding: const EdgeInsets.only(right: 6),
                    child: ChoiceChip(
                      label: Text('${status.label} ($count)'),
                      selected: _statusFilter == status,
                      onSelected: (_) => setState(() => _statusFilter = status),
                    ),
                  );
                }),
              ],
            ),
          ),
          const SizedBox(height: 12),

          if (filtered.isEmpty)
            Card(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  children: <Widget>[
                    const Icon(Icons.assignment_outlined, size: 36),
                    const SizedBox(height: 8),
                    Text(
                      'No allotted PDI requests match your filter.',
                      style: theme.textTheme.bodyMedium,
                    ),
                  ],
                ),
              ),
            )
          else
            ...filtered.map((req) {
              final isEv = req.powertrain == PowertrainType.ev;
              final statusColor = switch (req.status) {
                PdiRequestStatus.requested => const Color(0xFF92400E),
                PdiRequestStatus.accepted => const Color(0xFF1D4ED8),
                PdiRequestStatus.assigned => const Color(0xFF1D4ED8),
                PdiRequestStatus.inProgress => const Color(0xFFB45309),
                PdiRequestStatus.completed => const Color(0xFF15803D),
                PdiRequestStatus.rejected => const Color(0xFF991B1B),
              };
              final statusBg = switch (req.status) {
                PdiRequestStatus.requested => const Color(0xFFFEF3C7),
                PdiRequestStatus.accepted => const Color(0xFFDBEAFE),
                PdiRequestStatus.assigned => const Color(0xFFDBEAFE),
                PdiRequestStatus.inProgress => const Color(0xFFFEF3C7),
                PdiRequestStatus.completed => const Color(0xFFDCFCE7),
                PdiRequestStatus.rejected => const Color(0xFFFEE2E2),
              };

              return Card(
                margin: const EdgeInsets.only(bottom: 12),
                child: InkWell(
                  borderRadius: BorderRadius.circular(12),
                  onTap: () => widget.onSelectRequest(req),
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        // Top Row: PDI ID, Customer ID & Status
                        Row(
                          children: <Widget>[
                            Expanded(
                              child: Wrap(
                                spacing: 6,
                                runSpacing: 4,
                                crossAxisAlignment: WrapCrossAlignment.center,
                                children: <Widget>[
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 8,
                                      vertical: 3,
                                    ),
                                    decoration: BoxDecoration(
                                      color: const Color(0xFF0F172A),
                                      borderRadius: BorderRadius.circular(5),
                                    ),
                                    child: Text(
                                      req.pdiId,
                                      style: const TextStyle(
                                        color: Colors.white,
                                        fontFamily: 'monospace',
                                        fontSize: 11,
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                  ),
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 7,
                                      vertical: 3,
                                    ),
                                    decoration: BoxDecoration(
                                      color: const Color(0xFFE2E8F0),
                                      borderRadius: BorderRadius.circular(5),
                                    ),
                                    child: Text(
                                      req.customer.customerId,
                                      style: const TextStyle(
                                        color: Color(0xFF0F172A),
                                        fontFamily: 'monospace',
                                        fontSize: 11,
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                  ),
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 7,
                                      vertical: 3,
                                    ),
                                    decoration: BoxDecoration(
                                      color: isEv
                                          ? const Color(0xFFD1FAE5)
                                          : const Color(0xFFFEF3C7),
                                      borderRadius: BorderRadius.circular(5),
                                    ),
                                    child: Text(
                                      isEv
                                          ? 'EV Checklist'
                                          : '${req.powertrain.code} Checklist',
                                      style: TextStyle(
                                        color: isEv
                                            ? const Color(0xFF065F46)
                                            : const Color(0xFF92400E),
                                        fontSize: 11,
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 8,
                                vertical: 3,
                              ),
                              decoration: BoxDecoration(
                                color: statusBg,
                                borderRadius: BorderRadius.circular(5),
                              ),
                              child: Text(
                                req.status.label,
                                style: TextStyle(
                                  color: statusColor,
                                  fontSize: 11,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 10),

                        // Vehicle Headline
                        Text(
                          '${req.make} ${req.model} · ${req.variant}',
                          style: theme.textTheme.titleSmall?.copyWith(
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          '${req.color} · Odo ${req.odometerKm} km · VIN ${req.vin.isEmpty ? 'Pending' : req.vin}',
                          style: theme.textTheme.bodySmall?.copyWith(
                            color: theme.colorScheme.onSurfaceVariant,
                          ),
                        ),
                        const Divider(height: 18),

                        // Customer Details Linked to Customer ID
                        Row(
                          children: <Widget>[
                            const Icon(
                              Icons.person_outline,
                              size: 16,
                              color: Color(0xFF475569),
                            ),
                            const SizedBox(width: 6),
                            Expanded(
                              child: Text(
                                '${req.customer.name} · ${req.customer.phone}',
                                style: theme.textTheme.bodySmall?.copyWith(
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 4),
                        Row(
                          children: <Widget>[
                            const Icon(
                              Icons.mail_outline,
                              size: 15,
                              color: Color(0xFF475569),
                            ),
                            const SizedBox(width: 6),
                            Expanded(
                              child: Text(
                                req.customer.email,
                                style: theme.textTheme.bodySmall,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 4),
                        Row(
                          children: <Widget>[
                            const Icon(
                              Icons.location_on_outlined,
                              size: 15,
                              color: Color(0xFF475569),
                            ),
                            const SizedBox(width: 6),
                            Expanded(
                              child: Text(
                                '${req.dealershipLocation} · ${req.scheduledSlot}',
                                style: theme.textTheme.bodySmall?.copyWith(
                                  color: theme.colorScheme.onSurfaceVariant,
                                ),
                              ),
                            ),
                          ],
                        ),
                        if (req.priorityNote.isNotEmpty) ...<Widget>[
                          const SizedBox(height: 8),
                          Container(
                            width: double.infinity,
                            padding: const EdgeInsets.all(8),
                            decoration: BoxDecoration(
                              color: const Color(0xFFF8FAFC),
                              borderRadius: BorderRadius.circular(6),
                              border: Border.all(
                                color: theme.colorScheme.outlineVariant,
                              ),
                            ),
                            child: Text(
                              req.priorityNote,
                              style: theme.textTheme.bodySmall,
                            ),
                          ),
                        ],
                        const SizedBox(height: 10),
                        Align(
                          alignment: Alignment.centerRight,
                          child: FilledButton.tonalIcon(
                            onPressed: () => widget.onSelectRequest(req),
                            icon: Icon(
                              req.status == PdiRequestStatus.completed
                                  ? Icons.visibility_outlined
                                  : Icons.play_arrow,
                              size: 18,
                            ),
                            label: Text(
                              req.status == PdiRequestStatus.inProgress
                                  ? 'Resume PDI'
                                  : (req.status == PdiRequestStatus.completed
                                      ? 'Open Report'
                                      : 'Begin PDI'),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              );
            }),
        ],
      ),
    );
  }
}
