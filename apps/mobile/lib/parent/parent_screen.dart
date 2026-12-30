import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../core/models/transport_models.dart';
import '../core/state/transport_controller.dart';
import '../core/theme/app_theme.dart';
import '../core/utils/transport_logic.dart';
import '../core/widgets/alert_modals.dart';
import '../core/widgets/alert_timeline.dart';
import '../core/widgets/bus_progress_bar.dart';
import '../core/widgets/route_comparison_card.dart';
import '../core/widgets/samarth_surfaces.dart';
import '../core/widgets/status_widgets.dart';
import '../core/widgets/transit_map.dart';

class ParentScreen extends ConsumerWidget {
  const ParentScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(transportControllerProvider);
    final controller = ref.read(transportControllerProvider.notifier);

    final parentChildren =
        state.students.where((s) => s.isParentChild).toList();
    final activeChild = parentChildren.firstWhere(
      (c) => c.id == state.selectedChildId,
      orElse: () => parentChildren.first,
    );
    final activeRoute = state.routes.firstWhere(
      (r) => r.id == activeChild.routeId,
      orElse: () => state.routes.first,
    );
    final opt = state.optimizations[activeRoute.id]!;
    final driver = state.drivers.firstWhere(
      (d) => d.id == activeRoute.driverId,
      orElse: () => state.drivers.first,
    );
    final childStopMeta = opt.stopMeta.firstWhere(
      (m) => m.stop.id == activeChild.stopId,
      orElse: () => opt.stopMeta.first,
    );

    final routeAlerts =
        state.alerts.where((a) => a.routeId == activeRoute.id).toList();
    final activeRouteAlerts =
        routeAlerts.where((a) => a.status != AlertStatus.resolved).toList();
    final childEvents = state.attendanceEvents
        .where((e) => e.studentId == activeChild.id || e.routeId == activeRoute.id)
        .take(6)
        .toList();

    final etaMinutes = childStopMeta.status == OptimizedStopStatus.active
        ? computeEtaMinutes(
            optimizedDistanceKm: opt.optimizedDistanceKm,
            currentProgress: activeRoute.progress,
            targetProgress: childStopMeta.progress,
            speedKmh: activeRoute.speedKmh,
            segmentTraffic: activeRoute.segmentTraffic,
          )
        : 0;

    final isNotGoing = activeChild.attendanceStatus == AttendanceStatus.onLeave;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Header
          Text(
            'PARENT SAFETY & LIVE ROUTE VIEW',
            style: AppTypography.mono(10.5, letterSpacing: 1.8),
          ),
          const SizedBox(height: 4),
          Text(
            activeChild.name.toUpperCase(),
            style: AppTypography.display(32),
          ),
          Text(
            'Grade ${activeChild.grade}-${activeChild.section} · Route ${activeRoute.code} · ${activeRoute.vehicleNumber}',
            style: const TextStyle(fontSize: 12.5, color: AppColors.inkMuted),
          ),
          const SizedBox(height: 12),

