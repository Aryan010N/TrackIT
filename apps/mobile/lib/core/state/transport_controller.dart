import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../models/transport_models.dart';
import '../repositories/transport_repository.dart';
import '../utils/transport_logic.dart';

String _currentTimeLabel() {
  final now = DateTime.now();
  final hour24 = now.hour;
  final hour12 = hour24 == 0 ? 12 : (hour24 > 12 ? hour24 - 12 : hour24);
  final period = hour24 >= 12 ? 'PM' : 'AM';
  final hh = hour12.toString().padLeft(2, '0');
  final mm = now.minute.toString().padLeft(2, '0');
  return '$hh:$mm $period';
}

/// Swap [MockTransportRepository] for a Firebase-backed implementation once
/// Dhanraj's backend APIs and Aryan's Firestore/RTDB schema are ready.
final transportRepositoryProvider = Provider<ITransportRepository>((ref) {
  return MockTransportRepository();
});

class TransportState {
  const TransportState({
    required this.isDemoMode,
    required this.routes,
    required this.students,
    required this.drivers,
    required this.attendanceEvents,
    required this.alerts,
    required this.optimizations,
    required this.role,
    required this.showIntro,
    required this.simulationRunning,
    required this.soundEnabled,
    required this.sirenSilenced,
    required this.selectedChildId,
    required this.selectedDriverRouteId,
    this.toastMessage,
  });

  final bool isDemoMode;
  final List<BusRoute> routes;
  final List<StudentRecord> students;
  final List<DriverProfile> drivers;
  final List<AttendanceEvent> attendanceEvents;
  final List<SafetyAlert> alerts;
  final Map<String, RouteOptimizationResult> optimizations;
  final StakeholderRole role;
  final bool showIntro;
  final bool simulationRunning;
  final bool soundEnabled;
  final bool sirenSilenced;
  final String selectedChildId;
  final String selectedDriverRouteId;
  final ToastMessage? toastMessage;

  bool get hasActiveAccident => alerts.any(
        (a) => a.type == AlertType.accident && a.status != AlertStatus.resolved,
      );

  bool get isSirenActive => hasActiveAccident && soundEnabled && !sirenSilenced;

  TransportState copyWith({
    bool? isDemoMode,
    List<BusRoute>? routes,
    List<StudentRecord>? students,
    List<DriverProfile>? drivers,
    List<AttendanceEvent>? attendanceEvents,
    List<SafetyAlert>? alerts,
    Map<String, RouteOptimizationResult>? optimizations,
    StakeholderRole? role,
    bool? showIntro,
    bool? simulationRunning,
    bool? soundEnabled,
    bool? sirenSilenced,
    String? selectedChildId,
    String? selectedDriverRouteId,
    Object? toastMessage = _toastSentinel,
  }) {
    return TransportState(
      isDemoMode: isDemoMode ?? this.isDemoMode,
      routes: routes ?? this.routes,
      students: students ?? this.students,
      drivers: drivers ?? this.drivers,
      attendanceEvents: attendanceEvents ?? this.attendanceEvents,
      alerts: alerts ?? this.alerts,
      optimizations: optimizations ?? this.optimizations,
      role: role ?? this.role,
      showIntro: showIntro ?? this.showIntro,
      simulationRunning: simulationRunning ?? this.simulationRunning,
      soundEnabled: soundEnabled ?? this.soundEnabled,
      sirenSilenced: sirenSilenced ?? this.sirenSilenced,
      selectedChildId: selectedChildId ?? this.selectedChildId,
      selectedDriverRouteId:
          selectedDriverRouteId ?? this.selectedDriverRouteId,
      toastMessage: toastMessage == _toastSentinel
          ? this.toastMessage
          : toastMessage as ToastMessage?,
    );
  }
}

const Object _toastSentinel = Object();

final transportControllerProvider =
    NotifierProvider<TransportController, TransportState>(
  TransportController.new,
);

class TransportController extends Notifier<TransportState> {
  Timer? _simTimer;
  Timer? _toastTimer;

  ITransportRepository get _repo => ref.read(transportRepositoryProvider);

  @override
  TransportState build() {
    ref.onDispose(() {
      _simTimer?.cancel();
      _toastTimer?.cancel();
    });

    final routes = _repo.loadInitialRoutes();
    final students = _repo.loadInitialStudents();
    final drivers = _repo.loadInitialDrivers();
    final events = _repo.loadInitialAttendanceEvents();
    final alerts = _repo.loadInitialAlerts();

    _startSimulationTimer();

    return TransportState(
      isDemoMode: _repo.isDemoMode,
      routes: routes,
      students: students,
      drivers: drivers,
      attendanceEvents: events,
      alerts: alerts,
      optimizations: _computeOptimizations(routes, students),
      role: StakeholderRole.parents,
      showIntro: true,
      simulationRunning: true,
      soundEnabled: true,
      sirenSilenced: false,
      selectedChildId: 'stu-aarav',
      selectedDriverRouteId: 'r-04',
    );
  }

