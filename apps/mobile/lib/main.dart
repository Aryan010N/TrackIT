import 'package:material_ui/material_ui.dart';

import 'core/state/transport_controller.dart';
import 'core/theme/app_theme.dart';
import 'shell/home_shell.dart';
import 'shell/splash_screen.dart';

void main() {
  runApp(const TrackItApp());
}

class TrackItApp extends StatefulWidget {
  const TrackItApp({super.key});

  @override
  State<TrackItApp> createState() => _TrackItAppState();
}

class _TrackItAppState extends State<TrackItApp> {
  late final TransportController _controller;

  @override
  void initState() {
    super.initState();
    _controller = TransportController();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: _controller,
      builder: (context, _) {
        return MaterialApp(
          title: 'TrackIT',
          debugShowCheckedModeBanner: false,
          theme: AppTheme.dark(),
          home: _controller.showIntro
              ? SplashScreen(onEnter: _controller.enterFromSplash)
              : HomeShell(controller: _controller),
        );
      },
    );
  }
}