          // Child switcher + SOS button
          Wrap(
            spacing: 8,
            runSpacing: 8,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              Container(
                padding: const EdgeInsets.all(4),
                decoration: BoxDecoration(
                  color: AppColors.tabTrack,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: AppColors.line),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    for (final child in parentChildren) ...[
                      Builder(builder: (_) {
                        final code = state.routes
                            .firstWhere((r) => r.id == child.routeId)
                            .code;
                        final selected = child.id == activeChild.id;
                        return InkWell(
                          borderRadius: BorderRadius.circular(7),
                          onTap: () => controller.setSelectedChildId(child.id),
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
                            decoration: BoxDecoration(
                              color: selected ? AppColors.surfaceElevated : Colors.transparent,
                              borderRadius: BorderRadius.circular(7),
                              border: selected ? Border.all(color: AppColors.brandBorder) : null,
                            ),
                            child: Text(
                              '${child.name.split(' ').first} · $code',
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w700,
                                color: selected ? AppColors.brand : AppColors.inkMuted,
                              ),
                            ),
                          ),
                        );
                      }),
                    ],
                  ],
                ),
              ),
              FilledButton.icon(
                style: FilledButton.styleFrom(
                  backgroundColor: AppColors.danger,
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                ),
                onPressed: () {
                  showSafetyAlertModal(
                    context,
                    type: AlertType.sos,
                    routeCode: activeRoute.code,
                    title: 'Send SOS Alert',
                    onSubmit: (msg, _) {
                      controller.sendSafetyAlert(
                        type: AlertType.sos,
                        routeId: activeRoute.id,
                        message: msg.isNotEmpty
                            ? msg
                            : 'Parent requested immediate SOS assistance for ${activeChild.name}.',
                        reportedBy: '${activeChild.parentName} (Parent)',
                      );
                    },
                  );
                },
                icon: const Icon(Icons.emergency_rounded, size: 16),
                label: const Text('SOS Alert', style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700)),
              ),
            ],
          ),

          // Active Alerts Banner with Samarth warn pulse
          if (activeRouteAlerts.isNotEmpty) ...[
            const SizedBox(height: 14),
            for (final al in activeRouteAlerts) ...[
              WarnPulseContainer(
                pulseColor: al.type == AlertType.sickness
                    ? AppColors.brand
                    : AppColors.danger,
                child: _AlertBanner(
                  alert: al,
                  onAcknowledge: () =>
                      controller.acknowledgeAlert(al.id, byParent: true),
                ),
              ),
              const SizedBox(height: 8),
            ],
          ],

          const SizedBox(height: 16),

          // Live Route Map Card
          Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Expanded(
                        child: Text(
                          'Live Fuel-Optimized Route Map',
                          style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: AppColors.ink),
                        ),
                      ),
                      if (opt.isOptimized)
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                          decoration: BoxDecoration(
                            color: AppColors.successBg,
                            borderRadius: BorderRadius.circular(6),
                            border: Border.all(color: AppColors.successBorder),
                          ),
                          child: Text(
                            '${opt.skippedStops.length} skip · -${opt.distanceSavedKm.toStringAsFixed(1)} km',
                            style: const TextStyle(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w700,
                              color: AppColors.success,
                            ),
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(height: 2),
                  Text(
                    '${activeRoute.name} · Stop: ${childStopMeta.stop.name}',
                    style: const TextStyle(fontSize: 11.5, color: AppColors.inkSubtle),
                  ),
                  const SizedBox(height: 12),
                  TransitMap(
                    routes: state.routes,
                    optimizations: state.optimizations,
                    activeRouteId: activeRoute.id,
                    highlightStopId: activeChild.stopId,
                    alerts: state.alerts,
                    height: 260,
                  ),
                  const SizedBox(height: 14),
                  SchoolBusProgressBar(
                    percent: activeRoute.progress * 100,
                    label: '${activeRoute.code} Trip Progress',
                    rightText: '${opt.optimizedDistanceKm.toStringAsFixed(1)} km active',
                    moving: state.simulationRunning &&
                        activeRoute.activeStatus != RouteActiveStatus.alert,
                    delayed: activeRoute.activeStatus == RouteActiveStatus.alert,
                    stops: [
                      for (var i = 0; i < opt.activeStops.length; i++)
                        BusProgressStop(
                          label: opt.activeStops[i].isSchool
                              ? 'DPS Campus'
                              : opt.activeStops[i].name,
                          position: opt.activeStops.length > 1
                              ? (i / (opt.activeStops.length - 1)) * 100
                              : 0,
                          active: opt.activeStops[i].id == activeChild.stopId,
                        ),
                    ],
                  ),
                ],
              ),
            ),
          ),

          const SizedBox(height: 14),

          // ETA & RFID / Absence Action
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
                        'Student ETA & Attendance',
                        style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: AppColors.inkSubtle),
                      ),
                      Icon(Icons.fingerprint_rounded, size: 18, color: AppColors.brand),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    isNotGoing
                        ? 'Skipped'
                        : (etaMinutes > 0 ? '$etaMinutes min' : 'At Stop'),
                    style: const TextStyle(
                      fontSize: 30,
                      fontWeight: FontWeight.w800,
                      color: AppColors.ink,
                      fontFeatures: [FontFeature.tabularFigures()],
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    isNotGoing
                        ? 'Bus ${activeRoute.code} re-routed around ${childStopMeta.stop.name}'
                        : activeChild.attendanceStatus == AttendanceStatus.boarded
                            ? 'Boarded safely via ${activeChild.lastScanMethod?.label} at ${activeChild.lastScanTime}'
                            : activeChild.attendanceStatus == AttendanceStatus.alighted
                                ? 'Reached safely via ${activeChild.lastScanMethod?.label} at ${activeChild.lastScanTime}'
                                : 'Awaiting RFID / Biometric scan at ${childStopMeta.stop.name}',
                    style: const TextStyle(fontSize: 12, color: AppColors.inkSubtle),
                  ),
                  const SizedBox(height: 12),
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: AppColors.surfaceMuted,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: AppColors.line),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text('RFID Tag', style: TextStyle(fontSize: 10.5, color: AppColors.inkSubtle)),
                              const SizedBox(height: 2),
                              Text(
                                activeChild.rfidTag,
                                style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, fontFamily: 'monospace'),
                              ),
                            ],
                          ),
                        ),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text('Biometric ID', style: TextStyle(fontSize: 10.5, color: AppColors.inkSubtle)),
                              const SizedBox(height: 2),
                              Text(
                                activeChild.biometricId,
                                style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, fontFamily: 'monospace'),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  if (activeChild.bloodGroup != null || activeChild.medicalNotes != null) ...[
                    const SizedBox(height: 10),
                    Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: AppColors.warningBg,
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(color: AppColors.warningBorder),
                      ),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Icon(Icons.medical_information_outlined, size: 16, color: AppColors.brand),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              '${activeChild.bloodGroup != null ? 'Blood: ${activeChild.bloodGroup} · ' : ''}${activeChild.medicalNotes ?? ''}',
                              style: const TextStyle(fontSize: 11.5, color: AppColors.ink),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                  const SizedBox(height: 12),
                  if (!isNotGoing)
                    SizedBox(
                      width: double.infinity,
                      child: FilledButton.icon(
                        style: FilledButton.styleFrom(
                          backgroundColor: AppColors.brand,
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                        ),
                        onPressed: () {
                          showAbsenceModal(
                            context,
                            studentName: activeChild.name,
                            stopName: childStopMeta.stop.name,
                            routeCode: activeRoute.code,
                            onConfirm: (reason) {
                              controller.markStudentNotGoing(
                                activeChild.id,
                                reason,
                                source: 'Parent App',
                              );
                            },
                          );
                        },
                        icon: const Icon(Icons.person_off_rounded, size: 18),
                        label: const Text('Not Going Today (Optimize Bus Route)'),
                      ),
                    )
                  else
                    SizedBox(
                      width: double.infinity,
                      child: OutlinedButton.icon(
                        style: OutlinedButton.styleFrom(
                          foregroundColor: AppColors.brand,
                          backgroundColor: AppColors.brandSoft,
                          side: const BorderSide(color: AppColors.brandBorder),
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                        ),
                        onPressed: () => controller.restoreStudentGoing(
                          activeChild.id,
                          source: 'Parent App',
                        ),
                        icon: const Icon(Icons.restore_rounded, size: 18),
                        label: const Text('Restore Pickup (Add Stop Back)'),
                      ),
                    ),
                ],
              ),
            ),
          ),

          const SizedBox(height: 14),

          RouteComparisonCard(route: activeRoute, optimization: opt),

          const SizedBox(height: 14),

          // Fuel Optimization Savings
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
                        'Fuel Optimization Savings',
                        style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
                      ),
                      Icon(Icons.local_gas_station_rounded, size: 18, color: AppColors.success),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: MetricTile(
                          label: 'Distance Saved',
                          value: '${opt.distanceSavedKm.toStringAsFixed(1)} km',
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: MetricTile(
                          label: 'Fuel Saved',
                          value: '${opt.fuelSavedLitres.toStringAsFixed(2)} L',
                          bgColor: AppColors.successBg,
                          borderColor: AppColors.successBorder,
                          labelColor: AppColors.success,
                          valueColor: AppColors.success,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(
                        child: MetricTile(
                          label: 'Cost Saved',
                          value: formatINR(opt.fuelCostSavedInr),
                          valueColor: AppColors.brand,
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: MetricTile(
                          label: 'CO₂ Avoided',
                          value: '${opt.co2SavedKg.toStringAsFixed(2)} kg',
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Original ${opt.originalDistanceKm.toStringAsFixed(1)} km → Optimized ${opt.optimizedDistanceKm.toStringAsFixed(1)} km (${opt.efficiencyGainPercent}% shorter)',
                    style: const TextStyle(fontSize: 11, color: AppColors.inkSubtle),
                  ),
                ],
              ),
            ),
          ),

          const SizedBox(height: 14),

          // Alert & Driver Contact
          Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text('Alert & Driver Contact', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
                      Icon(Icons.shield_outlined, size: 18, color: AppColors.danger),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton.icon(
                          style: OutlinedButton.styleFrom(
                            backgroundColor: AppColors.warningBg,
                            foregroundColor: AppColors.warning,
                            side: const BorderSide(color: AppColors.warningBorder),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                          ),
                          onPressed: () {
                            showSafetyAlertModal(
                              context,
                              type: AlertType.sickness,
                              routeCode: activeRoute.code,
                              title: 'Report Sickness',
                              onSubmit: (msg, _) {
                                controller.sendSafetyAlert(
                                  type: AlertType.sickness,
                                  routeId: activeRoute.id,
                                  studentId: activeChild.id,
                                  message: msg.isNotEmpty
                                      ? msg
                                      : '${activeChild.name} is feeling unwell. Please check on board.',
                                  reportedBy: '${activeChild.parentName} (Parent)',
                                );
                              },
                            );
                          },
                          icon: const Icon(Icons.monitor_heart_rounded, size: 16),
                          label: const Text('Sickness', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: OutlinedButton.icon(
                          style: OutlinedButton.styleFrom(
                            backgroundColor: AppColors.dangerBg,
                            foregroundColor: AppColors.danger,
                            side: const BorderSide(color: AppColors.dangerBorder),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                          ),
                          onPressed: () {
                            showSafetyAlertModal(
                              context,
                              type: AlertType.accident,
                              routeCode: activeRoute.code,
                              title: 'Report Accident',
                              onSubmit: (msg, _) {
                                controller.sendSafetyAlert(
                                  type: AlertType.accident,
                                  routeId: activeRoute.id,
                                  message: msg.isNotEmpty
                                      ? msg
                                      : 'Parent reported a possible road incident near route corridor.',
                                  reportedBy: '${activeChild.parentName} (Parent)',
                                );
                              },
                            );
                          },
                          icon: const Icon(Icons.warning_amber_rounded, size: 16),
                          label: const Text('Accident', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  const Divider(),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      CircleAvatar(
                        radius: 18,
                        backgroundColor: AppColors.brandSoft,
                        child: Text(
                          driver.name.split(' ').map((e) => e[0]).take(2).join(),
                          style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w800,
                            color: AppColors.brand,
                          ),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(driver.name, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
                            Text(
                              '${driver.phone} · ${driver.licenseNumber}',
                              style: const TextStyle(fontSize: 11, color: AppColors.inkSubtle),
                            ),
                          ],
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                        decoration: BoxDecoration(
                          color: AppColors.successBg,
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(color: AppColors.successBorder),
                        ),
                        child: const Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(Icons.verified_rounded, size: 13, color: AppColors.success),
                            SizedBox(width: 3),
                            Text(
                              'Verified',
                              style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: AppColors.success),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),

          const SizedBox(height: 14),

          // RFID & Biometric Activity Feed
          Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'RFID & Biometric Activity (${activeRoute.code})',
                    style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
                  ),
                  const SizedBox(height: 8),
                  for (var i = 0; i < childEvents.length; i++) ...[
                    if (i > 0) const Divider(),
                    Builder(builder: (_) {
                      final ev = childEvents[i];
                      final stu = state.students.firstWhere(
                        (s) => s.id == ev.studentId,
                        orElse: () => activeChild,
                      );
                      final statusText = switch (ev.type) {
                        AttendanceEventType.boarded => 'Boarded',
                        AttendanceEventType.alighted => 'Alighted',
                        AttendanceEventType.notGoing => 'Not Going Today',
                        AttendanceEventType.restored => 'Restored',
                      };
                      return Padding(
                        padding: const EdgeInsets.symmetric(vertical: 8),
                        child: Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    '${stu.name} · $statusText',
                                    style: TextStyle(
                                      fontSize: 12.5,
                                      fontWeight: FontWeight.w700,
                                      color: ev.type == AttendanceEventType.notGoing
                                          ? AppColors.warning
                                          : AppColors.ink,
                                    ),
                                  ),
                                  Text(
                                    '${ev.methodLabel} · ${ev.stopName}${ev.tagRef != null ? ' · ${ev.tagRef}' : ''}',
                                    style: const TextStyle(fontSize: 11, color: AppColors.inkSubtle),
                                  ),
                                ],
                              ),
                            ),
                            Text(
                              ev.timestamp,
                              style: const TextStyle(
                                fontSize: 11,
                                color: AppColors.inkSubtle,
                                fontFamily: 'monospace',
                              ),
                            ),
                          ],
                        ),
                      );
                    }),
                  ],
                ],
              ),
            ),
          ),

          const SizedBox(height: 24),
        ],
      ),
    );
  }
}

