import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../core/models/transport_models.dart';
import '../core/state/transport_controller.dart';
import '../core/theme/app_theme.dart';
import '../core/utils/transport_logic.dart';
import '../core/widgets/alert_modals.dart';
import '../core/widgets/bus_progress_bar.dart';
import '../core/widgets/scan_simulator_modal.dart';
import '../core/widgets/status_widgets.dart';

class DriverScreen extends ConsumerStatefulWidget {
  const DriverScreen({super.key});

  @override
  ConsumerState<DriverScreen> createState() => _DriverScreenState();
}

class _DriverScreenState extends ConsumerState<DriverScreen> {
  ScanMethod _scanMethod = ScanMethod.rfidCard;

  @override
  Widget build(BuildContext context) {
    final s = ref.watch(transportControllerProvider);
    final c = ref.read(transportControllerProvider.notifier);
    final route = s.routes.firstWhere(
      (r) => r.id == s.selectedDriverRouteId,
      orElse: () => s.routes.first,
    );
    final driver = s.drivers.firstWhere(
      (d) => d.id == route.driverId,
      orElse: () => s.drivers.first,
    );
    final opt = s.optimizations[route.id]!;
    final routeStudents =
        s.students.where((st) => st.routeId == route.id).toList();

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            'DRIVER CONSOLE · SIMPLIFIED OPERATIONS',
            style: AppTypography.mono(10.5, letterSpacing: 1.8),
          ),
          const SizedBox(height: 4),
          Text(
            driver.name.toUpperCase(),
            style: AppTypography.display(30),
          ),
          Text(
            'Route ${route.code} · ${route.vehicleNumber} · ${route.name}',
            style: const TextStyle(fontSize: 12, color: AppColors.inkMuted),
          ),
          const SizedBox(height: 12),

