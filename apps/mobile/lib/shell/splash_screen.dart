import 'package:material_ui/material_ui.dart';

import '../core/models/transport_models.dart';
import '../core/theme/app_theme.dart';
import '../core/widgets/samarth_surfaces.dart';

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
              child: SlideInReveal(
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Container(width: 28, height: 1, color: AppColors.brand),
                        const SizedBox(width: 10),
                        Text(
                          'TRACKIT · SAFETY PLATFORM',
                          style: AppTypography.mono(10.5, letterSpacing: 2.2),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    Text(
                      'EVERY RIDE.\nACCOUNTED FOR.',
                      textAlign: TextAlign.center,
                      style: AppTypography.display(46, height: 0.9),
                    ),
                    const SizedBox(height: 10),
                    const Text(
                      'School transport safety, verified RFID/biometric boarding, and fuel-optimal live routing.',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        fontSize: 13.5,
                        color: AppColors.inkMuted,
                        height: 1.45,
                      ),
                    ),
                    const SizedBox(height: 22),
                    const HairlineDivider(),
                    const SizedBox(height: 20),
                    Align(
                      alignment: Alignment.centerLeft,
                      child: Text(
                        'SELECT MODULE',
                        style: AppTypography.mono(10.5, color: AppColors.inkSubtle),
                      ),
                    ),
                    const SizedBox(height: 10),
                    _RoleCard(
                      icon: Icons.family_restroom_rounded,
                      color: AppColors.brand,
                      title: 'PARENT MODULE',
                      subtitle: 'Live bus ETA, RFID/biometric status, absence optimization & SOS alerts',
                      onTap: () => onEnter(StakeholderRole.parents),
                    ),
                    const SizedBox(height: 10),
                    _RoleCard(
                      icon: Icons.admin_panel_settings_rounded,
                      color: AppColors.routeR07,
                      title: 'SCHOOL MODULE',
                      subtitle: 'Multi-route fleet map, biometric roster, fuel savings & alert center',
                      onTap: () => onEnter(StakeholderRole.schools),
                    ),
                    const SizedBox(height: 10),
                    _RoleCard(
                      icon: Icons.local_shipping_rounded,
                      color: AppColors.routeR11,
                      title: 'DRIVER MODULE',
                      subtitle: 'Optimized stop sequence, scan simulator & one-tap emergency broadcast',
                      onTap: () => onEnter(StakeholderRole.drivers),
                    ),
                    const SizedBox(height: 24),
                    Text(
                      'DPS PUNE · DEMO MODE · OFFLINE SIMULATION',
                      style: AppTypography.mono(10, color: AppColors.inkSubtle, letterSpacing: 1.4),
                    ),
                  ],
                ),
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
    return InkWell(
      borderRadius: BorderRadius.circular(4),
      onTap: onTap,
      child: GlassCard(
        accentColor: color,
        child: Row(
          children: [
            Container(
              width: 42,
              height: 42,
              decoration: BoxDecoration(
                color: color.withValues(alpha: 0.14),
                borderRadius: BorderRadius.circular(3),
                border: Border.all(color: color.withValues(alpha: 0.4)),
              ),
              child: Icon(icon, color: color, size: 21),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: AppTypography.display(20, color: AppColors.ink),
                  ),
                  const SizedBox(height: 3),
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
            const Icon(Icons.chevron_right_rounded, color: AppColors.brand),
          ],
        ),
      ),
    );
  }
}
