import 'dart:async';

import 'package:flutter/foundation.dart';

import '../data/seed_data.dart';
import '../models/transport_models.dart';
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

class TransportController extends ChangeNotifier {
  TransportController() {
    _routes = createInitialRoutes();
    _students = createInitialStudents();
    _drivers = createInitialDrivers();
    _attendanceEvents = createInitialAttendanceEvents();
    _alerts = createInitialAlerts();
    _sirenSilenced = false;
    _recomputeOptimizations();
    _startSimulationTimer();
  }

  late List<BusRoute> _routes;
  late List<StudentRecord> _students;
  late List<DriverProfile> _drivers;
  late List<AttendanceEvent> _attendanceEvents;
  late List<SafetyAlert> _alerts;
  Map<String, RouteOptimizationResult> _optimizations = {};

  StakeholderRole _role = StakeholderRole.parents;
  bool _showIntro = true;
  bool _simulationRunning = true;
  bool _soundEnabled = true;
  bool _sirenSilenced = false;
  String _selectedChildId = 'stu-aarav';
  String _selectedDriverRouteId = 'r-04';
  ToastMessage? _toastMessage;

  Timer? _simTimer;
  Timer? _toastTimer;

  List<BusRoute> get routes => _routes;
  List<StudentRecord> get students => _students;
  List<DriverProfile> get drivers => _drivers;
  List<AttendanceEvent> get attendanceEvents => _attendanceEvents;
  List<SafetyAlert> get alerts => _alerts;
  Map<String, RouteOptimizationResult> get optimizations => _optimizations;

  StakeholderRole get role => _role;
  bool get showIntro => _showIntro;
  bool get simulationRunning => _simulationRunning;
  bool get soundEnabled => _soundEnabled;
  bool get sirenSilenced => _sirenSilenced;
  bool get hasActiveAccident => _alerts.any(
        (a) => a.type == AlertType.accident && a.status != AlertStatus.resolved,
      );
  bool get isSirenActive => hasActiveAccident && _soundEnabled && !_sirenSilenced;
  String get selectedChildId => _selectedChildId;
  String get selectedDriverRouteId => _selectedDriverRouteId;
  ToastMessage? get toastMessage => _toastMessage;

  void toggleSound() {
    _soundEnabled = !_soundEnabled;
    notifyListeners();
  }

  void silenceSiren() {
    _sirenSilenced = true;
    _showToast('Accident siren silenced. Visual alert stays active.', tone: ToastTone.info);
  }

  void _startSimulationTimer() {
    _simTimer?.cancel();
    _simTimer = Timer.periodic(const Duration(milliseconds: 2200), (_) {
      if (!_simulationRunning) return;
      _routes = _routes.map((route) {
        final step = route.activeStatus == RouteActiveStatus.alert ? 0.0 : 0.014;
        var nextProgress = route.progress + step;
        if (nextProgress >= 0.99) nextProgress = 0.02;
        return route.copyWith(progress: nextProgress);
      }).toList();
      notifyListeners();
    });
  }

  void _recomputeOptimizations() {
    final map = <String, RouteOptimizationResult>{};
    for (final route in _routes) {
      map[route.id] = optimizeRouteForAttendance(route, _students);
    }
    _optimizations = map;
  }

  void _showToast(String text, {ToastTone tone = ToastTone.info}) {
    _toastMessage = ToastMessage(text: text, tone: tone);
    _toastTimer?.cancel();
    _toastTimer = Timer(const Duration(milliseconds: 4200), () {
      _toastMessage = null;
      notifyListeners();
    });
    notifyListeners();
  }

  void clearToast() {
    _toastTimer?.cancel();
    _toastMessage = null;
    notifyListeners();
  }

  void enterFromSplash(StakeholderRole initialRole) {
    _role = initialRole;
    _showIntro = false;
    notifyListeners();
  }

  void replayIntro() {
    _showIntro = true;
    notifyListeners();
  }

  void setRole(StakeholderRole nextRole) {
    if (_role == nextRole) return;
    _role = nextRole;
    notifyListeners();
  }

