// A Next.js App Router page: the framework loads its default export.
import * as React from "react";

import { Tabs } from "@/valid/tabs";

export default function Page(): React.JSX.Element {
  return (
    <Tabs label="Settings">
      <Tabs.List>
        <span>General</span>
      </Tabs.List>
      <Tabs.Panel isActive>Content</Tabs.Panel>
    </Tabs>
  );
}
