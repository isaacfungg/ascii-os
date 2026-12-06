import { Component, lazy, Suspense, type ComponentType, type ReactNode } from "react";
import type { WindowApplicationId } from "./registry";

const views = {
  about: lazy(() => import("~/portfolio/About")),
  projects: lazy(() => import("~/portfolio/Projects")),
  experience: lazy(() => import("~/portfolio/Experience")),
  resume: lazy(() => import("~/portfolio/Resume")),
  bear: lazy(() => import("~/components/apps/Bear")),
  typora: lazy(() => import("~/components/apps/Typora")),
  safari: lazy(() => import("~/components/apps/Safari")),
  vscode: lazy(() => import("~/components/apps/VSCode")),
  facetime: lazy(() => import("~/components/apps/FaceTime")),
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

export default function AppContent({ id }: { id: WindowApplicationId }) {
  const View = views[id];

  return (
    <AppErrorBoundary>
      <Suspense
        fallback={<div className="p-4 text-sm bg-c-100 text-c-700">Loading…</div>}
      >
        <View />
      </Suspense>
    </AppErrorBoundary>
  );
}