  void toggleSimulation() {
    _simulationRunning = !_simulationRunning;
    notifyListeners();
  }

  void setSelectedChildId(String id) {
    _selectedChildId = id;
    notifyListeners();
  }

  void setSelectedDriverRouteId(String id) {
    _selectedDriverRouteId = id;
    notifyListeners();
  }

  void recordStudentScan(
    String studentId,
    AttendanceEventType action,
    ScanMethod method,
  ) {
    final idx = _students.indexWhere((s) => s.id == studentId);
    if (idx == -1) return;
    final student = _students[idx];
    final route = _routes.firstWhere(
      (r) => r.id == student.routeId,
      orElse: () => _routes.first,
    );
    final stop = route.stops.firstWhere(
      (st) => st.id == student.stopId,
      orElse: () => route.stops.first,
    );
    final ts = _currentTimeLabel();
    final tagRef = method == ScanMethod.rfidCard ? student.rfidTag : student.biometricId;
    final status = action == AttendanceEventType.alighted
        ? AttendanceStatus.alighted
        : AttendanceStatus.boarded;

    _students = List<StudentRecord>.from(_students);
    _students[idx] = student.copyWith(
      attendanceStatus: status,
      leaveReason: null,
      lastScanTime: ts,
      lastScanMethod: method,
    );

    _attendanceEvents = [
      AttendanceEvent(
        id: 'ae-${DateTime.now().microsecondsSinceEpoch}',
        studentId: studentId,
        routeId: student.routeId,
        type: action,
        methodLabel: method.label,
        stopName: stop.name,
        timestamp: ts,
        verified: true,
        tagRef: tagRef,
      ),
      ..._attendanceEvents,
    ].take(50).toList();

    _recomputeOptimizations();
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
    final idx = _students.indexWhere((s) => s.id == studentId);
    if (idx == -1) return;
    final student = _students[idx];
    final route = _routes.firstWhere(
      (r) => r.id == student.routeId,
      orElse: () => _routes.first,
    );
    final stop = route.stops.firstWhere(
      (st) => st.id == student.stopId,
      orElse: () => route.stops.first,
    );
    final ts = _currentTimeLabel();

    _students = List<StudentRecord>.from(_students);
    _students[idx] = student.copyWith(
      attendanceStatus: AttendanceStatus.onLeave,
      leaveReason: reason.isEmpty ? 'Not travelling today' : reason,
    );

    _recomputeOptimizations();
    final nextOpt = _optimizations[route.id]!;
    final stopSkipped = nextOpt.skippedStops.any((st) => st.id == student.stopId);

    _attendanceEvents = [
      AttendanceEvent(
        id: 'ae-${DateTime.now().microsecondsSinceEpoch}',
        studentId: studentId,
        routeId: route.id,
        type: AttendanceEventType.notGoing,
        methodLabel: source,
        stopName: stop.name,
        timestamp: ts,
        verified: true,
        tagRef: stopSkipped ? 'Stop skipped · Re-routed' : 'Absence logged',
      ),
      ..._attendanceEvents,
    ].take(50).toList();

    final msg = stopSkipped
        ? 'Route ${route.code} auto-optimized! Skipped ${stop.name} — saving ${nextOpt.distanceSavedKm.toStringAsFixed(1)} km & ${nextOpt.fuelSavedLitres.toStringAsFixed(2)} L fuel.'
        : '${student.name} marked absent. Other students still need ${stop.name}.';
    _showToast(msg, tone: ToastTone.info);
  }

