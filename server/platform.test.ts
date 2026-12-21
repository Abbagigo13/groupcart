import { afterEach, describe, expect, it, vi } from "vitest";
import { bearerFromRequest, PiApiError, piConfigForClient, verifyPiAccessToken } from "./pi";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("Pi integration configuration", () => {
  it("targets Pi Mainnet by default when PI_SANDBOX is unset or false", () => {
    vi.stubEnv("PI_SANDBOX", "");
    expect(piConfigForClient()).toEqual({ sandbox: false });
    vi.stubEnv("PI_SANDBOX", "false");
    expect(piConfigForClient()).toEqual({ sandbox: false });
  });

  it("enables sandbox only when PI_SANDBOX is explicitly true", () => {
    vi.stubEnv("PI_SANDBOX", "true");
    expect(piConfigForClient()).toEqual({ sandbox: true });
  });

  it("extracts only Bearer access tokens", () => {
    expect(bearerFromRequest({ header: () => "Bearer pi-token" } as never)).toBe("pi-token");
    expect(bearerFromRequest({ header: () => "Key pi-api-key" } as never)).toBe("");
    expect(bearerFromRequest({ header: () => undefined } as never)).toBe("");
  });

  it("rejects missing access tokens before calling Pi", async () => {
    const request = vi.fn();
    vi.stubGlobal("fetch", request);
    await expect(verifyPiAccessToken("")).rejects.toBeInstanceOf(PiApiError);
    expect(request).not.toHaveBeenCalled();
  });
});
