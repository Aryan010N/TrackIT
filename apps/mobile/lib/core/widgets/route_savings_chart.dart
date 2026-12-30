import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';

import '../theme/app_theme.dart';
import '../utils/transport_logic.dart';

class RouteSavingsChart extends StatelessWidget {
  const RouteSavingsChart({super.key, required this.savings});

  final FleetRoundTripSavings savings;

  @override
  Widget build(BuildContext context) {
    final maxOrig = savings.entries.fold<double>(
      1.0,
      (m, e) => math.max(m, e.originalKm),
    );

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.bar_chart_rounded, size: 18, color: AppColors.brand),
                const SizedBox(width: 6),
                const Expanded(
                  child: Text(
                    'Fleet Round-Trip Savings',
                    style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
                  ),
                ),
                Text(
                  '-${savings.totalSavedKm.toStringAsFixed(1)} km · ${formatINR(savings.totalSavedInr)}',
                  style: const TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w800,
                    color: AppColors.success,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            for (final entry in savings.entries) ...[
              Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          entry.routeCode,
                          style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800),
                        ),
                        Text(
                          '${entry.optimizedKm.toStringAsFixed(1)} / ${entry.originalKm.toStringAsFixed(1)} km (-${entry.savedLitres.toStringAsFixed(2)} L)',
                          style: const TextStyle(
                            fontSize: 10.5,
                            color: AppColors.inkSubtle,
                            fontFeatures: [FontFeature.tabularFigures()],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 4),
                    Stack(
                      children: [
                        Container(
                          height: 10,
                          width: double.infinity,
                          decoration: BoxDecoration(
                            color: AppColors.ink2,
                            borderRadius: BorderRadius.circular(5),
                          ),
                        ),
                        FractionallySizedBox(
                          widthFactor: (entry.originalKm / maxOrig).clamp(0.06, 1.0),
                          child: Container(
                            height: 10,
                            decoration: BoxDecoration(
                              color: AppColors.lineStrong,
                              borderRadius: BorderRadius.circular(5),
                            ),
                          ),
                        ),
                        FractionallySizedBox(
                          widthFactor: (entry.optimizedKm / maxOrig).clamp(0.06, 1.0),
                          child: Container(
                            height: 10,
                            decoration: BoxDecoration(
                              color: AppColors.brand,
                              borderRadius: BorderRadius.circular(5),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
            const Divider(height: 14),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  '${savings.totalSavedLitres.toStringAsFixed(2)} L fuel saved / day',
                  style: const TextStyle(fontSize: 11, color: AppColors.inkMuted),
                ),
                Text(
                  '${savings.totalSavedCo2Kg.toStringAsFixed(2)} kg CO₂ avoided',
                  style: const TextStyle(fontSize: 11, color: AppColors.success, fontWeight: FontWeight.w600),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
