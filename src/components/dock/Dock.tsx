import { useMotionValue } from "framer-motion";
import { dockApplications } from "~/apps/registry";

export default function Dock({ hide }: { hide: boolean }) {
  const { dockSize, dockMag, windows } = useStore((state) => ({
    dockSize: state.dockSize,
    dockMag: state.dockMag,
    windows: state.windows
  }));
  const openIds = new Set(Object.values(windows).map((record) => record.appId));

  const mouseX = useMotionValue<number | null>(null);

  return (
    <div
      className={`dock fixed inset-x-0 mx-auto bottom-1 ${hide ? "z-0" : "z-50"}`}
      w="full sm:max"
      overflow="x-scroll sm:x-visible"
    >
      <ul
        className="flex space-x-2 px-2 backdrop-blur-2xl bg-c-white/20 border border-c-400/40 rounded-none sm:rounded-xl"
        onMouseMove={(e) => mouseX.set(e.nativeEvent.x)}
        onMouseLeave={() => mouseX.set(null)}
        style={{
          height: `${(dockSize + 15) / 16}rem`
        }}
      >
        {dockApplications.map((app) => (
          <DockItem
            key={`dock-${app.id}`}
            app={app}
            mouseX={mouseX}
            isOpen={openIds.has(app.id)}
            dockSize={dockSize}
            dockMag={dockMag}
          />
        ))}
      </ul>
    </div>
  );
}
