import 'package:material_ui/material_ui.dart';

import '../models/transport_models.dart';
import '../theme/app_theme.dart';

class AlertTimelineWidget extends StatefulWidget {
  const AlertTimelineWidget({
    super.key,
    required this.steps,
    this.initiallyExpanded = false,
  });

  final List<AlertTimelineStep> steps;
  final bool initiallyExpanded;

  @override
  State<AlertTimelineWidget> createState() => _AlertTimelineWidgetState();
}

class _AlertTimelineWidgetState extends State<AlertTimelineWidget> {
  late bool _expanded;

  @override
  void initState() {
    super.initState();
    _expanded = widget.initiallyExpanded;
  }

  @override
  Widget build(BuildContext context) {
    if (widget.steps.isEmpty) return const SizedBox.shrink();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        InkWell(
          borderRadius: BorderRadius.circular(6),
          onTap: () => setState(() => _expanded = !_expanded),
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 4),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(Icons.timeline_rounded, size: 15, color: AppColors.brand),
                const SizedBox(width: 5),
                Text(
                  '${_expanded ? 'Hide' : 'View'} timeline (${widget.steps.length} steps)',
                  style: const TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w700,
                    color: AppColors.brand,
                  ),
                ),
                const SizedBox(width: 2),
                Icon(
                  _expanded ? Icons.expand_less_rounded : Icons.expand_more_rounded,
                  size: 16,
                  color: AppColors.brand,
                ),
              ],
            ),
          ),
        ),
        if (_expanded) ...[
          const SizedBox(height: 8),
          for (var i = 0; i < widget.steps.length; i++) ...[
            Builder(builder: (_) {
              final step = widget.steps[i];
              final isLast = i == widget.steps.length - 1;
              final dotColor = switch (step.stage) {
                'resolved' => AppColors.success,
                'acknowledged' => AppColors.brand,
                'triggered' => AppColors.danger,
                _ => AppColors.routeR11,
              };
              return IntrinsicHeight(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Column(
                      children: [
                        Container(
                          width: 10,
                          height: 10,
                          margin: const EdgeInsets.only(top: 3),
                          decoration: BoxDecoration(
                            color: dotColor,
                            shape: BoxShape.circle,
                          ),
                        ),
                        if (!isLast)
                          Expanded(
                            child: Container(
                              width: 1.5,
                              color: AppColors.lineStrong,
                            ),
                          ),
                      ],
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Flexible(
                                  child: Text(
                                    step.label,
                                    style: const TextStyle(
                                      fontSize: 12,
                                      fontWeight: FontWeight.w700,
                                      color: AppColors.ink,
                                    ),
                                  ),
                                ),
                                Text(
                                  step.timestamp,
                                  style: const TextStyle(
                                    fontSize: 10.5,
                                    fontFamily: 'monospace',
                                    color: AppColors.inkSubtle,
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 2),
                            Text(
                              step.detail,
                              style: const TextStyle(fontSize: 11, color: AppColors.inkMuted),
                            ),
                            Text(
                              step.actor,
                              style: const TextStyle(fontSize: 10, color: AppColors.inkSubtle),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              );
            }),
          ],
        ],
      ],
    );
  }
}
