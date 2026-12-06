import { AsciiLoading } from "~/shell/AsciiUI";
import {
  Component,
  lazy,
  memo,
  Suspense,
  type ComponentType,
  type ReactNode
} from "react";
import type { WindowApplicationId } from "./registry";

const views = {
  about: lazy(() => import("~/portfolio/About")),
  projects: lazy(() => import("~/portfolio/Projects")),
  experience: lazy(() => import("~/portfolio/Experience")),
  skills: lazy(() => import("~/portfolio/Skills")),
  resume: lazy(() => import("~/portfolio/Resume")),
  contact: lazy(() => import("~/portfolio/Contact")),
  bear: lazy(() => import("~/components/apps/Bear")),
  typora: lazy(() => import("~/components/apps/Typora")),
  safari: lazy(() => import("~/components/apps/Safari")),
  vscode: lazy(() => import("~/components/apps/VSCode")),
  terminal: lazy(() => import("~/components/apps/Terminal"))
} satisfies Record<WindowApplicationId, ComponentType>;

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

  return (
    <AppErrorBoundary>
      <Suspense fallback={<AsciiLoading>Loading application…</AsciiLoading>}>
        <View />
      </Suspense>
    </AppErrorBoundary>
  );
});
