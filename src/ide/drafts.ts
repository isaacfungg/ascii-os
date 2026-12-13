import type { VirtualFileSystem } from "../filesystem/virtual.js";
import { isDirty, saveDocument, type EditorDocument } from "./documents.js";

// One IDE per desktop. Keep only edits in this tab, never in durable storage.
export function createDraftSession() {
  let drafts: EditorDocument[] = [];
  return {
    remember(open: EditorDocument[]) {
      drafts = open.filter(isDirty);
    },
    recover: () => drafts,
    discard() {
      drafts = [];
    }
  };
}

export const draftSession = createDraftSession();

export function saveAllDrafts(fs: VirtualFileSystem, open: EditorDocument[]) {
  let error = "";
  const documents = open.map((document) => {
    if (!isDirty(document)) return document;
    const result = saveDocument(fs, document);
    if (isDirty(result.document) && !error)
      error = document.path + " — " + result.message;
    return result.document;
  });
  return { documents, error };
}
