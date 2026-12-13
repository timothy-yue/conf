import * as React from "react";
import type { ReactNode } from "react";

interface Props {
  readonly children: ReactNode;
  readonly disabled?: boolean;
  readonly onPress?: (pressCount: number) => void;
}

export function Button({ children, disabled = false, onPress }: Props): React.JSX.Element {
  const [pressCount, setPressCount] = React.useState(0);
  const isFirstPress = pressCount === 0;

  function handleClick(): void {
    const next = pressCount + 1;

    setPressCount(next);
    onPress?.(next);
  }

  return (
    <button
      type="button"
      className="rounded-md px-3 py-2 text-sm font-medium disabled:opacity-50"
      disabled={disabled}
      data-first={isFirstPress}
      onClick={handleClick}
    >
      {children} ({pressCount})
    </button>
  );
}
