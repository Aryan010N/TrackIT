import 'package:material_ui/material_ui.dart';

class AppColors {
  static const Color brand = Color(0xFF1D4ED8);
  static const Color brandHover = Color(0xFF1E40AF);
  static const Color brandDeep = Color(0xFF0F2957);
  static const Color brandSoft = Color(0xFFEFF6FF);
  static const Color brandBorder = Color(0xFF93C5FD);

  static const Color surface = Color(0xFFFFFFFF);
  static const Color canvas = Color(0xFFF3F7FD);
  static const Color surfaceMuted = Color(0xFFF6F9FE);
  static const Color tabTrack = Color(0xFFEBF2FC);

  static const Color ink = Color(0xFF0F2957);
  static const Color inkMuted = Color(0xFF334E7B);
  static const Color inkSubtle = Color(0xFF5B7399);

  static const Color line = Color(0xFFDCE7F7);
  static const Color lineSoft = Color(0xFFE6EFFC);
  static const Color lineStrong = Color(0xFFC9DCF8);

  static const Color success = Color(0xFF047857);
  static const Color successBg = Color(0xFFECFDF5);
  static const Color successBorder = Color(0xFFA7F3D0);

  static const Color warning = Color(0xFFB45309);
  static const Color warningBg = Color(0xFFFFFBEB);
  static const Color warningBorder = Color(0xFFFCD34D);

  static const Color danger = Color(0xFFDC2626);
  static const Color dangerDark = Color(0xFFB91C1C);
  static const Color dangerBg = Color(0xFFFEF2F2);
  static const Color dangerBorder = Color(0xFFFCA5A5);

  static const Color routeR04 = Color(0xFF1D4ED8);
  static const Color routeR07 = Color(0xFF059669);
  static const Color routeR11 = Color(0xFF7C3AED);
}

class AppTheme {
  static ThemeData light() {
    final base = ThemeData(
      useMaterial3: true,
      colorScheme: ColorScheme.fromSeed(
        seedColor: AppColors.brand,
        primary: AppColors.brand,
        secondary: AppColors.inkMuted,
        surface: AppColors.surface,
        error: AppColors.danger,
        brightness: Brightness.light,
      ),
      scaffoldBackgroundColor: AppColors.canvas,
    );

    return base.copyWith(
      appBarTheme: const AppBarTheme(
        backgroundColor: AppColors.surface,
        foregroundColor: AppColors.ink,
        elevation: 0,
        scrolledUnderElevation: 0,
      ),
      cardTheme: CardThemeData(
        color: AppColors.surface,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(14),
          side: const BorderSide(color: AppColors.line),
        ),
      ),
      dividerTheme: const DividerThemeData(
        color: AppColors.tabTrack,
        thickness: 1,
        space: 1,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: AppColors.surface,
        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(10),
          borderSide: const BorderSide(color: AppColors.lineStrong),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(10),
          borderSide: const BorderSide(color: AppColors.lineStrong),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(10),
          borderSide: const BorderSide(color: AppColors.brand, width: 1.5),
        ),
      ),
      textTheme: base.textTheme.apply(
        bodyColor: AppColors.ink,
        displayColor: AppColors.ink,
      ),
    );
  }
}
