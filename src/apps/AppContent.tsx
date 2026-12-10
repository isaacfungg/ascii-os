import { AsciiLoading } from "~/shell/AsciiUI";
import {
  Component,
  lazy,
  memo,
  Suspense,
  type ComponentType,
  type ReactNode
} from "react";
import { applicationFeatures } from "./feature-flags";
import type { WindowApplicationId } from "./registry";

const views = {
  about: lazy(() => import("~/portfolio/About")),
  projects: lazy(() => import("~/portfolio/Projects")),
  experience: lazy(() => import("~/portfolio/Experience")),
  skills: lazy(() => import("~/portfolio/Skills")),
  resume: applicationFeatures.resume ? lazy(() => import("~/portfolio/Resume")) : null,
  contact: lazy(() => import("~/portfolio/Contact")),
  safari: lazy(() => import("~/components/apps/Safari")),
  vscode: lazy(() => import("~/components/apps/VSCode")),
  terminal: lazy(() => import("~/components/apps/Terminal")),
  music: lazy(() => import("~/components/apps/Music")),
  arcade: lazy(() => import("~/arcade/Arcade"))
} satisfies Record<WindowApplicationId, ComponentType | null>;

class AppErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="p-4 text-sm bg-c-100 text-c-700">Unable to load application.</div>
      );
    }

    return this.props.children;
  }
}

export default memo(function AppContent({ id }: { id: WindowApplicationId }) {
  const View = views[id];
  if (!View) return null;

  return (
    <AppErrorBoundary>
      <Suspense fallback={<AsciiLoading>Loading application…</AsciiLoading>}>
        <View />
      </Suspense>
    </AppErrorBoundary>
  );
});
