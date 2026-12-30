import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../core/models/transport_models.dart';
import '../core/state/transport_controller.dart';
import '../core/theme/app_theme.dart';
import '../core/utils/transport_logic.dart';
import '../core/widgets/alert_timeline.dart';
import '../core/widgets/bus_progress_bar.dart';
import '../core/widgets/route_savings_chart.dart';
import '../core/widgets/status_widgets.dart';
import '../core/widgets/transit_map.dart';

enum _SchoolTab { routing, biometrics, alerts }

class SchoolScreen extends ConsumerStatefulWidget {
  const SchoolScreen({super.key});

  @override
  ConsumerState<SchoolScreen> createState() => _SchoolScreenState();
}

class _SchoolScreenState extends ConsumerState<SchoolScreen> {
  _SchoolTab _tab = _SchoolTab.routing;
  String _selectedMapRouteId = 'r-04';
  ScanMethod _quickMethod = ScanMethod.fingerprint;
  AlertType? _alertFilter;
  AlertType _dispatchType = AlertType.sickness;
  String _dispatchRouteId = 'r-04';
  final TextEditingController _dispatchController = TextEditingController();

  @override
  void dispose() {
    _dispatchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final s = ref.watch(transportControllerProvider);
    final c = ref.read(transportControllerProvider.notifier);
    final attSummary = calculateAttendanceSummary(s.students);
    final alertSummary = summarizeActiveAlerts(s.alerts);

    final totalDistanceSaved = s.optimizations.values
        .fold<double>(0, (sum, o) => sum + o.distanceSavedKm);
    final totalFuelSaved = s.optimizations.values
        .fold<double>(0, (sum, o) => sum + o.fuelSavedLitres);
    final totalCostSaved = s.optimizations.values
        .fold<int>(0, (sum, o) => sum + o.fuelCostSavedInr);
    final totalSkippedStops = s.optimizations.values
        .fold<int>(0, (sum, o) => sum + o.skippedStops.length);

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            'DPS PUNE · CORE CONTROL ROOM',
            style: AppTypography.mono(10.5, letterSpacing: 1.8),
          ),
          const SizedBox(height: 4),
          Text(
            'TRANSPORT SAFETY COMMAND',
            style: AppTypography.display(30),
          ),
          const SizedBox(height: 14),

