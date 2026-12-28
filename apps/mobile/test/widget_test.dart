import 'package:flutter_test/flutter_test.dart';
import 'package:trackit_app/data/seed_data.dart';
import 'package:trackit_app/main.dart';
import 'package:trackit_app/models/transport_models.dart';
import 'package:trackit_app/utils/transport_logic.dart';

void main() {
  test('Route optimization skips stops with all students on leave', () {
    final routes = createInitialRoutes();
    final students = createInitialStudents();
    final r04 = routes.firstWhere((r) => r.id == 'r-04');

    final opt = optimizeRouteForAttendance(r04, students);

    expect(opt.isOptimized, isTrue);
    expect(opt.skippedStops.any((s) => s.id == 'st-r04-5'), isTrue);
    expect(opt.distanceSavedKm, greaterThan(0));
    expect(opt.fuelSavedLitres, greaterThan(0));
    expect(opt.co2SavedKg, greaterThan(0));
  });

  test('formatINR formats Indian currency correctly', () {
    expect(formatINR(0), '₹0');
    expect(formatINR(450), '₹450');
    expect(formatINR(1250), '₹1,250');
    expect(formatINR(125000), '₹1,25,000');
  });

  test('calculateAttendanceSummary accounts for boarded and leave', () {
    final students = createInitialStudents();
    final summary = calculateAttendanceSummary(students);
    expect(summary.total, students.length);
    expect(summary.boarded, greaterThan(0));
    expect(summary.notGoing, greaterThan(0));
    expect(summary.verifiedPercent, inInclusiveRange(0, 100));
  });

  testWidgets('TrackIT app launches splash and navigates to Parent screen',
      (WidgetTester tester) async {
    await tester.pumpWidget(const TrackItApp());

    expect(find.text('TrackIT'), findsOneWidget);
    expect(find.text('Parent App'), findsOneWidget);
    expect(find.text('School Control Room'), findsOneWidget);
    expect(find.text('Driver Console'), findsOneWidget);

    await tester.tap(find.text('Parent App'));
    await tester.pumpAndSettle();

    expect(find.text('Aarav Sharma'), findsOneWidget);
    expect(find.text('SOS Alert'), findsOneWidget);
    expect(find.text('Parents'), findsOneWidget);
    expect(find.text('Schools'), findsOneWidget);
    expect(find.text('Driver'), findsOneWidget);

    // Ensure navigation to Schools and Driver works cleanly
    await tester.tap(find.text('Schools'));
    await tester.pumpAndSettle();
    expect(find.text('Transport Safety Command'), findsOneWidget);

    await tester.tap(find.text('Driver'));
    await tester.pumpAndSettle();
    expect(find.text('Instant Parent Emergency Alerts'), findsOneWidget);
  });

  test('AttendanceStatus enum sanity check', () {
    expect(AttendanceStatus.values.length, 4);
  });
}
