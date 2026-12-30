import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import 'core/state/transport_controller.dart';
import 'core/theme/app_theme.dart';
import 'shell/home_shell.dart';
import 'shell/splash_screen.dart';

void main() {
  runApp(const ProviderScope(child: TrackItApp()));
}

class TrackItApp extends ConsumerWidget {
  const TrackItApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(transportControllerProvider);
    final controller = ref.read(transportControllerProvider.notifier);

    return MaterialApp(
      title: 'TrackIT',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.dark(),
      home: state.showIntro
          ? SplashScreen(onEnter: controller.enterFromSplash)
          : const HomeShell(),
    );
  }
}
