import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';

import '../models/transport_models.dart';
import '../theme/app_theme.dart';

Color routeColorForId(String routeId) {
  switch (routeId) {
    case 'r-07':
      return AppColors.routeR07;
    case 'r-11':
      return AppColors.routeR11;
    case 'r-04':
    default:
      return AppColors.routeR04;
  }
}

class TransitMap extends StatelessWidget {
  const TransitMap({
    super.key,
    required this.routes,
    required this.optimizations,
    required this.activeRouteId,
    required this.alerts,
    this.highlightStopId,
    this.showAllRoutes = false,
    this.height = 290,
    this.onSelectRoute,
  });

  final List<BusRoute> routes;
  final Map<String, RouteOptimizationResult> optimizations;
  final String activeRouteId;
  final List<SafetyAlert> alerts;
  final String? highlightStopId;
  final bool showAllRoutes;
  final double height;
  final ValueChanged<String>? onSelectRoute;

  @override
  Widget build(BuildContext context) {
    final visibleRoutes = showAllRoutes
        ? routes
        : routes.where((r) => r.id == activeRouteId).toList();

    return ClipRRect(
      borderRadius: BorderRadius.circular(12),
      child: Container(
        height: height,
        width: double.infinity,
        decoration: BoxDecoration(
          color: const Color(0xFFEEF4FC),
          border: Border.all(color: AppColors.line),
          borderRadius: BorderRadius.circular(12),
        ),
        child: Stack(
          children: [
            Positioned.fill(
              child: CustomPaint(
                painter: _TransitMapPainter(
                  routes: visibleRoutes,
                  optimizations: optimizations,
                  activeRouteId: activeRouteId,
                  highlightStopId: highlightStopId,
                  alerts: alerts.where((a) => a.status != AlertStatus.resolved).toList(),
                ),
              ),
            ),
            // Legend chip
            Positioned(
              top: 10,
              left: 10,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.94),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: AppColors.line),
                ),
                child: const Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    _LegendDot(color: AppColors.brand, label: 'Optimized'),
                    SizedBox(width: 10),
                    _LegendDash(label: 'Skipped'),
                    SizedBox(width: 10),
                    _LegendDot(color: AppColors.danger, label: 'Alert'),
                  ],
                ),
              ),
            ),
            // Route switcher pills when showing all routes
            if (showAllRoutes)
              Positioned(
                bottom: 10,
                left: 10,
                right: 10,
                child: SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: [
                      for (final route in routes) ...[
                        Padding(
                          padding: const EdgeInsets.only(right: 6),
                          child: InkWell(
                            borderRadius: BorderRadius.circular(8),
                            onTap: onSelectRoute == null
                                ? null
                                : () => onSelectRoute!(route.id),
                            child: Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 10,
                                vertical: 5,
                              ),
                              decoration: BoxDecoration(
                                color: route.id == activeRouteId
                                    ? routeColorForId(route.id)
                                    : Colors.white.withValues(alpha: 0.94),
                                borderRadius: BorderRadius.circular(8),
                                border: Border.all(
                                  color: route.id == activeRouteId
                                      ? routeColorForId(route.id)
                                      : AppColors.lineStrong,
                                ),
                              ),
                              child: Text(
                                '${route.code} · ${(route.progress * 100).round()}%',
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w700,
                                  color: route.id == activeRouteId
                                      ? Colors.white
                                      : AppColors.ink,
                                  fontFeatures: const [FontFeature.tabularFigures()],
                                ),
                              ),
                            ),
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              ),
            // Simulated live badge
            Positioned(
              top: 10,
              right: 10,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.94),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: AppColors.line),
                ),
                child: const Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(Icons.circle, size: 7, color: AppColors.success),
                    SizedBox(width: 5),
                    Text(
                      'Pune Live Grid',
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w600,
                        color: AppColors.inkMuted,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _LegendDot extends StatelessWidget {
  const _LegendDot({required this.color, required this.label});
  final Color color;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 8,
          height: 8,
          decoration: BoxDecoration(color: color, shape: BoxShape.circle),
        ),
        const SizedBox(width: 4),
        Text(
          label,
          style: const TextStyle(
            fontSize: 10,
            fontWeight: FontWeight.w600,
            color: AppColors.inkMuted,
          ),
        ),
      ],
    );
  }
}

class _LegendDash extends StatelessWidget {
  const _LegendDash({required this.label});
  final String label;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(width: 10, height: 2, color: const Color(0xFF94A3B8)),
        const SizedBox(width: 4),
        Text(
          label,
          style: const TextStyle(
            fontSize: 10,
            fontWeight: FontWeight.w600,
            color: AppColors.inkMuted,
          ),
        ),
      ],
    );
  }
}

