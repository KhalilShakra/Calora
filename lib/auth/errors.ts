import { t } from "@/lib/i18n";
import { authErrorKey } from "./errorKey";

export function friendlyAuthError(message: string): string {
  return t(authErrorKey(message));
}
