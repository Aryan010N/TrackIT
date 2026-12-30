import '../data/seed_data.dart';
import '../models/transport_models.dart';

/// Contract between TrackIT UI/state and the persistence/network layer.
///
/// TODO(Dhanraj - Backend): Implement `FirebaseTransportRepository` against
/// Cloud Functions, FCM push fan-out, and Razorpay/Cashfree UPI webhooks.
/// TODO(Aryan - DB): Wire Cloud Firestore collections (`schools`, `routes`,
/// `students`, `trips`, `boardingEvents`, `incidentLogs`, `feeInvoices`) and
/// Firebase Realtime Database (`/liveLocations/{vehicleId}`) here.
abstract class ITransportRepository {
  bool get isDemoMode;

  List<BusRoute> loadInitialRoutes();
  List<StudentRecord> loadInitialStudents();
  List<DriverProfile> loadInitialDrivers();
  List<AttendanceEvent> loadInitialAttendanceEvents();
  List<SafetyAlert> loadInitialAlerts();

  // TODO(Dhanraj - Backend): Replace with async Firestore / Cloud Function calls.
  Future<void> syncBoardingEvent(AttendanceEvent event);
  Future<void> syncLeaveStatus({
    required String studentId,
    required bool onLeave,
    String? reason,
  });
  Future<void> dispatchSafetyAlert(SafetyAlert alert);
  Future<void> updateAlertStatus(SafetyAlert alert);
}

/// Standalone Demo Mode repository using DPS Pune sample data so all three
/// modules (Parent, School, Driver) work offline without a live backend.
class MockTransportRepository implements ITransportRepository {
  @override
  bool get isDemoMode => true;

  @override
  List<BusRoute> loadInitialRoutes() => createInitialRoutes();

  @override
  List<StudentRecord> loadInitialStudents() => createInitialStudents();

  @override
  List<DriverProfile> loadInitialDrivers() => createInitialDrivers();

  @override
  List<AttendanceEvent> loadInitialAttendanceEvents() =>
      createInitialAttendanceEvents();

  @override
  List<SafetyAlert> loadInitialAlerts() => createInitialAlerts();

  @override
  Future<void> syncBoardingEvent(AttendanceEvent event) async {
    // Demo Mode: local state updated optimistically.
  }

  @override
  Future<void> syncLeaveStatus({
    required String studentId,
    required bool onLeave,
    String? reason,
  }) async {
    // Demo Mode: local state updated optimistically.
  }

  @override
  Future<void> dispatchSafetyAlert(SafetyAlert alert) async {
    // Demo Mode: local state updated optimistically.
  }

  @override
  Future<void> updateAlertStatus(SafetyAlert alert) async {
    // Demo Mode: local state updated optimistically.
  }
}
