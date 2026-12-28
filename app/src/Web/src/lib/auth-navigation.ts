export function safeCourseReturnTo(value: string | null | undefined): string | null {
  if (!value || value.includes("\\")) return null;
  try {
    const origin = "https://buildwise.invalid";
    const destination = new URL(value, origin);
    if (destination.origin !== origin) return null;
    if (destination.pathname === "/app/roadmap" || destination.pathname.startsWith("/app/modules/")) {
      return `${destination.pathname}${destination.search}`;
    }
  } catch {
    return null;
  }
  return null;
}

export function signInPath(returnTo: string | null): string {
  return returnTo ? `/sign-in?returnTo=${encodeURIComponent(returnTo)}` : "/sign-in";
}