  Map<String, RouteOptimizationResult> _computeOptimizations(
    List<BusRoute> routes,
    List<StudentRecord> students,
  ) {
    return {
      for (final route in routes)
        route.id: optimizeRouteForAttendance(route, students),
    };
  }

  void _startSimulationTimer() {
    _simTimer?.cancel();
    // TODO(Dhanraj - Backend): Replace simulation timer with Firebase RTDB
    // `/liveLocations/{vehicleId}` stream listener in production mode.
    _simTimer = Timer.periodic(const Duration(milliseconds: 2200), (_) {
      if (!state.simulationRunning) return;
      final updated = state.routes.map((route) {
        final step = route.activeStatus == RouteActiveStatus.alert ? 0.0 : 0.014;
        var nextProgress = route.progress + step;
        if (nextProgress >= 0.99) nextProgress = 0.02;
        return route.copyWith(progress: nextProgress);
      }).toList();
      state = state.copyWith(routes: updated);
    });
  }

  void _showToast(String text, {ToastTone tone = ToastTone.info}) {
    state = state.copyWith(toastMessage: ToastMessage(text: text, tone: tone));
    _toastTimer?.cancel();
    _toastTimer = Timer(const Duration(milliseconds: 4200), () {
      state = state.copyWith(toastMessage: null);
    });
  }

  void clearToast() {
    _toastTimer?.cancel();
    state = state.copyWith(toastMessage: null);
  }

  void enterFromSplash(StakeholderRole initialRole) {
    state = state.copyWith(role: initialRole, showIntro: false);
  }

  void replayIntro() {
    state = state.copyWith(showIntro: true);
  }

  void setRole(StakeholderRole nextRole) {
    if (state.role == nextRole) return;
    state = state.copyWith(role: nextRole);
  }

  void toggleSimulation() {
    state = state.copyWith(simulationRunning: !state.simulationRunning);
  }

  void toggleSound() {
    state = state.copyWith(soundEnabled: !state.soundEnabled);
  }

  void silenceSiren() {
    state = state.copyWith(sirenSilenced: true);
    _showToast(
      'Accident siren silenced. Visual alert stays active.',
      tone: ToastTone.info,
    );
  }

  void setSelectedChildId(String id) {
    state = state.copyWith(selectedChildId: id);
  }

  void setSelectedDriverRouteId(String id) {
    state = state.copyWith(selectedDriverRouteId: id);
  }

  void recordStudentScan(
    String studentId,
    AttendanceEventType action,
    ScanMethod method,
  ) {
    final idx = state.students.indexWhere((s) => s.id == studentId);
    if (idx == -1) return;
    final student = state.students[idx];
    final route = state.routes.firstWhere(
      (r) => r.id == student.routeId,
      orElse: () => state.routes.first,
    );
    final stop = route.stops.firstWhere(
      (st) => st.id == student.stopId,
      orElse: () => route.stops.first,
    );
    final ts = _currentTimeLabel();
    final tagRef =
        method == ScanMethod.rfidCard ? student.rfidTag : student.biometricId;
    final status = action == AttendanceEventType.alighted
        ? AttendanceStatus.alighted
        : AttendanceStatus.boarded;

    final updatedStudents = List<StudentRecord>.from(state.students);
    updatedStudents[idx] = student.copyWith(
      attendanceStatus: status,
      leaveReason: null,
      lastScanTime: ts,
      lastScanMethod: method,
    );

    final event = AttendanceEvent(
      id: 'ae-${DateTime.now().microsecondsSinceEpoch}',
      studentId: studentId,
      routeId: student.routeId,
      type: action,
      methodLabel: method.label,
      stopName: stop.name,
      timestamp: ts,
      verified: true,
      tagRef: tagRef,
    );

    state = state.copyWith(
      students: updatedStudents,
      attendanceEvents: [event, ...state.attendanceEvents].take(50).toList(),
      optimizations: _computeOptimizations(state.routes, updatedStudents),
    );
    _repo.syncBoardingEvent(event);

    final verb = action == AttendanceEventType.alighted ? 'alighted' : 'boarded';
    _showToast(
      'Verified $verb via ${method.label}. Synced to parents & schools.',
      tone: ToastTone.success,
    );
  }

