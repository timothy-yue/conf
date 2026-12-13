import * as React from "react";

interface Props {
  readonly id: string;
}

export function Profile({ id }: Props): React.JSX.Element {
  const [name, setName] = React.useState("");
  const renderedAt = Date.now();

  React.useEffect(() => {
    setName(id);
  }, []);

  return (
    <p>
      {name} {renderedAt}
    </p>
  );
}
