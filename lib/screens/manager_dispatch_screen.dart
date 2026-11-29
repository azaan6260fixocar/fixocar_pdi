import 'package:flutter/material.dart';

import '../models/pdi_models.dart';

class ManagerDispatchScreen extends StatefulWidget {
  const ManagerDispatchScreen({
    super.key,
    required this.currentUser,
    required this.requests,
    required this.inspectors,
    required this.onAcceptRequest,
    required this.onRejectRequest,
    required this.onAllotInspector,
    required this.onSignOut,
  });

  final UserProfileRecord currentUser;
  final List<PdiRequestRecord> requests;
  final List<UserProfileRecord> inspectors;
  final ValueChanged<String> onAcceptRequest;
  final void Function(String pdiId, String reason) onRejectRequest;
  final void Function(String pdiId, UserProfileRecord inspector)
      onAllotInspector;
  final VoidCallback onSignOut;

  @override
  State<ManagerDispatchScreen> createState() => _ManagerDispatchScreenState();
}

class _ManagerDispatchScreenState extends State<ManagerDispatchScreen> {
  int _tabIndex = 0;

  List<UserProfileRecord> get _activeInspectors => widget.inspectors
      .where(
        (u) =>
            u.isActive &&
            (u.role == UserRole.inspector || u.role == UserRole.technician),
      )
      .toList();

  Future<void> _openAllotSheet(PdiRequestRecord req) async {
    final inspectors = _activeInspectors;
    await showModalBottomSheet<void>(
      context: context,
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: <Widget>[
              Text(
                'Allot ${req.pdiId} to Inspector',
                style: Theme.of(ctx).textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w800,
                    ),
              ),
              const SizedBox(height: 8),
              ...inspectors.map(
                (insp) => ListTile(
                  leading: const CircleAvatar(child: Icon(Icons.engineering)),
                  title: Text('${insp.fullName} (${insp.displayCode})'),
                  subtitle: Text('${insp.role.label} · ${insp.bayZone}'),
                  onTap: () {
                    widget.onAllotInspector(req.pdiId, insp);
                    Navigator.of(ctx).pop();
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        content: Text(
                          '${req.pdiId} allotted to ${insp.fullName}.',
                        ),
                      ),
                    );
                  },
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final pending = widget.requests
        .where((r) => r.status == PdiRequestStatus.requested)
        .toList();
    final accepted = widget.requests
        .where((r) => r.status == PdiRequestStatus.accepted)
        .toList();
    final allotted = widget.requests
        .where(
          (r) =>
              r.status == PdiRequestStatus.assigned ||
              r.status == PdiRequestStatus.inProgress ||
              r.status == PdiRequestStatus.completed,
        )
        .toList();

    final list = _tabIndex == 0
        ? pending
        : (_tabIndex == 1 ? accepted : allotted);

    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            const Text(
              'Manager Dispatch',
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
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: <Widget>[
          SegmentedButton<int>(
            segments: <ButtonSegment<int>>[
              ButtonSegment(
                value: 0,
                label: Text('Pending (${pending.length})'),
              ),
              ButtonSegment(
                value: 1,
                label: Text('Allot (${accepted.length})'),
              ),
              ButtonSegment(
                value: 2,
                label: Text('Active (${allotted.length})'),
              ),
            ],
            selected: <int>{_tabIndex},
            onSelectionChanged: (sel) => setState(() => _tabIndex = sel.first),
          ),
          const SizedBox(height: 14),
          if (list.isEmpty)
            const Card(
              child: Padding(
                padding: EdgeInsets.all(20),
                child: Text('No PDI requests in this queue.'),
              ),
            )
          else
            ...list.map(
              (req) => Card(
                margin: const EdgeInsets.only(bottom: 12),
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: <Widget>[
                          Text(
                            '${req.pdiId} · ${req.customer.customerId}',
                            style: const TextStyle(
                              fontFamily: 'monospace',
                              fontWeight: FontWeight.w700,
                              fontSize: 12,
                            ),
                          ),
                          Text(
                            req.status.label,
                            style: const TextStyle(
                              fontWeight: FontWeight.w700,
                              fontSize: 12,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text(
                        '${req.make} ${req.model} ${req.variant} (${req.powertrain.code})',
                        style: const TextStyle(
                          fontWeight: FontWeight.w800,
                          fontSize: 15,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'Customer: ${req.customer.name} · ${req.customer.phone}',
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                      Text(
                        '${req.dealershipLocation} · ${req.scheduledSlot}',
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                      if (req.assignedInspectorName != null) ...<Widget>[
                        const SizedBox(height: 4),
                        Text(
                          'Assigned: ${req.assignedInspectorName}',
                          style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: Color(0xFF1D4ED8),
                          ),
                        ),
                      ],
                      const SizedBox(height: 10),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.end,
                        children: <Widget>[
                          if (req.status == PdiRequestStatus.requested) ...<Widget>[
                            OutlinedButton(
                              onPressed: () => widget.onRejectRequest(
                                req.pdiId,
                                'Requested slot unavailable',
                              ),
                              child: const Text('Decline'),
                            ),
                            const SizedBox(width: 8),
                            FilledButton(
                              onPressed: () {
                                widget.onAcceptRequest(req.pdiId);
                                setState(() => _tabIndex = 1);
                              },
                              child: const Text('Accept Request'),
                            ),
                          ],
                          if (req.status == PdiRequestStatus.accepted ||
                              req.status == PdiRequestStatus.assigned)
                            FilledButton.icon(
                              onPressed: () => _openAllotSheet(req),
                              icon: const Icon(Icons.person_add_alt_1, size: 18),
                              label: Text(
                                req.status == PdiRequestStatus.accepted
                                    ? 'Allot Inspector'
                                    : 'Reassign',
                              ),
                            ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
