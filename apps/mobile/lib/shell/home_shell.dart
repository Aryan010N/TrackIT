import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../core/models/transport_models.dart';
import '../core/state/transport_controller.dart';
import '../core/theme/app_theme.dart';
import '../core/widgets/status_widgets.dart';
import '../driver/driver_screen.dart';
import '../parent/parent_screen.dart';
import '../school/school_screen.dart';

class HomeShell extends ConsumerWidget {
  const HomeShell({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(transportControllerProvider);
    final controller = ref.read(transportControllerProvider.notifier);

    final body = switch (state.role) {
      StakeholderRole.parents => const ParentScreen(),
      StakeholderRole.schools => const SchoolScreen(),
      StakeholderRole.drivers => const DriverScreen(),
    };

    final navIndex = state.role.index;

    return Scaffold(
      appBar: AppBar(
        titleSpacing: 16,
        title: Row(
          children: [
            Container(
              width: 28,
              height: 28,
              decoration: BoxDecoration(
                color: AppColors.brand,
                borderRadius: BorderRadius.circular(3),
              ),
              child: const Icon(
                Icons.directions_bus_filled_rounded,
                color: AppColors.onBrand,
                size: 17,
              ),
            ),
            const SizedBox(width: 10),
            Text(
              'TRACKIT',
              style: AppTypography.display(24, color: AppColors.brand),
            ),
          ],
        ),
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(1),
          child: Container(height: 1, color: AppColors.line),
        ),
        actions: [
          IconButton(
            tooltip: state.soundEnabled ? 'Mute alert sounds' : 'Enable alert sounds',
            onPressed: controller.toggleSound,
            icon: Icon(
              state.soundEnabled ? Icons.volume_up_rounded : Icons.volume_off_rounded,
              size: 20,
              color: state.soundEnabled ? AppColors.brand : AppColors.inkSubtle,
            ),
          ),
          IconButton(
            tooltip: 'Replay intro',
            onPressed: controller.replayIntro,
            icon: const Icon(Icons.slideshow_rounded, size: 20, color: AppColors.inkMuted),
          ),
          IconButton(
            tooltip: 'Reset demo data',
            onPressed: controller.resetDemoData,
            icon: const Icon(Icons.restart_alt_rounded, size: 20, color: AppColors.inkMuted),
          ),
          Padding(
            padding: const EdgeInsets.only(right: 12),
            child: FilledButton.icon(
              style: FilledButton.styleFrom(
                backgroundColor: AppColors.brand,
                foregroundColor: AppColors.onBrand,
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                minimumSize: Size.zero,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(3)),
              ),
              onPressed: controller.toggleSimulation,
              icon: Icon(
                state.simulationRunning ? Icons.pause_rounded : Icons.play_arrow_rounded,
                size: 16,
              ),
              label: Text(
                state.simulationRunning ? 'LIVE' : 'PAUSED',
                style: AppTypography.mono(10.5, color: AppColors.onBrand, letterSpacing: 1.0),
              ),
            ),
          ),
        ],
      ),
      body: Column(
        children: [
          if (state.isDemoMode) const DemoModeBanner(),
          if (state.isSirenActive)
            SirenAlertBar(onSilence: controller.silenceSiren),
          Expanded(
            child: Stack(
              children: [
                body,
                if (state.toastMessage != null)
                  Positioned(
                    top: 12,
                    left: 12,
                    right: 12,
                    child: ToastBanner(
                      message: state.toastMessage!,
                      onDismiss: controller.clearToast,
                    ),
                  ),
              ],
            ),
          ),
        ],
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: navIndex,
        backgroundColor: AppColors.ink2,
        indicatorColor: AppColors.brandSoft,
        onDestinationSelected: (index) {
          controller.setRole(StakeholderRole.values[index]);
        },
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.family_restroom_outlined),
            selectedIcon: Icon(Icons.family_restroom_rounded, color: AppColors.brand),
            label: 'Parents',
          ),
          NavigationDestination(
            icon: Icon(Icons.admin_panel_settings_outlined),
            selectedIcon: Icon(Icons.admin_panel_settings_rounded, color: AppColors.brand),
            label: 'Schools',
          ),
          NavigationDestination(
            icon: Icon(Icons.local_shipping_outlined),
            selectedIcon: Icon(Icons.local_shipping_rounded, color: AppColors.brand),
            label: 'Driver',
          ),
        ],
      ),
    );
  }
}
