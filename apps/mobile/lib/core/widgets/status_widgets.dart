import 'package:material_ui/material_ui.dart';

import '../models/transport_models.dart';
import '../theme/app_theme.dart';

class KpiCard extends StatelessWidget {
  const KpiCard({
    super.key,
    required this.label,
    required this.value,
    required this.subtitle,
    this.valueColor = AppColors.ink,
  });

  final String label;
  final String value;
  final String subtitle;
  final Color valueColor;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: AppColors.line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label.toUpperCase(),
            style: const TextStyle(
              fontSize: 10.5,
              fontWeight: FontWeight.w600,
              letterSpacing: 0.6,
              color: AppColors.inkSubtle,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            value,
            style: TextStyle(
              fontSize: 22,
              fontWeight: FontWeight.w800,
              color: valueColor,
              fontFeatures: const [FontFeature.tabularFigures()],
            ),
          ),
          const SizedBox(height: 2),
          Text(
            subtitle,
            style: const TextStyle(
              fontSize: 11,
              color: AppColors.inkSubtle,
              fontFeatures: [FontFeature.tabularFigures()],
            ),
          ),
        ],
      ),
    );
  }
}

class MetricTile extends StatelessWidget {
  const MetricTile({
    super.key,
    required this.label,
    required this.value,
    this.valueColor = AppColors.ink,
    this.bgColor = AppColors.surfaceMuted,
    this.borderColor = AppColors.lineSoft,
    this.labelColor = AppColors.inkSubtle,
  });

  final String label;
  final String value;
  final Color valueColor;
  final Color bgColor;
  final Color borderColor;
  final Color labelColor;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: bgColor,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: borderColor),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label,
            style: TextStyle(
              fontSize: 10.5,
              color: labelColor,
              fontWeight: FontWeight.w500,
            ),
          ),
          const SizedBox(height: 3),
          Text(
            value,
            style: TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.w800,
              color: valueColor,
              fontFeatures: const [FontFeature.tabularFigures()],
            ),
          ),
        ],
      ),
    );
  }
}

class DemoModeBanner extends StatelessWidget {
  const DemoModeBanner({super.key});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
      decoration: const BoxDecoration(
        color: AppColors.brandSoft,
        border: Border(bottom: BorderSide(color: AppColors.brandBorder, width: 0.7)),
      ),
      child: const Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(Icons.science_outlined, size: 13, color: AppColors.brand),
          SizedBox(width: 6),
          Text(
            'DEMO MODE · Sample DPS Pune data (no backend required)',
            style: TextStyle(
              fontSize: 10.5,
              fontWeight: FontWeight.w700,
              letterSpacing: 0.2,
              color: AppColors.brand,
            ),
          ),
        ],
      ),
    );
  }
}

class SirenAlertBar extends StatelessWidget {
  const SirenAlertBar({
    super.key,
    required this.onSilence,
  });

  final VoidCallback onSilence;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
      color: AppColors.danger,
      child: Row(
        children: [
          const Icon(Icons.campaign_rounded, size: 18, color: Colors.white),
          const SizedBox(width: 8),
          const Expanded(
            child: Text(
              'ACCIDENT SIREN ACTIVE · Emergency response notified',
              style: TextStyle(
                fontSize: 11.5,
                fontWeight: FontWeight.w800,
                color: Colors.white,
              ),
            ),
          ),
          TextButton(
            style: TextButton.styleFrom(
              backgroundColor: Colors.black.withValues(alpha: 0.28),
              foregroundColor: Colors.white,
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              minimumSize: Size.zero,
              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
            ),
            onPressed: onSilence,
            child: const Text('Silence', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700)),
          ),
        ],
      ),
    );
  }
}

class ToastBanner extends StatelessWidget {
  const ToastBanner({
    super.key,
    required this.message,
    required this.onDismiss,
  });

  final ToastMessage message;
  final VoidCallback onDismiss;

  @override
  Widget build(BuildContext context) {
    final (bg, border, fg) = switch (message.tone) {
      ToastTone.critical => (const Color(0xFF3A0C0C), AppColors.danger, Colors.white),
      ToastTone.warning => (const Color(0xFF332906), AppColors.brand, AppColors.brand),
      ToastTone.success => (AppColors.successBg, AppColors.success, AppColors.success),
      ToastTone.info => (AppColors.surfaceElevated, AppColors.brand, AppColors.ink),
    };

    return Material(
      color: Colors.transparent,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
        decoration: BoxDecoration(
          color: bg,
          borderRadius: BorderRadius.circular(10),
          border: Border.all(color: border),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.45),
              blurRadius: 14,
              offset: const Offset(0, 6),
            ),
          ],
        ),
        child: Row(
          children: [
            Expanded(
              child: Text(
                message.text,
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  color: fg,
                ),
              ),
            ),
            const SizedBox(width: 8),
            InkWell(
              onTap: onDismiss,
              child: Icon(Icons.close, size: 16, color: fg.withValues(alpha: 0.8)),
            ),
          ],
        ),
      ),
    );
  }
}
