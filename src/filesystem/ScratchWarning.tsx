import { useState, useSyncExternalStore } from "react";
import { workspace, withWorkspaceLock } from "./workspace";

export default function ScratchWarning() {
  const pending = useSyncExternalStore(workspace.subscribe, workspace.hasPendingChanges);
  const [warning, setWarning] = useState("");
  if (!pending) return null;

  const retry = (discard: boolean) => {
    if (
      discard &&
      !window.confirm("Discard all memory-only scratch changes and reload stored files?")
    )
      return;
    void withWorkspaceLock(() => {
      setWarning(
        discard ? workspace.discardPendingChanges() : workspace.retryPersistence()
      );
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span role="status">Scratch changes in memory only. {warning}</span>
      <button type="button" className="os-action" onClick={() => retry(false)}>
        Retry save
      </button>
      <button type="button" className="os-action" onClick={() => retry(true)}>
        Discard changes
      </button>
    </div>
  );
}
