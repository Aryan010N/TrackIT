import 'package:material_ui/material_ui.dart';

import '../models/transport_models.dart';
import '../theme/app_theme.dart';

Future<void> showScanSimulatorModal(
  BuildContext context, {
  required StudentRecord student,
  required ScanMethod initialMethod,
  required void Function(AttendanceEventType action, ScanMethod method) onVerified,
}) async {
  var method = initialMethod;
  var action = AttendanceEventType.boarded;
  var verified = false;

  await showDialog<void>(
    context: context,
    builder: (ctx) {
      return StatefulBuilder(
        builder: (ctx, setState) {
          final icon = switch (method) {
            ScanMethod.rfidCard => Icons.contactless_rounded,
            ScanMethod.fingerprint => Icons.fingerprint_rounded,
            ScanMethod.faceMatch => Icons.face_retouching_natural_rounded,
          };

          return AlertDialog(
            title: Text(
              'Scan Verification · ${student.name}',
              style: const TextStyle(fontSize: 16.5, fontWeight: FontWeight.w800),
            ),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 84,
                  height: 84,
                  decoration: BoxDecoration(
                    color: verified ? AppColors.successBg : AppColors.brandSoft,
                    shape: BoxShape.circle,
                    border: Border.all(
                      color: verified ? AppColors.success : AppColors.brand,
                      width: 2,
                    ),
                  ),
                  child: Icon(
                    verified ? Icons.check_rounded : icon,
                    size: 40,
                    color: verified ? AppColors.success : AppColors.brand,
                  ),
                ),
                const SizedBox(height: 12),
                Text(
                  verified
                      ? '${student.name} ${action == AttendanceEventType.boarded ? 'entered' : 'exited'} the bus.'
                      : 'Tag: ${student.rfidTag} · Bio: ${student.biometricId}',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                    color: verified ? AppColors.success : AppColors.inkMuted,
                    fontFamily: verified ? null : 'monospace',
                  ),
                ),
                const SizedBox(height: 14),
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  alignment: WrapAlignment.center,
                  children: [
                    for (final m in ScanMethod.values)
                      ChoiceChip(
                        label: Text(
                          m.shortLabel,
                          style: TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w700,
                            color: method == m ? AppColors.onBrand : AppColors.inkMuted,
                          ),
                        ),
                        selected: method == m,
                        showCheckmark: false,
                        onSelected: (_) => setState(() {
                          method = m;
                          verified = false;
                        }),
                      ),
                  ],
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: ChoiceChip(
                        label: Center(
                          child: Text(
                            'Boarded',
                            style: TextStyle(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w700,
                              color: action == AttendanceEventType.boarded
                                  ? AppColors.onBrand
                                  : AppColors.inkMuted,
                            ),
                          ),
                        ),
                        selected: action == AttendanceEventType.boarded,
                        showCheckmark: false,
                        onSelected: (_) => setState(() => action = AttendanceEventType.boarded),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: ChoiceChip(
                        label: Center(
                          child: Text(
                            'Alighted',
                            style: TextStyle(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w700,
                              color: action == AttendanceEventType.alighted
                                  ? AppColors.onBrand
                                  : AppColors.inkMuted,
                            ),
                          ),
                        ),
                        selected: action == AttendanceEventType.alighted,
                        showCheckmark: false,
                        onSelected: (_) => setState(() => action = AttendanceEventType.alighted),
                      ),
                    ),
                  ],
                ),
              ],
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.of(ctx).pop(),
                child: const Text('Close'),
              ),
              FilledButton(
                onPressed: () {
                  onVerified(action, method);
                  setState(() => verified = true);
                },
                child: Text(verified ? 'Scan Again' : 'Simulate Scan'),
              ),
            ],
          );
        },
      );
    },
  );
}