  void markStudentNotGoing(
    String studentId,
    String reason, {
    String source = 'Parent App',
  }) {
    final idx = state.students.indexWhere((s) => s.id == studentId);
    if (idx == -1) return;
    final student = state.students[idx];
    final route = state.routes.firstWhere(
      (r) => r.id == student.routeId,
      orElse: () => state.routes.first,
    );
    final stop = route.stops.firstWhere(
      (st) => st.id == student.stopId,
      orElse: () => route.stops.first,
    );
    final ts = _currentTimeLabel();

    final updatedStudents = List<StudentRecord>.from(state.students);
    updatedStudents[idx] = student.copyWith(
      attendanceStatus: AttendanceStatus.onLeave,
      leaveReason: reason.isEmpty ? 'Not travelling today' : reason,
    );

    final nextOpts = _computeOptimizations(state.routes, updatedStudents);
    final nextOpt = nextOpts[route.id]!;
    final stopSkipped =
        nextOpt.skippedStops.any((st) => st.id == student.stopId);

    final event = AttendanceEvent(
      id: 'ae-${DateTime.now().microsecondsSinceEpoch}',
      studentId: studentId,
      routeId: route.id,
      type: AttendanceEventType.notGoing,
      methodLabel: source,
      stopName: stop.name,
      timestamp: ts,
      verified: true,
      tagRef: stopSkipped ? 'Stop skipped · Re-routed' : 'Absence logged',
    );

    state = state.copyWith(
      students: updatedStudents,
      optimizations: nextOpts,
      attendanceEvents: [event, ...state.attendanceEvents].take(50).toList(),
    );
    _repo.syncLeaveStatus(studentId: studentId, onLeave: true, reason: reason);

    final msg = stopSkipped
        ? 'Route ${route.code} auto-optimized! Skipped ${stop.name} — saving ${nextOpt.distanceSavedKm.toStringAsFixed(1)} km & ${nextOpt.fuelSavedLitres.toStringAsFixed(2)} L fuel.'
        : '${student.name} marked absent. Other students still need ${stop.name}.';
    _showToast(msg, tone: ToastTone.info);
  }

  void restoreStudentGoing(
    String studentId, {
    String source = 'Parent App',
  }) {
    final idx = state.students.indexWhere((s) => s.id == studentId);
    if (idx == -1) return;
    final student = state.students[idx];
    final route = state.routes.firstWhere(
      (r) => r.id == student.routeId,
      orElse: () => state.routes.first,
    );
    final stop = route.stops.firstWhere(
      (st) => st.id == student.stopId,
      orElse: () => route.stops.first,
    );
    final ts = _currentTimeLabel();

    final updatedStudents = List<StudentRecord>.from(state.students);
    updatedStudents[idx] = student.copyWith(
      attendanceStatus: AttendanceStatus.awaiting,
      leaveReason: null,
    );

    final event = AttendanceEvent(
      id: 'ae-${DateTime.now().microsecondsSinceEpoch}',
      studentId: studentId,
      routeId: route.id,
      type: AttendanceEventType.restored,
      methodLabel: source,
      stopName: stop.name,
      timestamp: ts,
      verified: true,
      tagRef: 'Stop active again',
    );

    state = state.copyWith(
      students: updatedStudents,
      optimizations: _computeOptimizations(state.routes, updatedStudents),
      attendanceEvents: [event, ...state.attendanceEvents].take(50).toList(),
    );
    _repo.syncLeaveStatus(studentId: studentId, onLeave: false);

    _showToast(
      '${student.name} restored. ${stop.name} added back to ${route.code}.',
      tone: ToastTone.success,
    );
  }

  void sendSafetyAlert({
    required AlertType type,
    required String routeId,
    String? studentId,
    required String message,
    required String reportedBy,
    String? locationLabel,
  }) {
    final routeIdx = state.routes.indexWhere((r) => r.id == routeId);
    if (routeIdx == -1) return;
    final route = state.routes[routeIdx];
    final opt = state.optimizations[route.id]!;
    final geo = interpolateLatLng(
      opt.activeStops.length >= 2 ? opt.activeStops : route.stops,
      route.progress,
    );
    StudentRecord? student;
    if (studentId != null) {
      final sIdx = state.students.indexWhere((s) => s.id == studentId);
      if (sIdx != -1) student = state.students[sIdx];
    }

    final ts = _currentTimeLabel();
    final title = switch (type) {
      AlertType.sickness => student != null
          ? 'Sickness Alert · ${student.name} (${route.code})'
          : 'Student Sickness Alert · ${route.code}',
      AlertType.sos => 'SOS Emergency · ${route.code}',
      AlertType.accident => 'Accident Alert · ${route.code}',
    };

    final alert = SafetyAlert(
      id: 'al-${DateTime.now().microsecondsSinceEpoch}',
      type: type,
      routeId: route.id,
      routeCode: route.code,
      vehicleNumber: route.vehicleNumber,
      studentId: student?.id,
      studentName: student?.name,
      title: title,
      message: message,
      locationLabel: locationLabel ??
          '${geo.lat.toStringAsFixed(4)}°N, ${geo.lng.toStringAsFixed(4)}°E',
      lat: geo.lat,
      lng: geo.lng,
      isCritical: type != AlertType.sickness,
      reportedBy: reportedBy,
      timestamp: ts,
      status: AlertStatus.active,
      acknowledgedByParent: false,
      timeline: createInitialAlertTimeline(
        type: type,
        routeCode: route.code,
        reportedBy: reportedBy,
        timestamp: ts,
        message: message,
      ),
    );

    final updatedRoutes = List<BusRoute>.from(state.routes);
    if (type == AlertType.accident) {
      updatedRoutes[routeIdx] =
          route.copyWith(activeStatus: RouteActiveStatus.alert);
    }

    state = state.copyWith(
      routes: updatedRoutes,
      alerts: [alert, ...state.alerts].take(40).toList(),
      sirenSilenced: type == AlertType.accident ? false : state.sirenSilenced,
    );
    _repo.dispatchSafetyAlert(alert);

    final tone =
        type == AlertType.sickness ? ToastTone.warning : ToastTone.critical;
    final label = switch (type) {
      AlertType.sickness => 'Sickness alert sent to parents & school.',
      AlertType.accident =>
        'Accident alert broadcast to all parents on route.',
      AlertType.sos => 'SOS emergency dispatched to parents & control room.',
    };
    _showToast(label, tone: tone);
  }

