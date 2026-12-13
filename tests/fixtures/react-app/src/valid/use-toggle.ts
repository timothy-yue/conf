import * as React from "react";

export function useToggle(isInitiallyOn = false): readonly [boolean, () => void] {
  const [isOn, setIsOn] = React.useState(isInitiallyOn);
  const toggle = React.useCallback(() => {
    setIsOn((isCurrentlyOn) => !isCurrentlyOn);
  }, []);

  return [isOn, toggle] as const;
}
