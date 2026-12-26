export const AUTH_PATHS = ["/login", "/signup", "/auth"] as const;
export const PUBLIC_PATHS = ["/welcome", "/privacy", "/terms"] as const;

export function isAuthPath(path: string): boolean {
  return AUTH_PATHS.some((p) => path === p || path.startsWith(`${p}/`));
}

export function isPublicPath(path: string): boolean {
  return PUBLIC_PATHS.some((p) => path === p || path.startsWith(`${p}/`));
}
