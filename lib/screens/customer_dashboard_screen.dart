import 'package:flutter/material.dart';

import '../models/pdi_models.dart';

class CustomerDashboardScreen extends StatefulWidget {
  const CustomerDashboardScreen({
    super.key,
    required this.currentUser,
    required this.vehicles,
    required this.requests,
    required this.onAddVehicle,
    required this.onSubmitPdiRequest,
    required this.onOpenCompletedReport,
    required this.onSignOut,
  });

  final UserProfileRecord currentUser;
  final List<CustomerVehicleRecord> vehicles;
  final List<PdiRequestRecord> requests;
  final ValueChanged<CustomerVehicleRecord> onAddVehicle;
  final ValueChanged<PdiRequestRecord> onSubmitPdiRequest;
  final ValueChanged<PdiRequestRecord> onOpenCompletedReport;
  final VoidCallback onSignOut;

  @override
  State<CustomerDashboardScreen> createState() =>
      _CustomerDashboardScreenState();
}

class _CustomerDashboardScreenState extends State<CustomerDashboardScreen> {
  int _tabIndex = 0;

  List<CustomerVehicleRecord> get _myVehicles => widget.vehicles
      .where(
        (v) =>
            v.ownerUserId == widget.currentUser.id ||
            (widget.currentUser.customerCode != null &&
                v.customerCode == widget.currentUser.customerCode),
      )
      .toList();

  List<PdiRequestRecord> get _myRequests => widget.requests
      .where(
        (r) =>
            r.customer.userId == widget.currentUser.id ||
            r.customer.email.toLowerCase() ==
                widget.currentUser.email.toLowerCase() ||
            (widget.currentUser.customerCode != null &&
                r.customer.customerId == widget.currentUser.customerCode),
      )
      .toList();

