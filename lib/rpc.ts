import { hc } from "hono/client";
import type { AppType } from "./api";

const baseUrl =
  process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const rpc = hc<AppType>(baseUrl);
export type RPC = typeof rpc;