class _AlertBanner extends StatelessWidget {
  const _AlertBanner({required this.alert, required this.onAcknowledge});

  final SafetyAlert alert;
  final VoidCallback onAcknowledge;

  @override
  Widget build(BuildContext context) {
    final isSick = alert.type == AlertType.sickness;
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: isSick ? AppColors.warningBg : AppColors.dangerBg,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
          color: isSick ? AppColors.warningBorder : AppColors.dangerBorder,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(
                isSick ? Icons.monitor_heart_rounded : Icons.warning_amber_rounded,
                size: 18,
                color: isSick ? AppColors.warning : AppColors.danger,
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      alert.title,
                      style: TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w800,
                        color: isSick ? AppColors.warning : AppColors.danger,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      alert.message,
                      style: const TextStyle(
                        fontSize: 11.5,
                        color: AppColors.inkMuted,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          if (alert.timeline.isNotEmpty) ...[
            const SizedBox(height: 6),
            AlertTimelineWidget(steps: alert.timeline),
          ],
          const SizedBox(height: 8),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Text(
                  '${alert.timestamp} · ${alert.locationLabel}',
                  style: const TextStyle(fontSize: 10.5, fontFamily: 'monospace', color: AppColors.inkMuted),
                ),
              ),
              if (!alert.acknowledgedByParent)
                FilledButton(
                  style: FilledButton.styleFrom(
                    backgroundColor: isSick ? AppColors.warning : AppColors.danger,
                    foregroundColor: isSick ? AppColors.onBrand : Colors.white,
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                    minimumSize: Size.zero,
                    tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                  ),
                  onPressed: onAcknowledge,
                  child: const Text('Acknowledge', style: TextStyle(fontSize: 11)),
                )
              else
                const Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(Icons.check_circle_rounded, size: 14, color: AppColors.success),
                    SizedBox(width: 4),
                    Text(
                      'Acknowledged',
                      style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: AppColors.success),
                    ),
                  ],
                ),
            ],
          ),
        ],
      ),
    );
  }
}