  void restoreStudentGoing(
    String studentId, {
    String source = 'Parent App',
  }) {
    final idx = _students.indexWhere((s) => s.id == studentId);
    if (idx == -1) return;
    final student = _students[idx];
    final route = _routes.firstWhere(
      (r) => r.id == student.routeId,
      orElse: () => _routes.first,
    );
    final stop = route.stops.firstWhere(
      (st) => st.id == student.stopId,
      orElse: () => route.stops.first,
    );
    final ts = _currentTimeLabel();

    _students = List<StudentRecord>.from(_students);
    _students[idx] = student.copyWith(
      attendanceStatus: AttendanceStatus.awaiting,
      leaveReason: null,
    );

    _recomputeOptimizations();
    _attendanceEvents = [
      AttendanceEvent(
        id: 'ae-${DateTime.now().microsecondsSinceEpoch}',
        studentId: studentId,
        routeId: route.id,
        type: AttendanceEventType.restored,
        methodLabel: source,
        stopName: stop.name,
        timestamp: ts,
        verified: true,
        tagRef: 'Stop active again',
      ),
      ..._attendanceEvents,
    ].take(50).toList();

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
    final routeIdx = _routes.indexWhere((r) => r.id == routeId);
    if (routeIdx == -1) return;
    final route = _routes[routeIdx];
    final opt = _optimizations[route.id]!;
    final geo = interpolateLatLng(
      opt.activeStops.length >= 2 ? opt.activeStops : route.stops,
      route.progress,
    );
    StudentRecord? student;
    if (studentId != null) {
      final sIdx = _students.indexWhere((s) => s.id == studentId);
      if (sIdx != -1) student = _students[sIdx];
    }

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
      timestamp: _currentTimeLabel(),
      status: AlertStatus.active,
      acknowledgedByParent: false,
      timeline: createInitialAlertTimeline(
        type: type,
        routeCode: route.code,
        reportedBy: reportedBy,
        timestamp: _currentTimeLabel(),
        message: message,
      ),
    );

    if (type == AlertType.accident) {
      _sirenSilenced = false;
      _routes = List<BusRoute>.from(_routes);
      _routes[routeIdx] = route.copyWith(activeStatus: RouteActiveStatus.alert);
    }

    _alerts = [alert, ..._alerts].take(40).toList();

    final tone = type == AlertType.sickness ? ToastTone.warning : ToastTone.critical;
    final label = switch (type) {
      AlertType.sickness => 'Sickness alert sent to parents & school.',
      AlertType.accident => 'Accident alert broadcast to all parents on route.',
      AlertType.sos => 'SOS emergency dispatched to parents & control room.',
    };
    _showToast(label, tone: tone);
  }

  void acknowledgeAlert(String alertId, {bool byParent = false}) {
    final ts = _currentTimeLabel();
    _alerts = _alerts.map((a) {
      if (a.id != alertId) return a;
      return a.copyWith(
        status: a.status == AlertStatus.active ? AlertStatus.acknowledged : a.status,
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
    }).toList();
    _showToast(
      byParent ? 'Alert acknowledged by parent.' : 'Alert marked acknowledged.',
      tone: ToastTone.info,
    );
  }

  void resolveAlert(String alertId, String resolutionNote) {
    final ts = _currentTimeLabel();
    final targetIdx = _alerts.indexWhere((a) => a.id == alertId);
    final target = targetIdx == -1 ? null : _alerts[targetIdx];

    _alerts = _alerts.map((a) {
      if (a.id != alertId) return a;
      return a.copyWith(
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
    }).toList();

    if (target != null) {
      final stillHasAccident = _alerts.any(
        (a) =>
            a.routeId == target.routeId &&
            a.type == AlertType.accident &&
            a.status != AlertStatus.resolved,
      );
      if (!stillHasAccident) {
        _routes = _routes.map((r) {
          if (r.id != target.routeId) return r;
          return r.copyWith(activeStatus: RouteActiveStatus.enRoute);
        }).toList();
      }
    }

    _showToast('Alert resolved. Bus status restored to en route.', tone: ToastTone.success);
  }

  void resetDemoData() {
    _routes = createInitialRoutes();
    _students = createInitialStudents();
    _drivers = createInitialDrivers();
    _attendanceEvents = createInitialAttendanceEvents();
    _alerts = createInitialAlerts();
    _sirenSilenced = false;
    _recomputeOptimizations();
    _showToast('Demo reset to morning dispatch baseline.', tone: ToastTone.info);
  }

  @override
  void dispose() {
    _simTimer?.cancel();
    _toastTimer?.cancel();
    super.dispose();
  }
}