  void acknowledgeAlert(String alertId, {bool byParent = false}) {
    final ts = _currentTimeLabel();
    SafetyAlert? updatedTarget;
    final updatedAlerts = state.alerts.map((a) {
      if (a.id != alertId) return a;
      updatedTarget = a.copyWith(
        status:
            a.status == AlertStatus.active ? AlertStatus.acknowledged : a.status,
        acknowledgedByParent: byParent ? true : a.acknowledgedByParent,
        timeline: appendAlertTimelineStep(
          a.timeline,
          stage: 'acknowledged',
          label: byParent ? 'Acknowledged by Parent' : 'Acknowledged by School',
          detail: 'Emergency notification reviewed and response tracked.',
          timestamp: ts,
          actor: byParent ? 'Parent App' : 'School Control Room',
        ),
      );
      return updatedTarget!;
    }).toList();

    state = state.copyWith(alerts: updatedAlerts);
    if (updatedTarget != null) {
      _repo.updateAlertStatus(updatedTarget!);
    }
    _showToast(
      byParent ? 'Alert acknowledged by parent.' : 'Alert marked acknowledged.',
      tone: ToastTone.info,
    );
  }

  void resolveAlert(String alertId, String resolutionNote) {
    final ts = _currentTimeLabel();
    final targetIdx = state.alerts.indexWhere((a) => a.id == alertId);
    final target = targetIdx == -1 ? null : state.alerts[targetIdx];
    SafetyAlert? resolvedTarget;

    final updatedAlerts = state.alerts.map((a) {
      if (a.id != alertId) return a;
      resolvedTarget = a.copyWith(
        status: AlertStatus.resolved,
        resolutionNote: resolutionNote,
        timeline: appendAlertTimelineStep(
          a.timeline,
          stage: 'resolved',
          label: 'Alert resolved',
          detail: resolutionNote,
          timestamp: ts,
          actor: 'School Control Room',
        ),
      );
      return resolvedTarget!;
    }).toList();

    var updatedRoutes = state.routes;
    if (target != null) {
      final stillHasAccident = updatedAlerts.any(
        (a) =>
            a.routeId == target.routeId &&
            a.type == AlertType.accident &&
            a.status != AlertStatus.resolved,
      );
      if (!stillHasAccident) {
        updatedRoutes = state.routes.map((r) {
          if (r.id != target.routeId) return r;
          return r.copyWith(activeStatus: RouteActiveStatus.enRoute);
        }).toList();
      }
    }

    state = state.copyWith(alerts: updatedAlerts, routes: updatedRoutes);
    if (resolvedTarget != null) {
      _repo.updateAlertStatus(resolvedTarget!);
    }
    _showToast(
      'Alert resolved. Bus status restored to en route.',
      tone: ToastTone.success,
    );
  }

  void resetDemoData() {
    final routes = _repo.loadInitialRoutes();
    final students = _repo.loadInitialStudents();
    state = state.copyWith(
      routes: routes,
      students: students,
      drivers: _repo.loadInitialDrivers(),
      attendanceEvents: _repo.loadInitialAttendanceEvents(),
      alerts: _repo.loadInitialAlerts(),
      optimizations: _computeOptimizations(routes, students),
      sirenSilenced: false,
    );
    _showToast('Demo reset to morning dispatch baseline.', tone: ToastTone.info);
  }
}
