import 'package:material_ui/material_ui.dart';

import '../core/models/transport_models.dart';
import '../core/theme/app_theme.dart';

class SplashScreen extends StatelessWidget {
  const SplashScreen({super.key, required this.onEnter});

  final ValueChanged<StakeholderRole> onEnter;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.canvas,
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 32),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 460),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Container(
                    width: 68,
                    height: 68,
                    decoration: BoxDecoration(
                      color: AppColors.brand,
                      borderRadius: BorderRadius.circular(20),
                      boxShadow: [
                        BoxShadow(
                          color: AppColors.brand.withValues(alpha: 0.28),
                          blurRadius: 18,
                          offset: const Offset(0, 8),
                        ),
                      ],
                    ),
                    child: const Icon(
                      Icons.directions_bus_filled_rounded,
                      size: 36,
                      color: AppColors.onBrand,
                    ),
                  ),
                  const SizedBox(height: 18),
                  const Text(
                    'TrackIT',
                    style: TextStyle(
                      fontSize: 32,
                      fontWeight: FontWeight.w800,
                      letterSpacing: -0.6,
                      color: AppColors.ink,
                    ),
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    'School transport safety, verified RFID/biometric boarding, and fuel-optimal live routing.',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 13.5,
                      color: AppColors.inkMuted,
                      height: 1.45,
                    ),
                  ),
                  const SizedBox(height: 28),
                  const Align(
                    alignment: Alignment.centerLeft,
                    child: Text(
                      'Choose a workspace to launch',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: AppColors.inkSubtle,
                      ),
                    ),
                  ),
                  const SizedBox(height: 10),
                  _RoleCard(
                    icon: Icons.family_restroom_rounded,
                    color: AppColors.brand,
                    title: 'Parent App',
                    subtitle: 'Live bus ETA, RFID/biometric status, absence optimization & SOS alerts',
                    onTap: () => onEnter(StakeholderRole.parents),
                  ),
                  const SizedBox(height: 10),
                  _RoleCard(
                    icon: Icons.admin_panel_settings_rounded,
                    color: AppColors.routeR07,
                    title: 'School Control Room',
                    subtitle: 'Multi-route fleet map, biometric roster, fuel savings & alert center',
                    onTap: () => onEnter(StakeholderRole.schools),
                  ),
                  const SizedBox(height: 10),
                  _RoleCard(
                    icon: Icons.local_shipping_rounded,
                    color: AppColors.routeR11,
                    title: 'Driver Console',
                    subtitle: 'Optimized stop sequence, scanner actions & one-tap emergency broadcast',
                    onTap: () => onEnter(StakeholderRole.drivers),
                  ),
                  const SizedBox(height: 24),
                  const Text(
                    'DPS Pune · Interactive Prototype · Offline Simulation',
                    style: TextStyle(fontSize: 11, color: AppColors.inkSubtle),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _RoleCard extends StatelessWidget {
  const _RoleCard({
    required this.icon,
    required this.color,
    required this.title,
    required this.subtitle,
    required this.onTap,
  });

  final IconData icon;
  final Color color;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.surface,
      borderRadius: BorderRadius.circular(14),
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: AppColors.line),
          ),
          child: Row(
            children: [
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: color.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Icon(icon, color: color, size: 22),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: const TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w700,
                        color: AppColors.ink,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      subtitle,
                      style: const TextStyle(
                        fontSize: 12,
                        color: AppColors.inkSubtle,
                      ),
                    ),
                  ],
                ),
              ),
              const Icon(Icons.chevron_right_rounded, color: AppColors.inkSubtle),
            ],
          ),
        ),
      ),
    );
  }
}
