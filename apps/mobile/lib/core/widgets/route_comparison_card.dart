import 'package:material_ui/material_ui.dart';

import '../models/transport_models.dart';
import '../theme/app_theme.dart';
import '../utils/transport_logic.dart';
import 'status_widgets.dart';

class RouteComparisonCard extends StatelessWidget {
  const RouteComparisonCard({
    super.key,
    required this.route,
    required this.optimization,
  });

  final BusRoute route;
  final RouteOptimizationResult optimization;

  @override
  Widget build(BuildContext context) {
    final maxKm = optimization.originalDistanceKm > 0
        ? optimization.originalDistanceKm
        : 1.0;
    final optRatio = (optimization.optimizedDistanceKm / maxKm).clamp(0.08, 1.0);

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.alt_route_rounded, size: 18, color: AppColors.brand),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    'Route ${route.code} · Before vs Optimized',
                    style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
                  ),
                ),
                if (optimization.isOptimized)
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                    decoration: BoxDecoration(
                      color: AppColors.successBg,
                      borderRadius: BorderRadius.circular(6),
                      border: Border.all(color: AppColors.successBorder),
                    ),
                    child: Text(
                      '-${optimization.efficiencyGainPercent}%',
                      style: const TextStyle(
                        fontSize: 10.5,
                        fontWeight: FontWeight.w800,
                        color: AppColors.success,
                      ),
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 12),
            _ComparisonBar(
              label: 'Original (${route.stops.length} stops)',
              valueText: '${optimization.originalDistanceKm.toStringAsFixed(1)} km',
              ratio: 1.0,
              color: AppColors.inkSubtle,
            ),
            const SizedBox(height: 8),
            _ComparisonBar(
              label: 'Optimized (${optimization.activeStops.length} stops)',
              valueText: '${optimization.optimizedDistanceKm.toStringAsFixed(1)} km',
              ratio: optRatio,
              color: AppColors.brand,
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: MetricTile(
                    label: 'Fuel Saved',
                    value: '${optimization.fuelSavedLitres.toStringAsFixed(2)} L',
                    bgColor: AppColors.successBg,
                    borderColor: AppColors.successBorder,
                    labelColor: AppColors.success,
                    valueColor: AppColors.success,
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: MetricTile(
                    label: 'Cost Saved',
                    value: formatINR(optimization.fuelCostSavedInr),
                    valueColor: AppColors.brand,
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: MetricTile(
                    label: 'CO₂ Avoided',
                    value: '${optimization.co2SavedKg.toStringAsFixed(2)} kg',
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _ComparisonBar extends StatelessWidget {
  const _ComparisonBar({
    required this.label,
    required this.valueText,
    required this.ratio,
    required this.color,
  });

  final String label;
  final String valueText;
  final double ratio;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(label, style: const TextStyle(fontSize: 11, color: AppColors.inkMuted)),
            Text(
              valueText,
              style: const TextStyle(
                fontSize: 11.5,
                fontWeight: FontWeight.w700,
                color: AppColors.ink,
                fontFeatures: [FontFeature.tabularFigures()],
              ),
            ),
          ],
        ),
        const SizedBox(height: 4),
        ClipRRect(
          borderRadius: BorderRadius.circular(5),
          child: Container(
            height: 8,
            color: AppColors.ink2,
            alignment: Alignment.centerLeft,
            child: FractionallySizedBox(
              widthFactor: ratio.clamp(0.05, 1.0),
              child: Container(color: color),
            ),
          ),
        ),
      ],
    );
  }
}
