// Type-checks, but breaks the naming rules, one declaration each.
export interface IUser {
  readonly name: string;
}

export type TUserList = readonly IUser[];

export const user_name = "ada";

export function isReady(ready: boolean): boolean {
  const open = ready;

  return open;
}
