import { createContext, useContext } from "react";
import type { Go, Page } from "../types";

export interface ShellValue {
  page: Page;
  id?: string;
  go: Go;
  startReading: () => void;
}
export const ShellContext = createContext<ShellValue | null>(null);
export function useShell(): ShellValue {
  const v = useContext(ShellContext);
  if (!v) throw new Error("useShell precisa estar dentro do Shell");
  return v;
}
