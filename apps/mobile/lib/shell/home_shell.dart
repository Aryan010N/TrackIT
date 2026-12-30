import 'package:material_ui/material_ui.dart';

import '../core/models/transport_models.dart';
import '../core/state/transport_controller.dart';
import '../core/theme/app_theme.dart';
import '../core/widgets/status_widgets.dart';
import '../driver/driver_screen.dart';
import '../parent/parent_screen.dart';
import '../school/school_screen.dart';

class HomeShell extends StatelessWidget {
  const HomeShell({super.key, required this.controller});

  final TransportController controller;

  @override
  Widget build(BuildContext context) {
    final body = switch (controller.role) {
      StakeholderRole.parents => ParentScreen(controller: controller),
      StakeholderRole.schools => SchoolScreen(controller: controller),
      StakeholderRole.drivers => DriverScreen(controller: controller),
    };

    final navIndex = controller.role.index;

    return Scaffold(
      appBar: AppBar(
        titleSpacing: 16,
        title: Row(
          children: [
            Container(
              width: 30,
              height: 30,
              decoration: BoxDecoration(
                color: AppColors.brand,
                borderRadius: BorderRadius.circular(8),
              ),
              child: const Icon(
                Icons.directions_bus_filled_rounded,
                color: AppColors.onBrand,
                size: 18,
              ),
            ),
            const SizedBox(width: 10),
            const Text(
              'TrackIT',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w800,
                letterSpacing: -0.3,
                color: AppColors.brand,
              ),
            ),
          ],
        ),
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(1),
          child: Container(height: 1, color: AppColors.line),
        ),
        actions: [
          IconButton(
            tooltip: controller.soundEnabled ? 'Mute alert sounds' : 'Enable alert sounds',
            onPressed: controller.toggleSound,
            icon: Icon(
              controller.soundEnabled ? Icons.volume_up_rounded : Icons.volume_off_rounded,
              size: 20,
              color: controller.soundEnabled ? AppColors.brand : AppColors.inkSubtle,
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
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
              ),
              onPressed: controller.toggleSimulation,
              icon: Icon(
                controller.simulationRunning ? Icons.pause_rounded : Icons.play_arrow_rounded,
                size: 16,
              ),
              label: Text(
                controller.simulationRunning ? 'Live' : 'Paused',
                style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
              ),
            ),
          ),
        ],
      ),
      body: Column(
        children: [
          const DemoModeBanner(),
          if (controller.isSirenActive)
            SirenAlertBar(onSilence: controller.silenceSiren),
          Expanded(
            child: Stack(
              children: [
                body,
                if (controller.toastMessage != null)
                  Positioned(
                    top: 12,
                    left: 12,
                    right: 12,
                    child: ToastBanner(
                      message: controller.toastMessage!,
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
