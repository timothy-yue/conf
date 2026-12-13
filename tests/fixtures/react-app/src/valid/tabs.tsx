// A compound component: one export, with its parts attached as statics.
import * as React from "react";
import type { ReactNode } from "react";

interface Props {
  readonly children: ReactNode;
  readonly label: string;
}

interface ListProps {
  readonly children: ReactNode;
}

interface PanelProps {
  readonly children: ReactNode;
  readonly isActive?: boolean;
}

function TabsRoot({ children, label }: Props): React.JSX.Element {
  return <section aria-label={label}>{children}</section>;
}

function List({ children }: ListProps): React.JSX.Element {
  return <div role="tablist">{children}</div>;
}

function Panel({ children, isActive = false }: PanelProps): React.JSX.Element | null {
  if (!isActive) {
    return null;
  }

  return <div role="tabpanel">{children}</div>;
}

export const Tabs = Object.assign(TabsRoot, { List, Panel });
