import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import type { User } from "../../drizzle/schema";
import { upsertPiUser } from "../db";
import { bearerFromRequest, verifyPiAccessToken } from "../pi";

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
};

export async function createContext(
  opts: CreateExpressContextOptions
): Promise<TrpcContext> {
  let user: User | null = null;

  // GroupCart uses Pi Authentication only. The browser keeps the Pi access
  // token in sessionStorage and forwards it as a Bearer token; the server
  // verifies it with Pi's GET /v2/me before treating the Pioneer as signed in.
  const accessToken = bearerFromRequest(opts.req);
  if (accessToken) {
    try {
      const piUser = await verifyPiAccessToken(accessToken);
      user = (await upsertPiUser(piUser)) ?? null;
    } catch {
      user = null;
    }
  }

  return {
    req: opts.req,
    res: opts.res,
    user,
  };
}
