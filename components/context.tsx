"use client";
import { createContext, useContext } from "react";
import type { Snapshot, Change } from "@/lib/db";
import type { Dataset, Mode, Profile } from "@/lib/schema";
import { summary, type StudyWord } from "@/lib/engine";
export type AppState = Omit<Snapshot, "dataset"> & {
  account: import("./account").AccountActions;
  dataset: Dataset;
  studyWords: StudyWord[];
  today: string;
  stats: ReturnType<typeof summary>;
  busy: boolean;
  waiting: number;
  retrying: boolean;
  save: (change: Change) => Promise<boolean>;
  edit: (profile: Profile) => Promise<boolean>;
  start: (mode: Mode, queue: string[]) => void;
  bookmark: (id: string) => void;
  notice: (message: string) => void;
  leave: () => void;
  importData: (file: File) => void;
};
export const App = createContext<AppState | null>(null);
export function useApp() {
  return useContext(App)!;
}