class _TransitMapPainter extends CustomPainter {
  _TransitMapPainter({
    required this.routes,
    required this.optimizations,
    required this.activeRouteId,
    required this.alerts,
    this.highlightStopId,
  });

  final List<BusRoute> routes;
  final Map<String, RouteOptimizationResult> optimizations;
  final String activeRouteId;
  final String? highlightStopId;
  final List<SafetyAlert> alerts;

  static const double _designWidth = 960;
  static const double _designHeight = 480;

  Offset _toCanvas(RouteStop stop, Size size) {
    const padX = 28.0;
    const padTop = 34.0;
    const padBottom = 36.0;
    final usableW = math.max(1.0, size.width - padX * 2);
    final usableH = math.max(1.0, size.height - padTop - padBottom);
    return Offset(
      padX + (stop.x / _designWidth) * usableW,
      padTop + (stop.y / _designHeight) * usableH,
    );
  }

  Offset _interpolateOffsets(List<Offset> points, double progress) {
    if (points.isEmpty) return Offset.zero;
    if (points.length == 1) return points.first;
    final clamped = progress.clamp(0.0, 1.0);
    final lengths = <double>[];
    double total = 0;
    for (var i = 0; i < points.length - 1; i++) {
      final len = (points[i + 1] - points[i]).distance;
      lengths.add(len);
      total += len;
    }
    if (total == 0) return points.first;
    final target = clamped * total;
    double acc = 0;
    for (var i = 0; i < lengths.length; i++) {
      final seg = lengths[i];
      if (acc + seg >= target || i == lengths.length - 1) {
        final t = seg == 0 ? 0.0 : ((target - acc) / seg).clamp(0.0, 1.0);
        return Offset.lerp(points[i], points[i + 1], t)!;
      }
      acc += seg;
    }
    return points.last;
  }

  void _drawDashedPath(Canvas canvas, Path path, Paint paint) {
    for (final metric in path.computeMetrics()) {
      double distance = 0;
      const dash = 7.0;
      const gap = 5.0;
      while (distance < metric.length) {
        final next = math.min(distance + dash, metric.length);
        canvas.drawPath(metric.extractPath(distance, next), paint);
        distance += dash + gap;
      }
    }
  }

