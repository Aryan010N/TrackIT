import 'package:material_ui/material_ui.dart';

import '../theme/app_theme.dart';

class BusProgressStop {
  const BusProgressStop({
    required this.label,
    required this.position,
    this.active = false,
  });

  final String label;
  final double position; // 0..100
  final bool active;
}

class SchoolBusProgressBar extends StatelessWidget {
  const SchoolBusProgressBar({
    super.key,
    required this.percent,
    required this.label,
    this.rightText,
    this.moving = true,
    this.delayed = false,
    this.compact = false,
    this.stops = const [],
  });

  final double percent;
  final String label;
  final String? rightText;
  final bool moving;
  final bool delayed;
  final bool compact;
  final List<BusProgressStop> stops;

  @override
  Widget build(BuildContext context) {
    final clamped = percent.clamp(0.0, 100.0);
    final trackHeight = compact ? 8.0 : 12.0;
    final busSize = compact ? 22.0 : 28.0;
    final fillColor = delayed ? AppColors.danger : AppColors.brand;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Flexible(
              child: Text(
                label,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontSize: compact ? 11 : 12,
                  fontWeight: FontWeight.w600,
                  color: AppColors.inkMuted,
                ),
              ),
            ),
            if (rightText != null) ...[
              const SizedBox(width: 8),
              Text(
                rightText!,
                style: TextStyle(
                  fontSize: compact ? 11 : 12,
                  fontWeight: FontWeight.w600,
                  color: delayed ? AppColors.danger : AppColors.brand,
                  fontFeatures: const [FontFeature.tabularFigures()],
                ),
              ),
            ],
          ],
        ),
        SizedBox(height: compact ? 8 : 12),
        LayoutBuilder(
          builder: (context, constraints) {
            final width = constraints.maxWidth;
            final progressX = (clamped / 100.0) * width;
            final busLeft = (progressX - busSize / 2).clamp(0.0, width - busSize);

            return SizedBox(
              height: busSize + trackHeight + 4,
              child: Stack(
                clipBehavior: Clip.none,
                alignment: Alignment.bottomLeft,
                children: [
                  // Base track
                  Positioned(
                    left: 0,
                    right: 0,
                    bottom: 2,
                    child: Container(
                      height: trackHeight,
                      decoration: BoxDecoration(
                        color: AppColors.tabTrack,
                        borderRadius: BorderRadius.circular(trackHeight),
                        border: Border.all(color: AppColors.line),
                      ),
                    ),
                  ),
                  // Filled track
                  Positioned(
                    left: 0,
                    width: progressX.clamp(0.0, width),
                    bottom: 2,
                    child: Container(
                      height: trackHeight,
                      decoration: BoxDecoration(
                        color: fillColor,
                        borderRadius: BorderRadius.circular(trackHeight),
                      ),
                    ),
                  ),
                  // Stop dots
                  for (final stop in stops)
                    Positioned(
                      left: ((stop.position.clamp(0.0, 100.0) / 100.0) * width - 5)
                          .clamp(0.0, width - 10),
                      bottom: 2 + (trackHeight - 10) / 2,
                      child: Container(
                        width: 10,
                        height: 10,
                        decoration: BoxDecoration(
                          color: stop.active
                              ? AppColors.warning
                              : (stop.position <= clamped
                                  ? AppColors.surface
                                  : AppColors.lineStrong),
                          shape: BoxShape.circle,
                          border: Border.all(
                            color: stop.active ? AppColors.warning : fillColor,
                            width: 1.5,
                          ),
                        ),
                      ),
                    ),
                  // Bus badge
                  AnimatedPositioned(
                    duration: const Duration(milliseconds: 500),
                    curve: Curves.easeOutCubic,
                    left: busLeft,
                    bottom: trackHeight + 2,
                    child: Container(
                      width: busSize,
                      height: busSize,
                      decoration: BoxDecoration(
                        color: delayed
                            ? AppColors.danger
                            : AppColors.brand,
                        borderRadius: BorderRadius.circular(8),
                        boxShadow: [
                          BoxShadow(
                            color: (delayed ? AppColors.danger : AppColors.brand)
                                .withValues(alpha: 0.3),
                            blurRadius: 8,
                            offset: const Offset(0, 2),
                          ),
                        ],
                      ),
                      child: Icon(
                        delayed
                            ? Icons.warning_amber_rounded
                            : Icons.directions_bus_rounded,
                        color: delayed ? Colors.white : AppColors.onBrand,
                        size: compact ? 14 : 16,
                      ),
                    ),
                  ),
                ],
              ),
            );
          },
        ),
        if (!compact && stops.isNotEmpty) ...[
          const SizedBox(height: 6),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Flexible(
                child: Text(
                  stops.first.label,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(fontSize: 10, color: AppColors.inkSubtle),
                ),
              ),
              Text(
                '${clamped.round()}%',
                style: TextStyle(
                  fontSize: 10,
                  fontWeight: FontWeight.w700,
                  color: moving ? AppColors.brand : AppColors.inkSubtle,
                  fontFeatures: const [FontFeature.tabularFigures()],
                ),
              ),
              Flexible(
                child: Text(
                  stops.last.label,
                  overflow: TextOverflow.ellipsis,
                  textAlign: TextAlign.end,
                  style: const TextStyle(fontSize: 10, color: AppColors.inkSubtle),
                ),
              ),
            ],
          ),
        ],
      ],
    );
  }
}
