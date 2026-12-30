import 'package:material_ui/material_ui.dart';

import '../models/transport_models.dart';
import '../theme/app_theme.dart';

const List<String> absenceReasons = [
  'Fever / Sick today',
  'Parent drop-off',
  'Family travel',
  'Doctor appointment',
];

Future<void> showAbsenceModal(
  BuildContext context, {
  required String studentName,
  required String stopName,
  required String routeCode,
  required ValueChanged<String> onConfirm,
}) async {
  var selected = absenceReasons.first;
  await showDialog<void>(
    context: context,
    builder: (ctx) {
      return StatefulBuilder(
        builder: (ctx, setState) {
          return AlertDialog(
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
            title: Text(
              'Mark $studentName Not Going',
              style: const TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w700,
                color: AppColors.ink,
              ),
            ),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'If no other student is boarding at $stopName, route $routeCode will skip that stop and recalculate the shortest fuel-efficient path.',
                  style: const TextStyle(fontSize: 12.5, color: AppColors.inkMuted),
                ),
                const SizedBox(height: 14),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (final reason in absenceReasons)
                      ChoiceChip(
                        label: Text(
                          reason,
                          style: TextStyle(
                            fontSize: 12,
                            color: selected == reason ? AppColors.brand : AppColors.inkMuted,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        selected: selected == reason,
                        selectedColor: AppColors.brandSoft,
                        side: BorderSide(
                          color: selected == reason ? AppColors.brand : AppColors.line,
                        ),
                        onSelected: (_) => setState(() => selected = reason),
                      ),
                  ],
                ),
              ],
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.of(ctx).pop(),
                child: const Text('Cancel'),
              ),
              FilledButton(
                style: FilledButton.styleFrom(backgroundColor: AppColors.brand),
                onPressed: () {
                  Navigator.of(ctx).pop();
                  onConfirm(selected);
                },
                child: const Text('Confirm & Optimize'),
              ),
            ],
          );
        },
      );
    },
  );
}

Future<void> showSafetyAlertModal(
  BuildContext context, {
  required AlertType type,
  required String routeCode,
  required String title,
  List<StudentRecord> students = const [],
  String? initialStudentId,
  required void Function(String message, String? studentId) onSubmit,
}) async {
  final noteController = TextEditingController();
  var selectedStudentId = initialStudentId ?? (students.isNotEmpty ? students.first.id : null);

  await showDialog<void>(
    context: context,
    builder: (ctx) {
      return StatefulBuilder(
        builder: (ctx, setState) {
          final isSickness = type == AlertType.sickness;
          final hint = switch (type) {
            AlertType.sickness =>
              'e.g., Motion sickness / fever; seated in front row near driver...',
            AlertType.accident =>
              'e.g., Minor collision near Baner signal; all students safe...',
            AlertType.sos =>
              'e.g., Emergency medical or security help needed immediately...',
          };

          return AlertDialog(
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
            title: Text(
              title,
              style: const TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w700,
                color: AppColors.ink,
              ),
            ),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (isSickness && students.isNotEmpty) ...[
                  const Text(
                    'Affected Student',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: AppColors.ink,
                    ),
                  ),
                  const SizedBox(height: 6),
                  DropdownButtonFormField<String>(
                    initialValue: selectedStudentId,
                    items: [
                      for (final s in students)
                        DropdownMenuItem(
                          value: s.id,
                          child: Text(
                            '${s.name} (Grade ${s.grade}-${s.section})',
                            style: const TextStyle(fontSize: 12.5),
                          ),
                        ),
                    ],
                    onChanged: (v) => setState(() => selectedStudentId = v),
                  ),
                  const SizedBox(height: 12),
                ],
                TextField(
                  controller: noteController,
                  maxLines: 3,
                  decoration: InputDecoration(
                    hintText: hint,
                    hintStyle: const TextStyle(fontSize: 12, color: AppColors.inkSubtle),
                  ),
                ),
              ],
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.of(ctx).pop(),
                child: const Text('Cancel'),
              ),
              FilledButton(
                style: FilledButton.styleFrom(
                  backgroundColor: isSickness ? AppColors.warning : AppColors.danger,
                  foregroundColor: isSickness ? AppColors.onBrand : Colors.white,
                ),
                onPressed: () {
                  final text = noteController.text.trim();
                  Navigator.of(ctx).pop();
                  onSubmit(text, isSickness ? selectedStudentId : null);
                },
                child: Text('Dispatch ($routeCode)'),
              ),
            ],
          );
        },
      );
    },
  );

  noteController.dispose();
}
