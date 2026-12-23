/**
 * App version, set at build time by the publish workflow (APP_VERSION build
 * argument): MAJOR.MINOR from package.json, PATCH = number of commits on main.
 */
export function appVersion(env: Record<string, string | undefined> = process.env): string {
  return env.APP_VERSION?.trim() || "dev";
}

/** Version as shown to players: "v0.1.6", or "dev" for local builds. */
export function versionLabel(version: string): string {
  return /^\d/.test(version) ? `v${version}` : version;
}
