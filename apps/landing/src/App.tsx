import { useEffect } from "react";
import { store } from "./store";
import { Scene } from "./ui/Scene";
import { ChapterRail, Modal, Nav } from "./ui/Chrome";
import { Ch1 } from "./ui/chapters/Ch1";
import { Ch2 } from "./ui/chapters/Ch2";
import { Ch3 } from "./ui/chapters/Ch3";
import { Ch4 } from "./ui/chapters/Ch4";
import { Ch5 } from "./ui/chapters/Ch5";
import { Ch6 } from "./ui/chapters/Ch6";
import { Ch7 } from "./ui/chapters/Ch7";
import { Ch8 } from "./ui/chapters/Ch8";

export default function App() {
  useEffect(() => {
    store.start();
    return () => store.stop();
  }, []);
  return (
    <main className="relative">
      <Scene />
      <div className="fixed inset-0 z-10">
        <Ch1 />
        <Ch2 />
        <Ch3 />
        <Ch4 />
        <Ch5 />
        <Ch6 />
        <Ch7 />
        <Ch8 />
      </div>
      <Nav />
      <ChapterRail />
      <Modal />
      {/* the scroll track: ~1100vh drives the whole film */}
      <div aria-hidden style={{ height: "1100vh" }} />
    </main>
  );
}
