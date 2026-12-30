import 'dart:math' as math;

import '../models/transport_models.dart';

const double dieselCo2KgPerLitre = 2.68;
const double urbanRoadTortuosityFactor = 1.28;

class InterpolatedGeoPosition {
  const InterpolatedGeoPosition({
    required this.lat,
    required this.lng,
    required this.headingDeg,
    required this.segmentIndex,
  });

  final double lat;
  final double lng;
  final double headingDeg;
  final int segmentIndex;
}

class AttendanceSummary {
  const AttendanceSummary({
    required this.total,
    required this.boarded,
    required this.alighted,
    required this.awaiting,
    required this.notGoing,
    required this.verifiedPercent,
  });

  final int total;
  final int boarded;
  final int alighted;
  final int awaiting;
  final int notGoing;
  final int verifiedPercent;
}

class AlertSummary {
  const AlertSummary({
    required this.totalActive,
    required this.sickness,
    required this.sos,
    required this.accident,
  });

  final int totalActive;
  final int sickness;
  final int sos;
  final int accident;
}

double _toFixed(double value, int decimals) {
  final factor = math.pow(10, decimals).toDouble();
  return (value * factor).round() / factor;
}

double haversineDistanceKm(RouteStop a, RouteStop b) {
  double toRad(double deg) => deg * math.pi / 180.0;
  const radiusKm = 6371.0;
  final dLat = toRad(b.lat - a.lat);
  final dLng = toRad(b.lng - a.lng);
  final lat1 = toRad(a.lat);
  final lat2 = toRad(b.lat);

  final sinDLat = math.sin(dLat / 2);
  final sinDLng = math.sin(dLng / 2);
  final h = sinDLat * sinDLat + math.cos(lat1) * math.cos(lat2) * sinDLng * sinDLng;
  return 2 * radiusKm * math.asin(math.min(1.0, math.sqrt(h)));
}

double computePathDistanceKm(List<RouteStop> stops) {
  if (stops.length < 2) return 0;
  double straightSum = 0;
  for (var i = 0; i < stops.length - 1; i++) {
    straightSum += haversineDistanceKm(stops[i], stops[i + 1]);
  }
  return _toFixed(straightSum * urbanRoadTortuosityFactor, 2);
}