          // 4-Metric KPI Grid
          Row(
            children: [
              Expanded(
                child: KpiCard(
                  label: 'RFID / Biometrics',
                  value: '${attSummary.verifiedPercent}%',
                  subtitle: '${attSummary.boarded} boarded · ${attSummary.notGoing} away',
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: KpiCard(
                  label: 'Distance Saved',
                  value: '${totalDistanceSaved.toStringAsFixed(1)} km',
                  valueColor: AppColors.brand,
                  subtitle: '$totalSkippedStops stops skipped',
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: KpiCard(
                  label: 'Fuel & Cost Saved',
                  value: '${totalFuelSaved.toStringAsFixed(2)} L',
                  valueColor: AppColors.success,
                  subtitle: '${formatINR(totalCostSaved)} saved',
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: KpiCard(
                  label: 'Active Alerts',
                  value: '${alertSummary.totalActive}',
                  valueColor:
                      alertSummary.totalActive > 0 ? AppColors.danger : AppColors.ink,
                  subtitle:
                      '${alertSummary.sickness} sick · ${alertSummary.sos} SOS · ${alertSummary.accident} acc',
                ),
              ),
            ],
          ),

          const SizedBox(height: 16),

          // Tab switcher
          Container(
            padding: const EdgeInsets.all(4),
            decoration: BoxDecoration(
              color: AppColors.tabTrack,
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: AppColors.line),
            ),
            child: Row(
              children: [
                _tabButton(_SchoolTab.routing, 'Routing'),
                _tabButton(_SchoolTab.biometrics, 'Biometrics'),
                _tabButton(
                  _SchoolTab.alerts,
                  'Alerts (${alertSummary.totalActive})',
                ),
              ],
            ),
          ),

          const SizedBox(height: 16),

          if (_tab == _SchoolTab.routing) _buildRoutingTab(s),
          if (_tab == _SchoolTab.biometrics) _buildBiometricsTab(s, c),
          if (_tab == _SchoolTab.alerts) _buildAlertsTab(s, c),

          const SizedBox(height: 24),
        ],
      ),
    );
  }

  Widget _tabButton(_SchoolTab tab, String label) {
    final active = _tab == tab;
    return Expanded(
      child: InkWell(
        borderRadius: BorderRadius.circular(7),
        onTap: () => setState(() => _tab = tab),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 9),
          decoration: BoxDecoration(
            color: active ? AppColors.surfaceElevated : Colors.transparent,
            borderRadius: BorderRadius.circular(7),
            border: active ? Border.all(color: AppColors.brandBorder) : null,
          ),
          alignment: Alignment.center,
          child: Text(
            label,
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: active ? AppColors.brand : AppColors.inkMuted,
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildRoutingTab(TransportState s) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'All-Route Optimized Fleet Map',
                  style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
                ),
                const SizedBox(height: 2),
                const Text(
                  'Absent students remove unnecessary stops; dashed lines show bypassed detours.',
                  style: TextStyle(fontSize: 11.5, color: AppColors.inkSubtle),
                ),
                const SizedBox(height: 12),
                TransitMap(
                  routes: s.routes,
                  optimizations: s.optimizations,
                  activeRouteId: _selectedMapRouteId,
                  showAllRoutes: true,
                  alerts: s.alerts,
                  height: 280,
                  onSelectRoute: (id) => setState(() => _selectedMapRouteId = id),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),
        RouteSavingsChart(
          savings: buildFleetRoundTripSavings(s.routes, s.optimizations),
        ),
        const SizedBox(height: 14),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Fuel Optimization Breakdown',
                      style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
                    ),
                    Icon(Icons.local_gas_station_rounded, size: 18, color: AppColors.success),
                  ],
                ),
                const SizedBox(height: 8),
                for (var i = 0; i < s.routes.length; i++) ...[
                  if (i > 0) const Divider(height: 22),
                  Builder(builder: (_) {
                    final route = s.routes[i];
                    final opt = s.optimizations[route.id]!;
                    return Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              '${route.code} · ${route.vehicleNumber}',
                              style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700),
                            ),
                            Text(
                              '-${opt.distanceSavedKm.toStringAsFixed(1)} km · ${opt.fuelSavedLitres.toStringAsFixed(2)} L',
                              style: const TextStyle(
                                fontSize: 11.5,
                                fontWeight: FontWeight.w700,
                                color: AppColors.success,
                              ),
                            ),
                          ],
                        ),
                        Text(
                          route.name,
                          style: const TextStyle(fontSize: 11.5, color: AppColors.inkSubtle),
                        ),
                        if (opt.skippedStops.isNotEmpty)
                          Padding(
                            padding: const EdgeInsets.only(top: 3),
                            child: Text(
                              'Skipped: ${opt.skippedStops.map((st) => st.name).join(', ')}',
                              style: const TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w600,
                                color: AppColors.warning,
                              ),
                            ),
                          ),
                        const SizedBox(height: 8),
                        SchoolBusProgressBar(
                          compact: true,
                          percent: route.progress * 100,
                          label: '${opt.activeStops.length} active stops',
                          rightText:
                              '${opt.optimizedDistanceKm.toStringAsFixed(1)} / ${opt.originalDistanceKm.toStringAsFixed(1)} km',
                          moving: s.simulationRunning &&
                              route.activeStatus != RouteActiveStatus.alert,
                          delayed: route.activeStatus == RouteActiveStatus.alert,
                        ),
                      ],
                    );
                  }),
                ],
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildBiometricsTab(TransportState s, TransportController c) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.fingerprint_rounded, size: 18, color: AppColors.brand),
                const SizedBox(width: 6),
                const Expanded(
                  child: Text(
                    'Student RFID & Biometric Roster',
                    style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
                  ),
                ),
                DropdownButton<ScanMethod>(
                  value: _quickMethod,
                  underline: const SizedBox.shrink(),
                  style: const TextStyle(fontSize: 12, color: AppColors.brand, fontWeight: FontWeight.w700),
                  items: [
                    for (final m in ScanMethod.values)
                      DropdownMenuItem(value: m, child: Text(m.shortLabel)),
                  ],
                  onChanged: (m) {
                    if (m != null) setState(() => _quickMethod = m);
                  },
                ),
              ],
            ),
            const Divider(height: 16),
            for (var i = 0; i < s.students.length; i++) ...[
              if (i > 0) const Divider(),
              Builder(builder: (_) {
                final stu = s.students[i];
                final route = s.routes.firstWhere((r) => r.id == stu.routeId);
                final stop = route.stops.firstWhere((st) => st.id == stu.stopId);
                final isAbsent = stu.attendanceStatus == AttendanceStatus.onLeave;

                final (statusText, statusColor) = switch (stu.attendanceStatus) {
                  AttendanceStatus.boarded => (
                      'Boarded (${stu.lastScanMethod?.shortLabel ?? ''})',
                      AppColors.success,
                    ),
                  AttendanceStatus.alighted => ('Alighted', AppColors.brand),
                  AttendanceStatus.onLeave => ('Not Going', AppColors.warning),
                  AttendanceStatus.awaiting => ('Awaiting Scan', AppColors.inkSubtle),
                };

                return Padding(
                  padding: const EdgeInsets.symmetric(vertical: 10),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              stu.name,
                              style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
                            ),
                            Text(
                              '${route.code} · ${stop.name}',
                              style: const TextStyle(fontSize: 11, color: AppColors.inkSubtle),
                            ),
                            Text(
                              statusText,
                              style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: statusColor),
                            ),
                          ],
                        ),
                      ),
                      if (!isAbsent) ...[
                        FilledButton(
                          style: FilledButton.styleFrom(
                            backgroundColor: AppColors.brand,
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                            minimumSize: Size.zero,
                            tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                          ),
                          onPressed: () => c.recordStudentScan(
                            stu.id,
                            AttendanceEventType.boarded,
                            _quickMethod,
                          ),
                          child: const Text('Scan', style: TextStyle(fontSize: 11)),
                        ),
                        const SizedBox(width: 6),
                        OutlinedButton(
                          style: OutlinedButton.styleFrom(
                            foregroundColor: AppColors.warning,
                            side: const BorderSide(color: AppColors.warningBorder),
                            padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 6),
                            minimumSize: Size.zero,
                            tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                          ),
                          onPressed: () => c.markStudentNotGoing(
                            stu.id,
                            'School desk marked absent',
                            source: 'School Desk',
                          ),
                          child: const Text('Absent', style: TextStyle(fontSize: 11)),
                        ),
                      ] else
                        OutlinedButton(
                          style: OutlinedButton.styleFrom(
                            foregroundColor: AppColors.brand,
                            backgroundColor: AppColors.brandSoft,
                            side: const BorderSide(color: AppColors.brandBorder),
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                            minimumSize: Size.zero,
                            tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                          ),
                          onPressed: () =>
                              c.restoreStudentGoing(stu.id, source: 'School Desk'),
                          child: const Text('Restore', style: TextStyle(fontSize: 11)),
                        ),
                    ],
                  ),
                );
              }),
            ],
          ],
        ),
      ),
    );
  }

  Widget _buildAlertsTab(TransportState s, TransportController c) {
    final filtered = _alertFilter == null
        ? s.alerts
        : s.alerts.where((a) => a.type == _alertFilter).toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // Dispatch form
        Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text(
                  'Dispatch Alert to Parents',
                  style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    for (final type in AlertType.values) ...[
                      if (type != AlertType.values.first) const SizedBox(width: 6),
                      Expanded(
                        child: ChoiceChip(
                          label: Center(
                            child: Text(
                              type.label,
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w700,
                                color: _dispatchType == type
                                    ? (type == AlertType.sickness ? AppColors.onBrand : Colors.white)
                                    : AppColors.inkMuted,
                              ),
                            ),
                          ),
                          selected: _dispatchType == type,
                          selectedColor: type == AlertType.sickness
                              ? AppColors.warning
                              : AppColors.danger,
                          showCheckmark: false,
                          onSelected: (_) => setState(() => _dispatchType = type),
                        ),
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: 10),
                DropdownButtonFormField<String>(
                  initialValue: _dispatchRouteId,
                  items: [
                    for (final r in s.routes)
                      DropdownMenuItem(
                        value: r.id,
                        child: Text('${r.code} · ${r.vehicleNumber}', style: const TextStyle(fontSize: 12.5)),
                      ),
                  ],
                  onChanged: (v) {
                    if (v != null) setState(() => _dispatchRouteId = v);
                  },
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: _dispatchController,
                  maxLines: 3,
                  decoration: const InputDecoration(
                    hintText: 'Write alert details sent to every parent on this route...',
                    hintStyle: TextStyle(fontSize: 12, color: AppColors.inkSubtle),
                  ),
                ),
                const SizedBox(height: 10),
                FilledButton(
                  style: FilledButton.styleFrom(
                    backgroundColor: _dispatchType == AlertType.sickness
                        ? AppColors.warning
                        : AppColors.danger,
                    foregroundColor: _dispatchType == AlertType.sickness
                        ? AppColors.onBrand
                        : Colors.white,
                  ),
                  onPressed: () {
                    final text = _dispatchController.text.trim();
                    if (text.isEmpty) return;
                    c.sendSafetyAlert(
                      type: _dispatchType,
                      routeId: _dispatchRouteId,
                      message: text,
                      reportedBy: 'School Control Room',
                    );
                    _dispatchController.clear();
                  },
                  child: Text('Send ${_dispatchType.label.toUpperCase()} Alert'),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),
        // History
        Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Safety Alert History',
                  style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 6,
                  children: [
                    ChoiceChip(
                      label: const Text('All', style: TextStyle(fontSize: 11.5)),
                      selected: _alertFilter == null,
                      onSelected: (_) => setState(() => _alertFilter = null),
                    ),
                    for (final type in AlertType.values)
                      ChoiceChip(
                        label: Text(type.label, style: const TextStyle(fontSize: 11.5)),
                        selected: _alertFilter == type,
                        onSelected: (_) => setState(() => _alertFilter = type),
                      ),
                  ],
                ),
                const SizedBox(height: 10),
                if (filtered.isEmpty)
                  const Padding(
                    padding: EdgeInsets.symmetric(vertical: 16),
                    child: Center(
                      child: Text(
                        'No alerts in this category.',
                        style: TextStyle(fontSize: 12, color: AppColors.inkSubtle),
                      ),
                    ),
                  )
                else
                  for (final al in filtered) ...[
                    Container(
                      margin: const EdgeInsets.only(bottom: 10),
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: al.status == AlertStatus.resolved
                            ? AppColors.surfaceMuted
                            : (al.type == AlertType.sickness
                                ? AppColors.warningBg
                                : AppColors.dangerBg),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(
                          color: al.status == AlertStatus.resolved
                              ? AppColors.line
                              : (al.type == AlertType.sickness
                                  ? AppColors.warningBorder
                                  : AppColors.dangerBorder),
                        ),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            al.title,
                            style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
                          ),
                          const SizedBox(height: 3),
                          Text(al.message, style: const TextStyle(fontSize: 11.5, color: AppColors.inkMuted)),
                          const SizedBox(height: 6),
                          Text(
                            '${al.timestamp} · ${al.locationLabel} · ${al.status.name}',
                            style: const TextStyle(fontSize: 10.5, fontFamily: 'monospace', color: AppColors.inkSubtle),
                          ),
                          if (al.timeline.isNotEmpty) ...[
                            const SizedBox(height: 4),
                            AlertTimelineWidget(steps: al.timeline),
                          ],
                          const SizedBox(height: 8),
                          Row(
                            children: [
                              if (al.status == AlertStatus.active) ...[
                                OutlinedButton(
                                  onPressed: () => c.acknowledgeAlert(al.id),
                                  style: OutlinedButton.styleFrom(
                                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                                    minimumSize: Size.zero,
                                    tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                                  ),
                                  child: const Text('Acknowledge', style: TextStyle(fontSize: 11)),
                                ),
                                const SizedBox(width: 8),
                              ],
                              if (al.status != AlertStatus.resolved)
                                FilledButton(
                                  style: FilledButton.styleFrom(
                                    backgroundColor: AppColors.brand,
                                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                                    minimumSize: Size.zero,
                                    tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                                  ),
                                  onPressed: () => c.resolveAlert(
                                    al.id,
                                    'Verified safe by School Control Room.',
                                  ),
                                  child: const Text('Mark Resolved', style: TextStyle(fontSize: 11)),
                                )
                              else
                                const Row(
                                  children: [
                                    Icon(Icons.check_circle_rounded, size: 14, color: AppColors.success),
                                    SizedBox(width: 4),
                                    Text(
                                      'Resolved',
                                      style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: AppColors.success),
                                    ),
                                  ],
                                ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ],
              ],
            ),
          ),
        ),
      ],
    );
  }
}
