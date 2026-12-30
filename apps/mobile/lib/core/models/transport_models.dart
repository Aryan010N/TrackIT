enum StakeholderRole { parents, schools, drivers }

enum ScanMethod {
  rfidCard('RFID Card', 'RFID'),
  fingerprint('Fingerprint', 'Fingerprint'),
  faceMatch('Face Match', 'Face');

  const ScanMethod(this.label, this.shortLabel);
  final String label;
  final String shortLabel;
}

enum TrafficLevel { clear, moderate, heavy }

enum AlertType {
  sickness('sickness', 'Sickness'),
  sos('sos', 'SOS'),
  accident('accident', 'Accident');

  const AlertType(this.id, this.label);
  final String id;
  final String label;
}

enum AlertStatus { active, acknowledged, resolved }

enum AttendanceStatus { awaiting, boarded, alighted, onLeave }

enum AttendanceEventType { boarded, alighted, notGoing, restored }

enum RouteActiveStatus { enRoute, alert, completed }

class RouteStop {
  const RouteStop({
    required this.id,
    required this.name,
    required this.area,
    required this.x,
    required this.y,
    required this.lat,
    required this.lng,
    required this.scheduledTime,
    this.isSchool = false,
    required this.geofenceRadius,
  });

  final String id;
  final String name;
  final String area;
  final double x;
  final double y;
  final double lat;
  final double lng;
  final String scheduledTime;
  final bool isSchool;
  final double geofenceRadius;
}

class BusRoute {
  const BusRoute({
    required this.id,
    required this.code,
    required this.name,
    required this.schoolName,
    required this.vehicleNumber,
    required this.vehicleModel,
    required this.capacity,
    required this.driverId,
    required this.stops,
    required this.segmentTraffic,
    required this.mileageKmPerLitre,
    required this.fuelPricePerLitre,
    required this.progress,
    required this.speedKmh,
    required this.activeStatus,
  });

  final String id;
  final String code;
  final String name;
  final String schoolName;
  final String vehicleNumber;
  final String vehicleModel;
  final int capacity;
  final String driverId;
  final List<RouteStop> stops;
  final List<TrafficLevel> segmentTraffic;
  final double mileageKmPerLitre;
  final double fuelPricePerLitre;
  final double progress;
  final double speedKmh;
  final RouteActiveStatus activeStatus;

  BusRoute copyWith({
    double? progress,
    double? speedKmh,
    RouteActiveStatus? activeStatus,
  }) {
    return BusRoute(
      id: id,
      code: code,
      name: name,
      schoolName: schoolName,
      vehicleNumber: vehicleNumber,
      vehicleModel: vehicleModel,
      capacity: capacity,
      driverId: driverId,
      stops: stops,
      segmentTraffic: segmentTraffic,
      mileageKmPerLitre: mileageKmPerLitre,
      fuelPricePerLitre: fuelPricePerLitre,
      progress: progress ?? this.progress,
      speedKmh: speedKmh ?? this.speedKmh,
      activeStatus: activeStatus ?? this.activeStatus,
    );
  }
}

class DriverProfile {
  const DriverProfile({
    required this.id,
    required this.name,
    required this.phone,
    required this.licenseNumber,
    required this.experienceYears,
    required this.rating,
  });

  final String id;
  final String name;
  final String phone;
  final String licenseNumber;
  final int experienceYears;
  final double rating;
}

class AttendanceEvent {
  const AttendanceEvent({
    required this.id,
    required this.studentId,
    required this.routeId,
    required this.type,
    required this.methodLabel,
    required this.stopName,
    required this.timestamp,
    required this.verified,
    this.tagRef,
  });

  final String id;
  final String studentId;
  final String routeId;
  final AttendanceEventType type;
  final String methodLabel;
  final String stopName;
  final String timestamp;
  final bool verified;
  final String? tagRef;
}

class StudentRecord {
  const StudentRecord({
    required this.id,
    required this.name,
    required this.grade,
    required this.section,
    required this.parentName,
    required this.parentPhone,
    required this.routeId,
    required this.stopId,
    required this.rfidTag,
    required this.biometricId,
    required this.biometricEnrolled,
    required this.attendanceStatus,
    this.leaveReason,
    this.lastScanTime,
    this.lastScanMethod,
    this.isParentChild = false,
    this.bloodGroup,
    this.medicalNotes,
  });

  final String id;
  final String name;
  final String grade;
  final String section;
  final String parentName;
  final String parentPhone;
  final String routeId;
  final String stopId;
  final String rfidTag;
  final String biometricId;
  final bool biometricEnrolled;
  final AttendanceStatus attendanceStatus;
  final String? leaveReason;
  final String? lastScanTime;
  final ScanMethod? lastScanMethod;
  final bool isParentChild;
  final String? bloodGroup;
  final String? medicalNotes;

