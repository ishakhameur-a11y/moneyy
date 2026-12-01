import type { MessageKey } from "@/lib/i18n/config";
import type { Account } from "./types";

/** The name shown for an account: the one the user typed, or the translated default of its type. */
export function accountName(
  account: Pick<Account, "type" | "name">,
  t: (key: MessageKey) => string,
): string {
  return account.name ?? t(`accounts.${account.type}`);
}
