import type { ReactNode } from "react";

/** O template é refeito a cada página do app (o layout, com os menus, fica): é ele que clareia na troca. */
export default function AppTemplate({ children }: { children: ReactNode }) {
  return <div className="page-arrive">{children}</div>;
}