List<RouteStop> _orderActiveStopsForFuel(
  RouteStop schoolStop,
  List<RouteStop> activeIntermediateStops,
) {
  if (activeIntermediateStops.length <= 1) {
    return [schoolStop, ...activeIntermediateStops];
  }

  final remaining = List<RouteStop>.from(activeIntermediateStops);
  final ordered = <RouteStop>[schoolStop];
  var current = schoolStop;

  while (remaining.isNotEmpty) {
    var bestIdx = 0;
    var bestDist = double.infinity;
    for (var i = 0; i < remaining.length; i++) {
      final dist = haversineDistanceKm(current, remaining[i]);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    final next = remaining.removeAt(bestIdx);
    ordered.add(next);
    current = next;
  }

  return ordered;
}

RouteOptimizationResult optimizeRouteForAttendance(
  BusRoute route,
  List<StudentRecord> students,
) {
  final routeStudents = students.where((s) => s.routeId == route.id).toList();
  final schoolStop = route.stops.firstWhere(
    (s) => s.isSchool,
    orElse: () => route.stops.first,
  );

  final activePickups = <RouteStop>[];
  final skippedStops = <RouteStop>[];

  for (final stop in route.stops) {
    if (stop.isSchool) continue;
    final assigned = routeStudents.where((s) => s.stopId == stop.id).toList();
    final activeCount =
        assigned.where((s) => s.attendanceStatus != AttendanceStatus.onLeave).length;
    if (assigned.isEmpty || activeCount == 0) {
      skippedStops.add(stop);
    } else {
      activePickups.add(stop);
    }
  }

  final originalStops = route.stops;
  final activeStops = skippedStops.isNotEmpty
      ? _orderActiveStopsForFuel(schoolStop, activePickups)
      : originalStops;

  final originalDistanceKm = computePathDistanceKm(originalStops);
  final rawOptimizedDistanceKm = computePathDistanceKm(activeStops);
  final optimizedDistanceKm = math.min(originalDistanceKm, rawOptimizedDistanceKm);
  final distanceSavedKm = _toFixed(math.max(0, originalDistanceKm - optimizedDistanceKm), 2);

  final mileage = math.max(1.0, route.mileageKmPerLitre);
  final fuelPrice = math.max(0.0, route.fuelPricePerLitre);

  final fuelOriginalLitres = _toFixed(originalDistanceKm / mileage, 2);
  final fuelOptimizedLitres = _toFixed(optimizedDistanceKm / mileage, 2);
  final fuelSavedLitres = _toFixed(math.max(0, fuelOriginalLitres - fuelOptimizedLitres), 2);
  final fuelCostSavedInr = (fuelSavedLitres * fuelPrice).round();
  final co2SavedKg = _toFixed(fuelSavedLitres * dieselCo2KgPerLitre, 2);
  final timeSavedMinutes = (distanceSavedKm * 2.6 + skippedStops.length * 1.5).round();
  final efficiencyGainPercent = originalDistanceKm > 0
      ? _toFixed((distanceSavedKm / originalDistanceKm) * 100, 1)
      : 0.0;

  final legDistances = <double>[0];
  double accum = 0;
  for (var i = 0; i < activeStops.length - 1; i++) {
    accum += haversineDistanceKm(activeStops[i], activeStops[i + 1]);
    legDistances.add(accum);
  }
  final progressById = <String, double>{};
  for (var i = 0; i < activeStops.length; i++) {
    progressById[activeStops[i].id] = accum > 0 ? legDistances[i] / accum : 0;
  }

  final stopMeta = originalStops.map((stop) {
    final assigned = routeStudents.where((s) => s.stopId == stop.id).toList();
    final activeCount =
        assigned.where((s) => s.attendanceStatus != AttendanceStatus.onLeave).length;
    final absentCount =
        assigned.where((s) => s.attendanceStatus == AttendanceStatus.onLeave).length;
    final orderIdx = activeStops.indexWhere((s) => s.id == stop.id);

    if (stop.isSchool) {
      return OptimizedStopMeta(
        stop: stop,
        status: OptimizedStopStatus.school,
        orderIndex: 0,
        progress: 0,
        activeStudentCount: activeCount,
        absentStudentCount: absentCount,
        studentNames: assigned.map((s) => s.name).toList(),
      );
    }

    if (orderIdx == -1) {
      return OptimizedStopMeta(
        stop: stop,
        status: OptimizedStopStatus.skipped,
        orderIndex: null,
        progress: -1,
        activeStudentCount: activeCount,
        absentStudentCount: absentCount,
        studentNames: assigned.map((s) => s.name).toList(),
      );
    }

    return OptimizedStopMeta(
      stop: stop,
      status: OptimizedStopStatus.active,
      orderIndex: orderIdx,
      progress: progressById[stop.id] ?? 0,
      activeStudentCount: activeCount,
      absentStudentCount: absentCount,
      studentNames: assigned.map((s) => s.name).toList(),
    );
  }).toList();

  return RouteOptimizationResult(
    routeId: route.id,
    originalStops: originalStops,
    activeStops: activeStops,
    skippedStops: skippedStops,
    stopMeta: stopMeta,
    originalDistanceKm: originalDistanceKm,
    optimizedDistanceKm: optimizedDistanceKm,
    distanceSavedKm: distanceSavedKm,
    fuelOriginalLitres: fuelOriginalLitres,
    fuelOptimizedLitres: fuelOptimizedLitres,
    fuelSavedLitres: fuelSavedLitres,
    fuelCostSavedInr: fuelCostSavedInr,
    co2SavedKg: co2SavedKg,
    timeSavedMinutes: timeSavedMinutes,
    efficiencyGainPercent: efficiencyGainPercent,
    isOptimized: skippedStops.isNotEmpty,
  );
}

InterpolatedGeoPosition interpolateLatLng(
  List<RouteStop> waypoints,
  double progress,
) {
  if (waypoints.isEmpty) {
    return const InterpolatedGeoPosition(
      lat: 0,
      lng: 0,
      headingDeg: 0,
      segmentIndex: 0,
    );
  }
  if (waypoints.length == 1) {
    return InterpolatedGeoPosition(
      lat: waypoints.first.lat,
      lng: waypoints.first.lng,
      headingDeg: 0,
      segmentIndex: 0,
    );
  }

  final clamped = progress.clamp(0.0, 1.0);
  final avgLatRad =
      (waypoints.fold<double>(0, (acc, p) => acc + p.lat) / waypoints.length) *
          (math.pi / 180.0);
  final lngScale = math.cos(avgLatRad);

  final lengths = <double>[];
  double totalLength = 0;

  for (var i = 0; i < waypoints.length - 1; i++) {
    final dLat = waypoints[i + 1].lat - waypoints[i].lat;
    final dLng = (waypoints[i + 1].lng - waypoints[i].lng) * lngScale;
    final len = math.sqrt(dLat * dLat + dLng * dLng);
    lengths.add(len);
    totalLength += len;
  }

  if (totalLength == 0) {
    return InterpolatedGeoPosition(
      lat: waypoints.first.lat,
      lng: waypoints.first.lng,
      headingDeg: 0,
      segmentIndex: 0,
    );
  }

  final targetDist = clamped * totalLength;
  double traversed = 0;

  for (var i = 0; i < lengths.length; i++) {
    final segLen = lengths[i];
    if (traversed + segLen >= targetDist || i == lengths.length - 1) {
      final localDist = (targetDist - traversed).clamp(0.0, segLen);
      final ratio = segLen == 0 ? 0.0 : localDist / segLen;
      final from = waypoints[i];
      final to = waypoints[i + 1];
      final lat = from.lat + (to.lat - from.lat) * ratio;
      final lng = from.lng + (to.lng - from.lng) * ratio;
      final dLat = to.lat - from.lat;
      final dLng = (to.lng - from.lng) * lngScale;
      final headingDeg = ((math.atan2(dLng, dLat) * 180) / math.pi + 360) % 360;
      return InterpolatedGeoPosition(
        lat: lat,
        lng: lng,
        headingDeg: headingDeg,
        segmentIndex: i,
      );
    }
    traversed += segLen;
  }

  final last = waypoints.last;
  return InterpolatedGeoPosition(
    lat: last.lat,
    lng: last.lng,
    headingDeg: 0,
    segmentIndex: lengths.length - 1,
  );
}

double getTrafficMultiplier(TrafficLevel level) {
  switch (level) {
    case TrafficLevel.heavy:
      return 1.5;
    case TrafficLevel.moderate:
      return 1.2;
    case TrafficLevel.clear:
      return 1.0;
  }
}

int computeEtaMinutes({
  required double optimizedDistanceKm,
  required double currentProgress,
  required double targetProgress,
  required double speedKmh,
  required List<TrafficLevel> segmentTraffic,
}) {
  if (targetProgress < 0) return 0;
  final remainingFraction = targetProgress - currentProgress;
  if (remainingFraction <= 0.005) return 0;

  final remainingKm = remainingFraction * optimizedDistanceKm;
  final effectiveSpeed = math.max(14.0, speedKmh <= 0 ? 26.0 : speedKmh);
  final baseMinutes = (remainingKm / effectiveSpeed) * 60;
  final avgTraffic = segmentTraffic.isNotEmpty
      ? segmentTraffic.fold<double>(0, (s, l) => s + getTrafficMultiplier(l)) /
          segmentTraffic.length
      : 1.0;
  return math.max(1, (baseMinutes * avgTraffic).round());
}

AttendanceSummary calculateAttendanceSummary(List<StudentRecord> students) {
  var boarded = 0;
  var alighted = 0;
  var awaiting = 0;
  var notGoing = 0;

  for (final s in students) {
    switch (s.attendanceStatus) {
      case AttendanceStatus.boarded:
        boarded++;
        break;
      case AttendanceStatus.alighted:
        alighted++;
        break;
      case AttendanceStatus.onLeave:
        notGoing++;
        break;
      case AttendanceStatus.awaiting:
        awaiting++;
        break;
    }
  }

  final total = students.length;
  final accounted = boarded + alighted + notGoing;
  final verifiedPercent = total == 0 ? 100 : ((accounted / total) * 100).round();
  return AttendanceSummary(
    total: total,
    boarded: boarded,
    alighted: alighted,
    awaiting: awaiting,
    notGoing: notGoing,
    verifiedPercent: verifiedPercent,
  );
}

AlertSummary summarizeActiveAlerts(List<SafetyAlert> alerts) {
  var sickness = 0;
  var sos = 0;
  var accident = 0;

  for (final a in alerts) {
    if (a.status == AlertStatus.resolved) continue;
    switch (a.type) {
      case AlertType.sickness:
        sickness++;
        break;
      case AlertType.sos:
        sos++;
        break;
      case AlertType.accident:
        accident++;
        break;
    }
  }

  return AlertSummary(
    totalActive: sickness + sos + accident,
    sickness: sickness,
    sos: sos,
    accident: accident,
  );
}

String formatINR(num amount) {
  final value = amount.round();
  final digits = value.abs().toString();
  String formatted;
  if (digits.length <= 3) {
    formatted = digits;
  } else {
    final lastThree = digits.substring(digits.length - 3);
    final rest = digits.substring(0, digits.length - 3);
    final buffer = StringBuffer();
    for (var i = 0; i < rest.length; i++) {
      buffer.write(rest[i]);
      final remaining = rest.length - i - 1;
      if (remaining > 0 && remaining % 2 == 0) {
        buffer.write(',');
      }
    }
    formatted = '${buffer.toString()},$lastThree';
  }
  return value < 0 ? '-₹$formatted' : '₹$formatted';
}

List<AlertTimelineStep> createInitialAlertTimeline({
  required AlertType type,
  required String routeCode,
  required String reportedBy,
  required String timestamp,
  required String message,
}) {
  return [
    AlertTimelineStep(
      stage: 'triggered',
      label: '${type.label} Alert triggered',
      detail: message,
      timestamp: timestamp,
      actor: reportedBy,
    ),
    AlertTimelineStep(
      stage: 'notified',
      label: 'Parents & School notified',
      detail: 'Broadcast pushed to all assigned guardians on route $routeCode.',
      timestamp: timestamp,
      actor: 'TrackIT System',
    ),
  ];
}

List<AlertTimelineStep> appendAlertTimelineStep(
  List<AlertTimelineStep> current, {
  required String stage,
  required String label,
  required String detail,
  required String timestamp,
  required String actor,
}) {
  return [
    ...current,
    AlertTimelineStep(
      stage: stage,
      label: label,
      detail: detail,
      timestamp: timestamp,
      actor: actor,
    ),
  ];
}

class RouteRoundTripEntry {
  const RouteRoundTripEntry({
    required this.routeId,
    required this.routeCode,
    required this.originalKm,
    required this.optimizedKm,
    required this.savedKm,
    required this.savedLitres,
    required this.savedInr,
    required this.savedCo2Kg,
  });

  final String routeId;
  final String routeCode;
  final double originalKm;
  final double optimizedKm;
  final double savedKm;
  final double savedLitres;
  final int savedInr;
  final double savedCo2Kg;
}

class FleetRoundTripSavings {
  const FleetRoundTripSavings({
    required this.entries,
    required this.totalSavedKm,
    required this.totalSavedLitres,
    required this.totalSavedInr,
    required this.totalSavedCo2Kg,
  });

  final List<RouteRoundTripEntry> entries;
  final double totalSavedKm;
  final double totalSavedLitres;
  final int totalSavedInr;
  final double totalSavedCo2Kg;
}

FleetRoundTripSavings buildFleetRoundTripSavings(
  List<BusRoute> routes,
  Map<String, RouteOptimizationResult> optimizations,
) {
  final entries = <RouteRoundTripEntry>[];
  double totalKm = 0;
  double totalL = 0;
  int totalInr = 0;
  double totalCo2 = 0;

  for (final r in routes) {
    final opt = optimizations[r.id];
    if (opt == null) continue;
    final orig = _toFixed(opt.originalDistanceKm * 2, 2);
    final optim = _toFixed(opt.optimizedDistanceKm * 2, 2);
    final savedKm = _toFixed(opt.distanceSavedKm * 2, 2);
    final savedL = _toFixed(opt.fuelSavedLitres * 2, 2);
    final savedInr = opt.fuelCostSavedInr * 2;
    final savedCo2 = _toFixed(opt.co2SavedKg * 2, 2);

    totalKm += savedKm;
    totalL += savedL;
    totalInr += savedInr;
    totalCo2 += savedCo2;

    entries.add(RouteRoundTripEntry(
      routeId: r.id,
      routeCode: r.code,
      originalKm: orig,
      optimizedKm: optim,
      savedKm: savedKm,
      savedLitres: savedL,
      savedInr: savedInr,
      savedCo2Kg: savedCo2,
    ));
  }

  return FleetRoundTripSavings(
    entries: entries,
    totalSavedKm: _toFixed(totalKm, 2),
    totalSavedLitres: _toFixed(totalL, 2),
    totalSavedInr: totalInr,
    totalSavedCo2Kg: _toFixed(totalCo2, 2),
  );
}
