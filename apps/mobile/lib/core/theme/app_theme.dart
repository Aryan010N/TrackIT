import 'package:google_fonts/google_fonts.dart';
import 'package:material_ui/material_ui.dart';

/// Design tokens matching Samarth's TrackIT UI system (`Samarth1719/trackit`):
/// - Fonts: Big Shoulders Display (display), Inter (body), JetBrains Mono (mono/eyebrows)
/// - Palette: #080A0C obsidian, #1B1F22 charcoal, #FFD21F school-bus yellow, #F5F5F2 bone
class AppColors {
  // Primary safety accent (school-bus yellow)
  static const Color brand = Color(0xFFFFD21F);
  static const Color brandHover = Color(0xFFFFE04F);
  static const Color brandDeep = Color(0xFF080A0C);
  static const Color brandSoft = Color(0xFF2B2610);
  static const Color brandBorder = Color(0xFF8C7311);
  static const Color onBrand = Color(0xFF080A0C);

  // Dark obsidian surfaces
  static const Color canvas = Color(0xFF080A0C);
  static const Color ink2 = Color(0xFF111416);
  static const Color surface = Color(0xFF1B1F22);
  static const Color surfaceMuted = Color(0xFF14181B);
  static const Color surfaceElevated = Color(0xFF252A2E);
  static const Color tabTrack = Color(0xFF111416);

  // High-contrast typography
  static const Color ink = Color(0xFFF5F5F2); // bone
  static const Color inkMuted = Color(0xFFD0D3D6);
  static const Color inkSubtle = Color(0xFF9A9FA3); // mute

  // Hairline borders
  static const Color line = Color(0xFF2C3237);
  static const Color lineSoft = Color(0xFF22272B);
  static const Color lineStrong = Color(0xFF3E464D);

  // Semantic safety status colors
  static const Color success = Color(0xFF4ADE80);
  static const Color successBg = Color(0xFF0D2618);
  static const Color successBorder = Color(0xFF1E663C);

  static const Color warning = Color(0xFFFFD21F);
  static const Color warningBg = Color(0xFF2A240D);
  static const Color warningBorder = Color(0xFF7D6610);

  static const Color danger = Color(0xFFF04444);
  static const Color dangerDark = Color(0xFFDC2626);
  static const Color dangerBg = Color(0xFF2B1111);
  static const Color dangerBorder = Color(0xFF7F2323);

  // Route line colors (high visibility on dark obsidian map)
  static const Color routeR04 = Color(0xFFFFD21F);
  static const Color routeR07 = Color(0xFF4ADE80);
  static const Color routeR11 = Color(0xFF60A5FA);
}

class AppTypography {
  static TextStyle display(
    double size, {
    Color color = AppColors.ink,
    FontWeight weight = FontWeight.w800,
    double height = 0.94,
  }) {
    return GoogleFonts.bigShouldersDisplay(
      fontSize: size,
      fontWeight: weight,
      color: color,
      height: height,
      letterSpacing: -0.2,
    );
  }

  static TextStyle mono(
    double size, {
    Color color = AppColors.brand,
    FontWeight weight = FontWeight.w600,
    double letterSpacing = 1.6,
  }) {
    return GoogleFonts.jetBrainsMono(
      fontSize: size,
      fontWeight: weight,
      color: color,
      letterSpacing: letterSpacing,
    );
  }
}

class AppTheme {
  static ThemeData light() => dark();

  static ThemeData dark() {
    final base = ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      colorScheme: const ColorScheme.dark(
        primary: AppColors.brand,
        onPrimary: AppColors.onBrand,
        secondary: AppColors.inkMuted,
        onSecondary: AppColors.canvas,
        surface: AppColors.surface,
        onSurface: AppColors.ink,
        error: AppColors.danger,
        onError: Colors.white,
      ),
      scaffoldBackgroundColor: AppColors.canvas,
    );

    final interFamily = GoogleFonts.inter().fontFamily;
    final interTheme = base.textTheme.apply(
      fontFamily: interFamily,
      bodyColor: AppColors.ink,
      displayColor: AppColors.ink,
    );

    return base.copyWith(
      textTheme: interTheme,
      appBarTheme: const AppBarTheme(
        backgroundColor: AppColors.ink2,
        foregroundColor: AppColors.ink,
        elevation: 0,
        scrolledUnderElevation: 0,
      ),
      cardTheme: CardThemeData(
        color: AppColors.surface,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(4),
          side: const BorderSide(color: AppColors.line),
        ),
      ),
      dividerTheme: const DividerThemeData(
        color: AppColors.lineSoft,
        thickness: 1,
        space: 1,
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: AppColors.ink2,
        indicatorColor: AppColors.brandSoft,
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          final selected = states.contains(WidgetState.selected);
          return GoogleFonts.jetBrainsMono(
            fontSize: 10.5,
            fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
            color: selected ? AppColors.brand : AppColors.inkSubtle,
          );
        }),
        iconTheme: WidgetStateProperty.resolveWith((states) {
          final selected = states.contains(WidgetState.selected);
          return IconThemeData(
            color: selected ? AppColors.brand : AppColors.inkSubtle,
          );
        }),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: AppColors.brand,
          foregroundColor: AppColors.onBrand,
          textStyle: GoogleFonts.inter(
            fontWeight: FontWeight.w700,
            letterSpacing: 0.4,
          ),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(3)),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: AppColors.ink,
          side: const BorderSide(color: AppColors.lineStrong),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(3)),
        ),
      ),
      chipTheme: base.chipTheme.copyWith(
        backgroundColor: AppColors.surfaceElevated,
        selectedColor: AppColors.brand,
        side: const BorderSide(color: AppColors.line),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(3)),
        labelStyle: GoogleFonts.jetBrainsMono(
          color: AppColors.inkMuted,
          fontSize: 11,
        ),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: AppColors.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(4),
          side: const BorderSide(color: AppColors.brandBorder),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: AppColors.ink2,
        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(3),
          borderSide: const BorderSide(color: AppColors.lineStrong),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(3),
          borderSide: const BorderSide(color: AppColors.lineStrong),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(3),
          borderSide: const BorderSide(color: AppColors.brand, width: 1.5),
        ),
      ),
    );
  }
}