  Future<void> _openAddVehicleSheet() async {
    final makeCtrl = TextEditingController();
    final modelCtrl = TextEditingController();
    final variantCtrl = TextEditingController();
    final colorCtrl = TextEditingController();
    final vinCtrl = TextEditingController();
    final locationCtrl = TextEditingController();
    var powertrain = PowertrainType.ev;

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
                    'Add Vehicle to Garage',
                    style: Theme.of(sheetCtx).textTheme.titleMedium?.copyWith(
                          fontWeight: FontWeight.w800,
                        ),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: makeCtrl,
                    decoration: const InputDecoration(
                      labelText: 'Make (e.g. Tata, Hyundai) *',
                      border: OutlineInputBorder(),
                      isDense: true,
                    ),
                  ),
                  const SizedBox(height: 8),
                  TextField(
                    controller: modelCtrl,
                    decoration: const InputDecoration(
                      labelText: 'Model (e.g. Nexon.ev, Creta) *',
                      border: OutlineInputBorder(),
                      isDense: true,
                    ),
                  ),
                  const SizedBox(height: 8),
                  TextField(
                    controller: variantCtrl,
                    decoration: const InputDecoration(
                      labelText: 'Variant',
                      border: OutlineInputBorder(),
                      isDense: true,
                    ),
                  ),
                  const SizedBox(height: 8),
                  TextField(
                    controller: colorCtrl,
                    decoration: const InputDecoration(
                      labelText: 'Color',
                      border: OutlineInputBorder(),
                      isDense: true,
                    ),
                  ),
                  const SizedBox(height: 8),
                  TextField(
                    controller: vinCtrl,
                    textCapitalization: TextCapitalization.characters,
                    decoration: const InputDecoration(
                      labelText: 'VIN / Chassis Number',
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
                  const SizedBox(height: 10),
                  SegmentedButton<PowertrainType>(
                    segments: const <ButtonSegment<PowertrainType>>[
                      ButtonSegment(value: PowertrainType.ev, label: Text('EV')),
                      ButtonSegment(
                        value: PowertrainType.ice,
                        label: Text('ICE'),
                      ),
                      ButtonSegment(
                        value: PowertrainType.amt,
                        label: Text('AMT'),
                      ),
                    ],
                    selected: <PowertrainType>{powertrain},
                    onSelectionChanged: (sel) =>
                        setSheetState(() => powertrain = sel.first),
                  ),
                  const SizedBox(height: 14),
                  FilledButton(
                    onPressed: () {
                      if (makeCtrl.text.trim().isEmpty ||
                          modelCtrl.text.trim().isEmpty ||
                          locationCtrl.text.trim().isEmpty) {
                        return;
                      }
                      widget.onAddVehicle(
                        CustomerVehicleRecord(
                          id: 'veh-${DateTime.now().millisecondsSinceEpoch}',
                          ownerUserId: widget.currentUser.id,
                          customerCode: widget.currentUser.customerCode ??
                              PdiRequestRecord.generateUniqueCustomerId(),
                          make: makeCtrl.text.trim(),
                          model: modelCtrl.text.trim(),
                          variant: variantCtrl.text.trim().isEmpty
                              ? 'Standard'
                              : variantCtrl.text.trim(),
                          color: colorCtrl.text.trim().isEmpty
                              ? 'Metallic'
                              : colorCtrl.text.trim(),
                          vin: vinCtrl.text.trim().toUpperCase(),
                          registrationNo: 'New Delivery (Unregistered)',
                          odometerKm: '10',
                          powertrain: powertrain,
                          dealershipLocation: locationCtrl.text.trim(),
                        ),
                      );
                      Navigator.of(sheetCtx).pop();
                    },
                    child: const Text('Save Vehicle'),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  Future<void> _openRequestPdiSheet(CustomerVehicleRecord vehicle) async {
    final slotCtrl = TextEditingController(text: 'Tomorrow · 10:30 AM');
    final noteCtrl = TextEditingController();

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => Padding(
        padding: EdgeInsets.fromLTRB(
          16,
          16,
          16,
          MediaQuery.of(ctx).viewInsets.bottom + 20,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: <Widget>[
            Text(
              'Request PDI · ${vehicle.make} ${vehicle.model}',
              style: Theme.of(ctx).textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w800,
                  ),
            ),
            const SizedBox(height: 6),
            Text(
              '${vehicle.dealershipLocation} · ${vehicle.powertrain.code}',
              style: Theme.of(ctx).textTheme.bodySmall,
            ),
            const SizedBox(height: 12),
            TextField(
              controller: slotCtrl,
              decoration: const InputDecoration(
                labelText: 'Preferred Date & Time Slot',
                border: OutlineInputBorder(),
                isDense: true,
              ),
            ),
            const SizedBox(height: 10),
            TextField(
              controller: noteCtrl,
              maxLines: 2,
              decoration: const InputDecoration(
                labelText: 'Special Notes (Optional)',
                border: OutlineInputBorder(),
                isDense: true,
              ),
            ),
            const SizedBox(height: 14),
            FilledButton(
              onPressed: () {
                final created = PdiRequestRecord(
                  pdiId: PdiRequestRecord.generateUniquePdiId(),
                  customer: CustomerRecord(
                    customerId: widget.currentUser.customerCode ??
                        PdiRequestRecord.generateUniqueCustomerId(),
                    userId: widget.currentUser.id,
                    name: widget.currentUser.fullName,
                    email: widget.currentUser.email,
                    phone: widget.currentUser.phone,
                  ),
                  dealershipLocation: vehicle.dealershipLocation,
                  make: vehicle.make,
                  model: vehicle.model,
                  variant: vehicle.variant,
                  color: vehicle.color,
                  odometerKm: vehicle.odometerKm,
                  vin: vehicle.vin,
                  powertrain: vehicle.powertrain,
                  scheduledSlot: slotCtrl.text.trim().isEmpty
                      ? 'Tomorrow · 10:30 AM'
                      : slotCtrl.text.trim(),
                  status: PdiRequestStatus.requested,
                  priorityNote: noteCtrl.text.trim(),
                );
                widget.onSubmitPdiRequest(created);
                Navigator.of(ctx).pop();
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(
                    content: Text(
                      'PDI Request ${created.pdiId} submitted for Manager approval.',
                    ),
                  ),
                );
              },
              child: const Text('Submit PDI Request'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final myVehicles = _myVehicles;
    final myRequests = _myRequests;
    final completed = myRequests
        .where((r) => r.status == PdiRequestStatus.completed)
        .toList();
    final active = myRequests
        .where((r) => r.status != PdiRequestStatus.completed)
        .toList();

    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            const Text(
              'Customer Dashboard',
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
        onPressed: _openAddVehicleSheet,
        icon: const Icon(Icons.add),
        label: const Text('Add Vehicle'),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 90),
        children: <Widget>[
          SegmentedButton<int>(
            segments: <ButtonSegment<int>>[
              ButtonSegment(value: 0, label: Text('Active (${active.length})')),
              ButtonSegment(
                value: 1,
                label: Text('Vehicles (${myVehicles.length})'),
              ),
              ButtonSegment(
                value: 2,
                label: Text('Reports (${completed.length})'),
              ),
            ],
            selected: <int>{_tabIndex},
            onSelectionChanged: (sel) => setState(() => _tabIndex = sel.first),
          ),
          const SizedBox(height: 14),

          if (_tabIndex == 0) ...<Widget>[
            if (active.isEmpty)
              const Card(
                child: Padding(
                  padding: EdgeInsets.all(20),
                  child: Text(
                    'No active PDI requests. Add a vehicle and request a PDI to get started.',
                  ),
                ),
              )
            else
              ...active.map(
                (req) => Card(
                  margin: const EdgeInsets.only(bottom: 10),
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: <Widget>[
                            Text(
                              '${req.pdiId} · ${req.powertrain.code}',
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
                                color: Color(0xFF1D4ED8),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 6),
                        Text(
                          '${req.make} ${req.model} ${req.variant}',
                          style: const TextStyle(
                            fontWeight: FontWeight.w800,
                            fontSize: 15,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          '${req.dealershipLocation} · ${req.scheduledSlot}',
                          style: Theme.of(context).textTheme.bodySmall,
                        ),
                        if (req.assignedInspectorName != null) ...<Widget>[
                          const SizedBox(height: 6),
                          Text(
                            'Allotted Inspector: ${req.assignedInspectorName}',
                            style: const TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                ),
              ),
          ],

          if (_tabIndex == 1) ...<Widget>[
            if (myVehicles.isEmpty)
              const Card(
                child: Padding(
                  padding: EdgeInsets.all(20),
                  child: Text('No vehicles registered yet. Tap Add Vehicle.'),
                ),
              )
            else
              ...myVehicles.map(
                (veh) => Card(
                  margin: const EdgeInsets.only(bottom: 10),
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: <Widget>[
                            Text(
                              '${veh.make} ${veh.model}',
                              style: const TextStyle(
                                fontWeight: FontWeight.w800,
                                fontSize: 16,
                              ),
                            ),
                            Text(
                              veh.powertrain.code,
                              style: const TextStyle(
                                fontWeight: FontWeight.w700,
                                color: Color(0xFF1D4ED8),
                              ),
                            ),
                          ],
                        ),
                        Text(
                          '${veh.variant} · ${veh.color}',
                          style: Theme.of(context).textTheme.bodySmall,
                        ),
                        const SizedBox(height: 4),
                        Text(
                          veh.dealershipLocation,
                          style: Theme.of(context).textTheme.bodySmall,
                        ),
                        const SizedBox(height: 10),
                        Align(
                          alignment: Alignment.centerRight,
                          child: FilledButton.tonal(
                            onPressed: () => _openRequestPdiSheet(veh),
                            child: const Text('Request PDI'),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
          ],

          if (_tabIndex == 2) ...<Widget>[
            if (completed.isEmpty)
              const Card(
                child: Padding(
                  padding: EdgeInsets.all(20),
                  child: Text('No completed PDI reports yet.'),
                ),
              )
            else
              ...completed.map(
                (rep) => Card(
                  margin: const EdgeInsets.only(bottom: 10),
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: <Widget>[
                            Text(
                              rep.pdiId,
                              style: const TextStyle(
                                fontFamily: 'monospace',
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            if (rep.healthScore != null)
                              Text(
                                'Score ${rep.healthScore}/100',
                                style: const TextStyle(
                                  fontWeight: FontWeight.w800,
                                  color: Color(0xFF15803D),
                                ),
                              ),
                          ],
                        ),
                        const SizedBox(height: 4),
                        Text(
                          '${rep.make} ${rep.model} ${rep.variant}',
                          style: const TextStyle(
                            fontWeight: FontWeight.w800,
                            fontSize: 15,
                          ),
                        ),
                        if (rep.verdictLabel != null)
                          Text(
                            rep.verdictLabel!,
                            style: const TextStyle(
                              color: Color(0xFF15803D),
                              fontWeight: FontWeight.w600,
                              fontSize: 12.5,
                            ),
                          ),
                        const SizedBox(height: 6),
                        ...rep.reportHighlights.map(
                          (h) => Text(
                            '• $h',
                            style: Theme.of(context).textTheme.bodySmall,
                          ),
                        ),
                        const SizedBox(height: 10),
                        Align(
                          alignment: Alignment.centerRight,
                          child: FilledButton(
                            onPressed: () => widget.onOpenCompletedReport(rep),
                            child: const Text('Open Full Report'),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
          ],
        ],
      ),
    );
  }
}
