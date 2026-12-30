import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:trackit_app/core/data/seed_data.dart';
import 'package:trackit_app/core/models/transport_models.dart';
import 'package:trackit_app/core/repositories/transport_repository.dart';
import 'package:trackit_app/core/utils/transport_logic.dart';
import 'package:trackit_app/main.dart';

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

  test('ScanMethod includes RFID, Fingerprint, and Face Match only', () {
    expect(ScanMethod.values.length, 3);
    expect(ScanMethod.values, contains(ScanMethod.rfidCard));
    expect(ScanMethod.values, contains(ScanMethod.fingerprint));
    expect(ScanMethod.values, contains(ScanMethod.faceMatch));
  });

  test('buildFleetRoundTripSavings doubles one-way savings and aggregates', () {
    final routes = createInitialRoutes();
    final students = createInitialStudents();
    final opts = {
      for (final r in routes) r.id: optimizeRouteForAttendance(r, students),
    };
    final savings = buildFleetRoundTripSavings(routes, opts);
    expect(savings.entries.length, routes.length);
    expect(savings.totalSavedKm, greaterThan(0));
    expect(savings.totalSavedLitres, greaterThan(0));
    expect(savings.totalSavedInr, greaterThan(0));
  });

  test('Alert timeline builder appends ordered steps', () {
    final initial = createInitialAlertTimeline(
      type: AlertType.sos,
      routeCode: 'R-04',
      reportedBy: 'Driver',
      timestamp: '07:20 AM',
      message: 'Help needed',
    );
    expect(initial.length, 2);

    final updated = appendAlertTimelineStep(
      initial,
      stage: 'acknowledged',
      label: 'Acknowledged by School',
      detail: 'Calling vehicle',
      timestamp: '07:21 AM',
      actor: 'School Desk',
    );
    expect(updated.length, 3);
    expect(updated.last.stage, 'acknowledged');
  });

  test('MockTransportRepository runs in Demo Mode with seeded data', () {
    final repo = MockTransportRepository();
    expect(repo.isDemoMode, isTrue);
    expect(repo.loadInitialRoutes().length, 3);
    expect(repo.loadInitialStudents().isNotEmpty, isTrue);
  });

  testWidgets('TrackIT modular app launches, shows Demo Mode, and switches roles',
      (WidgetTester tester) async {
    await tester.pumpWidget(const ProviderScope(child: TrackItApp()));
    await tester.pump(const Duration(milliseconds: 500));

    expect(find.text('EVERY RIDE.\nACCOUNTED FOR.'), findsOneWidget);
    expect(find.text('PARENT MODULE'), findsOneWidget);
    expect(find.text('SCHOOL MODULE'), findsOneWidget);
    expect(find.text('DRIVER MODULE'), findsOneWidget);

    await tester.tap(find.text('PARENT MODULE'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));

    expect(find.text('DEMO MODE · Sample DPS Pune data (no backend required)'), findsOneWidget);
    expect(find.text('AARAV SHARMA'), findsOneWidget);
    expect(find.text('SOS Alert'), findsOneWidget);

    await tester.tap(find.text('Schools'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));
    expect(find.text('TRANSPORT SAFETY COMMAND'), findsOneWidget);
    expect(find.text('Fleet Round-Trip Savings'), findsOneWidget);

    await tester.tap(find.text('Driver'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));
    expect(find.text('Instant Parent Emergency Alerts'), findsOneWidget);
  });
}
