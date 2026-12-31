"use client";

import { useDraft } from "@/lib/store";
import { StartScreen } from "./start-screen";
import { Workspace } from "./workspace";

export function App() {
  const { loaded, draft, canUndo, notSaved } = useDraft();
  return draft ? <Workspace draft={draft} canUndo={canUndo} notSaved={notSaved} /> : <StartScreen ready={loaded} />;
}