  StudentRecord copyWith({
    AttendanceStatus? attendanceStatus,
    Object? leaveReason = _sentinel,
    Object? lastScanTime = _sentinel,
    Object? lastScanMethod = _sentinel,
  }) {
    return StudentRecord(
      id: id,
      name: name,
      grade: grade,
      section: section,
      parentName: parentName,
      parentPhone: parentPhone,
      routeId: routeId,
      stopId: stopId,
      rfidTag: rfidTag,
      biometricId: biometricId,
      biometricEnrolled: biometricEnrolled,
      attendanceStatus: attendanceStatus ?? this.attendanceStatus,
      leaveReason:
          leaveReason == _sentinel ? this.leaveReason : leaveReason as String?,
      lastScanTime:
          lastScanTime == _sentinel ? this.lastScanTime : lastScanTime as String?,
      lastScanMethod: lastScanMethod == _sentinel
          ? this.lastScanMethod
          : lastScanMethod as ScanMethod?,
      isParentChild: isParentChild,
      bloodGroup: bloodGroup,
      medicalNotes: medicalNotes,
    );
  }
}

class AlertTimelineStep {
  const AlertTimelineStep({
    required this.stage,
    required this.label,
    required this.detail,
    required this.timestamp,
    required this.actor,
  });

  final String stage; // triggered | notified | acknowledged | resolved
  final String label;
  final String detail;
  final String timestamp;
  final String actor;
}

const Object _sentinel = Object();

class SafetyAlert {
  const SafetyAlert({
    required this.id,
    required this.type,
    required this.routeId,
    required this.routeCode,
    required this.vehicleNumber,
    this.studentId,
    this.studentName,
    required this.title,
    required this.message,
    required this.locationLabel,
    required this.lat,
    required this.lng,
    required this.isCritical,
    required this.reportedBy,
    required this.timestamp,
    required this.status,
    this.acknowledgedByParent = false,
    this.resolutionNote,
    this.timeline = const [],
  });

  final String id;
  final AlertType type;
  final String routeId;
  final String routeCode;
  final String vehicleNumber;
  final String? studentId;
  final String? studentName;
  final String title;
  final String message;
  final String locationLabel;
  final double lat;
  final double lng;
  final bool isCritical;
  final String reportedBy;
  final String timestamp;
  final AlertStatus status;
  final bool acknowledgedByParent;
  final String? resolutionNote;
  final List<AlertTimelineStep> timeline;

  SafetyAlert copyWith({
    AlertStatus? status,
    bool? acknowledgedByParent,
    String? resolutionNote,
    List<AlertTimelineStep>? timeline,
  }) {
    return SafetyAlert(
      id: id,
      type: type,
      routeId: routeId,
      routeCode: routeCode,
      vehicleNumber: vehicleNumber,
      studentId: studentId,
      studentName: studentName,
      title: title,
      message: message,
      locationLabel: locationLabel,
      lat: lat,
      lng: lng,
      isCritical: isCritical,
      reportedBy: reportedBy,
      timestamp: timestamp,
      status: status ?? this.status,
      acknowledgedByParent: acknowledgedByParent ?? this.acknowledgedByParent,
      resolutionNote: resolutionNote ?? this.resolutionNote,
      timeline: timeline ?? this.timeline,
    );
  }
}

enum OptimizedStopStatus { school, active, skipped }

class OptimizedStopMeta {
  const OptimizedStopMeta({
    required this.stop,
    required this.status,
    required this.orderIndex,
    required this.progress,
    required this.activeStudentCount,
    required this.absentStudentCount,
    required this.studentNames,
  });

  final RouteStop stop;
  final OptimizedStopStatus status;
  final int? orderIndex;
  final double progress;
  final int activeStudentCount;
  final int absentStudentCount;
  final List<String> studentNames;
}

class RouteOptimizationResult {
  const RouteOptimizationResult({
    required this.routeId,
    required this.originalStops,
    required this.activeStops,
    required this.skippedStops,
    required this.stopMeta,
    required this.originalDistanceKm,
    required this.optimizedDistanceKm,
    required this.distanceSavedKm,
    required this.fuelOriginalLitres,
    required this.fuelOptimizedLitres,
    required this.fuelSavedLitres,
    required this.fuelCostSavedInr,
    required this.co2SavedKg,
    required this.timeSavedMinutes,
    required this.efficiencyGainPercent,
    required this.isOptimized,
  });

  final String routeId;
  final List<RouteStop> originalStops;
  final List<RouteStop> activeStops;
  final List<RouteStop> skippedStops;
  final List<OptimizedStopMeta> stopMeta;
  final double originalDistanceKm;
  final double optimizedDistanceKm;
  final double distanceSavedKm;
  final double fuelOriginalLitres;
  final double fuelOptimizedLitres;
  final double fuelSavedLitres;
  final int fuelCostSavedInr;
  final double co2SavedKg;
  final int timeSavedMinutes;
  final double efficiencyGainPercent;
  final bool isOptimized;
}

enum ToastTone { info, success, warning, critical }

class ToastMessage {
  const ToastMessage({required this.text, required this.tone});
  final String text;
  final ToastTone tone;
}
