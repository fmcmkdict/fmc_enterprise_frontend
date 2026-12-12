import type { ReactNode } from "react";
import type { Access } from "./types";

/** Keeps action controls visible; the API authorizes each operation. */
export function Can({ access, children }: { access: Access; children: ReactNode }) {
  void access;
  return <>{children}</>;
}