  @override
  void paint(Canvas canvas, Size size) {
    // Background subtle grid
    final gridPaint = Paint()
      ..color = const Color(0xFFD6E4F7)
      ..strokeWidth = 1;
    const step = 36.0;
    for (double x = 0; x < size.width; x += step) {
      canvas.drawLine(Offset(x, 0), Offset(x, size.height), gridPaint);
    }
    for (double y = 0; y < size.height; y += step) {
      canvas.drawLine(Offset(0, y), Offset(size.width, y), gridPaint);
    }

    // Soft river / arterial shape for geographic context
    final riverPaint = Paint()
      ..color = const Color(0xFFDCEBFC)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 18
      ..strokeCap = StrokeCap.round;
    final river = Path()
      ..moveTo(0, size.height * 0.78)
      ..quadraticBezierTo(
        size.width * 0.42,
        size.height * 0.56,
        size.width,
        size.height * 0.70,
      );
    canvas.drawPath(river, riverPaint);

    // Draw routes
    for (final route in routes) {
      final opt = optimizations[route.id];
      final isSelected = route.id == activeRouteId;
      final baseColor = routeColorForId(route.id);

      // Original baseline route (dashed when stops skipped)
      if (opt != null && opt.isOptimized) {
        final origPath = Path();
        for (var i = 0; i < route.stops.length; i++) {
          final pt = _toCanvas(route.stops[i], size);
          if (i == 0) {
            origPath.moveTo(pt.dx, pt.dy);
          } else {
            origPath.lineTo(pt.dx, pt.dy);
          }
        }
        _drawDashedPath(
          canvas,
          origPath,
          Paint()
            ..color = const Color(0xFF94A3B8).withValues(alpha: isSelected ? 0.9 : 0.4)
            ..style = PaintingStyle.stroke
            ..strokeWidth = 2.0,
        );
      }

      // Active optimized polyline
      final activeStops =
          (opt != null && opt.activeStops.length >= 2) ? opt.activeStops : route.stops;
      final activePoints = activeStops.map((s) => _toCanvas(s, size)).toList();

      final activePath = Path();
      for (var i = 0; i < activePoints.length; i++) {
        if (i == 0) {
          activePath.moveTo(activePoints[i].dx, activePoints[i].dy);
        } else {
          activePath.lineTo(activePoints[i].dx, activePoints[i].dy);
        }
      }

      canvas.drawPath(
        activePath,
        Paint()
          ..color = baseColor.withValues(alpha: isSelected ? 0.2 : 0.08)
          ..style = PaintingStyle.stroke
          ..strokeWidth = isSelected ? 10 : 6
          ..strokeCap = StrokeCap.round
          ..strokeJoin = StrokeJoin.round,
      );

      canvas.drawPath(
        activePath,
        Paint()
          ..color = route.activeStatus == RouteActiveStatus.alert
              ? AppColors.danger
              : baseColor.withValues(alpha: isSelected ? 1.0 : 0.55)
          ..style = PaintingStyle.stroke
          ..strokeWidth = isSelected ? 3.5 : 2.2
          ..strokeCap = StrokeCap.round
          ..strokeJoin = StrokeJoin.round,
      );

      // Stops
      for (final stop in route.stops) {
        final pt = _toCanvas(stop, size);
        final meta = opt?.stopMeta.firstWhere(
          (m) => m.stop.id == stop.id,
          orElse: () => OptimizedStopMeta(
            stop: stop,
            status: OptimizedStopStatus.active,
            orderIndex: 0,
            progress: 0,
            activeStudentCount: 0,
            absentStudentCount: 0,
            studentNames: const [],
          ),
        );
        final isSkipped = meta?.status == OptimizedStopStatus.skipped;
        final isHighlighted = stop.id == highlightStopId;

        if (isHighlighted && !isSkipped) {
          canvas.drawCircle(
            pt,
            15,
            Paint()..color = AppColors.warning.withValues(alpha: 0.22),
          );
        }

        if (stop.isSchool) {
          canvas.drawCircle(
            pt,
            10,
            Paint()..color = AppColors.brandDeep,
          );
          canvas.drawCircle(
            pt,
            10,
            Paint()
              ..color = Colors.white
              ..style = PaintingStyle.stroke
              ..strokeWidth = 2,
          );
        } else {
          canvas.drawCircle(
            pt,
            isHighlighted ? 7.5 : (isSkipped ? 5.5 : 6.0),
            Paint()
              ..color = isSkipped
                  ? const Color(0xFFE2E8F0)
                  : (isHighlighted ? AppColors.warning : Colors.white),
          );
          canvas.drawCircle(
            pt,
            isHighlighted ? 7.5 : (isSkipped ? 5.5 : 6.0),
            Paint()
              ..color = isSkipped
                  ? const Color(0xFF94A3B8)
                  : (isHighlighted ? AppColors.warning : baseColor)
              ..style = PaintingStyle.stroke
              ..strokeWidth = isSelected ? 2.4 : 1.6,
          );
        }

        if (isSelected || stop.isSchool) {
          final label = stop.isSchool ? 'DPS Campus' : stop.name;
          final tp = TextPainter(
            text: TextSpan(
              text: isSkipped ? '$label (skip)' : label,
              style: TextStyle(
                fontSize: stop.isSchool ? 10 : 9.5,
                fontWeight: stop.isSchool || isHighlighted
                    ? FontWeight.w700
                    : FontWeight.w600,
                color: isSkipped ? const Color(0xFF64748B) : AppColors.ink,
                decoration: isSkipped ? TextDecoration.lineThrough : null,
                backgroundColor: Colors.white.withValues(alpha: 0.85),
              ),
            ),
            textDirection: TextDirection.ltr,
          )..layout();
          final dx = (pt.dx - tp.width / 2).clamp(6.0, size.width - tp.width - 6);
          final dy = pt.dy < size.height * 0.28 ? pt.dy + 11 : pt.dy - tp.height - 9;
          tp.paint(canvas, Offset(dx, dy.clamp(28.0, size.height - tp.height - 6)));
        }
      }

      // Live bus marker
      final busPos = _interpolateOffsets(activePoints, route.progress);
      final hasAlert = alerts.any((a) => a.routeId == route.id);
      if (hasAlert) {
        canvas.drawCircle(
          busPos,
          18,
          Paint()..color = AppColors.danger.withValues(alpha: 0.25),
        );
      }
      canvas.drawCircle(
        busPos,
        isSelected ? 11.5 : 9,
        Paint()
          ..color = hasAlert ? AppColors.danger : baseColor,
      );
      canvas.drawCircle(
        busPos,
        isSelected ? 11.5 : 9,
        Paint()
          ..color = Colors.white
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2.2,
      );

      final busLabel = TextPainter(
        text: TextSpan(
          text: route.code,
          style: const TextStyle(
            fontSize: 7.5,
            fontWeight: FontWeight.w800,
            color: Colors.white,
          ),
        ),
        textDirection: TextDirection.ltr,
      )..layout();
      busLabel.paint(
        canvas,
        Offset(busPos.dx - busLabel.width / 2, busPos.dy - busLabel.height / 2),
      );
    }
  }

  @override
  bool shouldRepaint(covariant _TransitMapPainter oldDelegate) {
    return true;
  }
}
