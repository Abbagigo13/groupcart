// Platform values are read at use time. See the Webdev service/authentication skills.
export const ENV = {
  get appId() { return process.env.MANUS_PROJECT_ID ?? ""; },
  get cookieSecret() { return process.env.MANUS_JWT_SECRET ?? ""; },
  get databaseUrl() { return process.env.DATABASE_URL ?? ""; },
  get oAuthServerUrl() { return process.env.MANUS_OAUTH_API_URL ?? ""; },
  // Preserve the legacy hint when supplied; otherwise roles remain application data.
  get ownerOpenId() { return process.env.OWNER_OPEN_ID ?? ""; },
  get isProduction() { return process.env.NODE_ENV === "production"; },
  get forgeApiUrl() { return process.env.MANUS_API_URL ?? ""; },
  get forgeApiKey() { return process.env.MANUS_API_KEY ?? ""; },
  // Prefer the Pi Developers name; keep PI_API_KEY as a legacy alias.
  get piApiKey() { return process.env.PI_NETWORK_API_KEY ?? process.env.PI_API_KEY ?? ""; },
  get piApiBase() { return process.env.PI_API_BASE ?? "https://api.minepi.com/v2"; },
  // GroupCart targets Pi Mainnet by default. Set PI_SANDBOX=true only when
  // intentionally testing against Testnet/Sandbox.
  get piSandbox() { return process.env.PI_SANDBOX === "true"; },
};