          DropdownButtonFormField<String>(
            initialValue: route.id,
            items: [
              for (final r in s.routes)
                DropdownMenuItem(
                  value: r.id,
                  child: Text(
                    '${r.code} · ${r.vehicleNumber} (${r.name})',
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600),
                  ),
                ),
            ],
            onChanged: (v) {
              if (v != null) c.setSelectedDriverRouteId(v);
            },
          ),

          const SizedBox(height: 14),

          // Progress card
          Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: SchoolBusProgressBar(
                percent: route.progress * 100,
                label:
                    '${route.code} Route (${opt.activeStops.length} active · ${opt.skippedStops.length} skipped)',
                rightText: '-${opt.fuelSavedLitres.toStringAsFixed(2)} L saved',
                moving: s.simulationRunning &&
                    route.activeStatus != RouteActiveStatus.alert,
                delayed: route.activeStatus == RouteActiveStatus.alert,
                stops: [
                  for (var i = 0; i < opt.activeStops.length; i++)
                    BusProgressStop(
                      label: opt.activeStops[i].isSchool
                          ? 'DPS Campus'
                          : opt.activeStops[i].name,
                      position: opt.activeStops.length > 1
                          ? (i / (opt.activeStops.length - 1)) * 100
                          : 0,
                    ),
                ],
              ),
            ),
          ),

          const SizedBox(height: 14),

          // 3 Large One-Tap Alert Buttons
          Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Instant Parent Emergency Alerts',
                    style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    'One tap notifies all parents on ${route.code} and the school control room.',
                    style: const TextStyle(fontSize: 11.5, color: AppColors.inkSubtle),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: _EmergencyButton(
                          label: 'Sickness',
                          icon: Icons.monitor_heart_rounded,
                          bgColor: AppColors.warningBg,
                          borderColor: AppColors.warningBorder,
                          fgColor: AppColors.warning,
                          onTap: () {
                            showSafetyAlertModal(
                              context,
                              type: AlertType.sickness,
                              routeCode: route.code,
                              title: 'Broadcast Sickness Alert',
                              students: routeStudents,
                              onSubmit: (msg, studentId) {
                                c.sendSafetyAlert(
                                  type: AlertType.sickness,
                                  routeId: route.id,
                                  studentId: studentId,
                                  message: msg.isNotEmpty
                                      ? msg
                                      : 'Student feeling unwell on board. Medical check requested on arrival.',
                                  reportedBy: '${driver.name} (${route.code})',
                                );
                              },
                            );
                          },
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: _EmergencyButton(
                          label: 'SOS',
                          icon: Icons.emergency_rounded,
                          bgColor: AppColors.danger,
                          borderColor: AppColors.dangerDark,
                          fgColor: Colors.white,
                          onTap: () {
                            showSafetyAlertModal(
                              context,
                              type: AlertType.sos,
                              routeCode: route.code,
                              title: 'Broadcast SOS Emergency',
                              onSubmit: (msg, _) {
                                c.sendSafetyAlert(
                                  type: AlertType.sos,
                                  routeId: route.id,
                                  message: msg.isNotEmpty
                                      ? msg
                                      : 'Driver activated SOS emergency alert. Please contact vehicle immediately.',
                                  reportedBy: '${driver.name} (${route.code})',
                                );
                              },
                            );
                          },
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: _EmergencyButton(
                          label: 'Accident',
                          icon: Icons.warning_amber_rounded,
                          bgColor: AppColors.dangerBg,
                          borderColor: AppColors.dangerBorder,
                          fgColor: AppColors.danger,
                          onTap: () {
                            showSafetyAlertModal(
                              context,
                              type: AlertType.accident,
                              routeCode: route.code,
                              title: 'Broadcast Accident Alert',
                              onSubmit: (msg, _) {
                                c.sendSafetyAlert(
                                  type: AlertType.accident,
                                  routeId: route.id,
                                  message: msg.isNotEmpty
                                      ? msg
                                      : 'Minor collision reported on route. All students safe inside bus.',
                                  reportedBy: '${driver.name} (${route.code})',
                                );
                              },
                            );
                          },
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),

          const SizedBox(height: 14),

          // Auto-Optimized Stop Sequence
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
                        'Auto-Optimized Stop Order',
                        style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
                      ),
                      Icon(Icons.local_gas_station_rounded, size: 18, color: AppColors.success),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(
                        child: MetricTile(
                          label: 'Distance',
                          value: '-${opt.distanceSavedKm.toStringAsFixed(1)} km',
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: MetricTile(
                          label: 'Fuel',
                          value: '${opt.fuelSavedLitres.toStringAsFixed(2)} L',
                          bgColor: AppColors.successBg,
                          borderColor: AppColors.successBorder,
                          labelColor: AppColors.success,
                          valueColor: AppColors.success,
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: MetricTile(
                          label: 'Saved',
                          value: formatINR(opt.fuelCostSavedInr),
                          valueColor: AppColors.brand,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  for (final meta in opt.stopMeta) ...[
                    Builder(builder: (_) {
                      final skipped = meta.status == OptimizedStopStatus.skipped;
                      final isSchool = meta.status == OptimizedStopStatus.school;
                      return Container(
                        margin: const EdgeInsets.only(bottom: 8),
                        padding: const EdgeInsets.all(11),
                        decoration: BoxDecoration(
                          color: skipped
                              ? AppColors.surfaceMuted
                              : (isSchool ? AppColors.brandSoft : AppColors.surface),
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(
                            color: skipped
                                ? AppColors.lineStrong
                                : (isSchool ? AppColors.brandBorder : AppColors.line),
                          ),
                        ),
                        child: Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    '${meta.orderIndex != null ? '#${meta.orderIndex! + 1} · ' : ''}${meta.stop.name}',
                                    style: TextStyle(
                                      fontSize: 12.5,
                                      fontWeight: FontWeight.w700,
                                      color: skipped ? AppColors.inkSubtle : AppColors.ink,
                                      decoration: skipped ? TextDecoration.lineThrough : null,
                                    ),
                                  ),
                                  Text(
                                    '${meta.stop.area}${meta.studentNames.isNotEmpty ? ' · ${meta.studentNames.join(', ')}' : ''}',
                                    style: const TextStyle(fontSize: 11, color: AppColors.inkSubtle),
                                  ),
                                ],
                              ),
                            ),
                            Text(
                              skipped ? 'SKIPPED' : meta.stop.scheduledTime,
                              style: TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w800,
                                color: skipped ? AppColors.warning : AppColors.brand,
                              ),
                            ),
                          ],
                        ),
                      );
                    }),
                  ],
                  const Divider(height: 16),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Row(
                        children: [
                          const Icon(Icons.eco_rounded, size: 15, color: AppColors.success),
                          const SizedBox(width: 4),
                          Text(
                            '${opt.co2SavedKg.toStringAsFixed(2)} kg CO₂ avoided',
                            style: const TextStyle(fontSize: 11.5, color: AppColors.inkSubtle),
                          ),
                        ],
                      ),
                      Text(
                        '~${opt.timeSavedMinutes} min faster',
                        style: const TextStyle(fontSize: 11.5, color: AppColors.inkSubtle),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),

          const SizedBox(height: 14),

          // RFID & Biometric Scanner Console
          Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'RFID & Biometric Student Scanner',
                    style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
                  ),
                  const SizedBox(height: 2),
                  const Text(
                    'Verify boarding/exit or mark absent to immediately re-optimize.',
                    style: TextStyle(fontSize: 11.5, color: AppColors.inkSubtle),
                  ),
                  const SizedBox(height: 10),
                  Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    children: [
                      for (final method in ScanMethod.values)
                        ChoiceChip(
                          label: Text(
                            method.shortLabel,
                            style: TextStyle(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w700,
                              color: _scanMethod == method
                                  ? AppColors.onBrand
                                  : AppColors.inkMuted,
                            ),
                          ),
                          selected: _scanMethod == method,
                          selectedColor: AppColors.brand,
                          showCheckmark: false,
                          onSelected: (_) => setState(() => _scanMethod = method),
                        ),
                    ],
                  ),
                  const Divider(height: 20),
                  for (var i = 0; i < routeStudents.length; i++) ...[
                    if (i > 0) const Divider(),
                    Builder(builder: (_) {
                      final stu = routeStudents[i];
                      final stop = route.stops.firstWhere((s) => s.id == stu.stopId);
                      final isAbsent = stu.attendanceStatus == AttendanceStatus.onLeave;

                      return Padding(
                        padding: const EdgeInsets.symmetric(vertical: 10),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    '${stu.name} · Grade ${stu.grade}-${stu.section}',
                                    style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700),
                                  ),
                                ),
                                if (stu.attendanceStatus == AttendanceStatus.boarded)
                                  const Icon(Icons.check_circle_rounded, size: 16, color: AppColors.success),
                              ],
                            ),
                            Text(
                              '${stop.name} · ${stu.rfidTag} · ${stu.biometricId}',
                              style: const TextStyle(fontSize: 10.5, fontFamily: 'monospace', color: AppColors.inkSubtle),
                            ),
                            if (stu.bloodGroup != null || stu.medicalNotes != null)
                              Padding(
                                padding: const EdgeInsets.only(top: 3),
                                child: Text(
                                  'Medical: ${stu.bloodGroup ?? ''}${stu.medicalNotes != null ? ' · ${stu.medicalNotes}' : ''}',
                                  style: const TextStyle(
                                    fontSize: 10.5,
                                    fontWeight: FontWeight.w600,
                                    color: AppColors.brand,
                                  ),
                                ),
                              ),
                            const SizedBox(height: 8),
                            if (!isAbsent)
                              Wrap(
                                spacing: 8,
                                runSpacing: 6,
                                children: [
                                  FilledButton(
                                    style: FilledButton.styleFrom(
                                      backgroundColor: AppColors.brand,
                                      foregroundColor: AppColors.onBrand,
                                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                                      minimumSize: Size.zero,
                                      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                                    ),
                                    onPressed: () => showScanSimulatorModal(
                                      context,
                                      student: stu,
                                      initialMethod: _scanMethod,
                                      onVerified: (action, method) => c.recordStudentScan(
                                        stu.id,
                                        action,
                                        method,
                                      ),
                                    ),
                                    child: Text('Scan (${_scanMethod.shortLabel})', style: const TextStyle(fontSize: 11.5)),
                                  ),
                                  OutlinedButton(
                                    style: OutlinedButton.styleFrom(
                                      backgroundColor: AppColors.brandSoft,
                                      foregroundColor: AppColors.ink,
                                      side: const BorderSide(color: AppColors.lineStrong),
                                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                                      minimumSize: Size.zero,
                                      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                                    ),
                                    onPressed: () => c.recordStudentScan(
                                      stu.id,
                                      AttendanceEventType.alighted,
                                      _scanMethod,
                                    ),
                                    child: const Text('Exit', style: TextStyle(fontSize: 11.5)),
                                  ),
                                  OutlinedButton(
                                    style: OutlinedButton.styleFrom(
                                      foregroundColor: AppColors.warning,
                                      side: const BorderSide(color: AppColors.warningBorder),
                                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                                      minimumSize: Size.zero,
                                      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                                    ),
                                    onPressed: () => c.markStudentNotGoing(
                                      stu.id,
                                      'Marked absent by driver',
                                      source: 'School Desk',
                                    ),
                                    child: const Text('Absent', style: TextStyle(fontSize: 11.5)),
                                  ),
                                ],
                              )
                            else
                              OutlinedButton.icon(
                                style: OutlinedButton.styleFrom(
                                  foregroundColor: AppColors.brand,
                                  backgroundColor: AppColors.brandSoft,
                                  side: const BorderSide(color: AppColors.brandBorder),
                                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                                  minimumSize: Size.zero,
                                  tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                                ),
                                onPressed: () =>
                                    c.restoreStudentGoing(stu.id, source: 'School Desk'),
                                icon: const Icon(Icons.restore_rounded, size: 15),
                                label: const Text('Restore Student', style: TextStyle(fontSize: 11.5)),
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

class _EmergencyButton extends StatelessWidget {
  const _EmergencyButton({
    required this.label,
    required this.icon,
    required this.bgColor,
    required this.borderColor,
    required this.fgColor,
    required this.onTap,
  });

  final String label;
  final IconData icon;
  final Color bgColor;
  final Color borderColor;
  final Color fgColor;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: bgColor,
      borderRadius: BorderRadius.circular(12),
      child: InkWell(
        borderRadius: BorderRadius.circular(12),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 6),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: borderColor, width: 1.5),
          ),
          child: Column(
            children: [
              Icon(icon, color: fgColor, size: 22),
              const SizedBox(height: 4),
              Text(
                label,
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w800,
                  color: fgColor,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
