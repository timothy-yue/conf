import * as React from "react";
import { useState } from "react";

export function Toolbar(props: { readonly items: readonly string[] }): React.JSX.Element {
  const [count] = useState(0);

  return (
    <div className={"toolbar"}>
      {props.items.map((item, index) => (
        <input key={index} disabled={true} value={item} readOnly></input>
      ))}
      {count}
    </div>
  );
}

export function Footer(): React.JSX.Element {
  return <footer />;
}

export const SIZES = ["sm", "lg"];
