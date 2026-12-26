import type { MessageKey } from "../i18n";

export function authErrorKey(message: string): MessageKey {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login")) return "auth.errLogin";
  if (lower.includes("already registered") || lower.includes("already been registered")) {
    return "auth.errExists";
  }
  if (lower.includes("rate limit") || lower.includes("too many requests") || lower.includes("over_email_send_rate_limit")) {
    return "auth.errRate";
  }
  if (
    lower.includes("error sending") ||
    lower.includes("confirmation email") ||
    lower.includes("sending confirmation") ||
    lower.includes("email not sent")
  ) {
    return "auth.errSend";
  }
  if (lower.includes("password")) return "auth.errPassword";
  if (lower.includes("not confirmed") || lower.includes("email not confirmed")) return "auth.errConfirm";
  if (
    lower.includes("invalid email") ||
    lower.includes("unable to validate email") ||
    lower.includes("email address is invalid") ||
    lower.includes("valid email")
  ) {
    return "auth.errEmail";
  }
  return "auth.errGeneric";
}
