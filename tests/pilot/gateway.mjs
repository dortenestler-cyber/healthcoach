import { createHash } from "node:crypto";
// Inject a dedicated pg client and an atomic trusted-ingress rate limiter.
import { readBounded } from "./bounded.mjs";
export function gateway(db, allow, { readMs = 3000 } = {}) {
  return async (request) => {
    const reply = (status, data = { status: "denied" }) =>
      Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
    try {
      if (
        request.method !== "POST" ||
        request.headers.has("origin") ||
        request.headers.get("content-type") !== "application/json" ||
        !(await allow())
      )
        return reply(403);
      const match = /^Bearer hc1_([a-f0-9]{64})$/.exec(
        request.headers.get("authorization") ?? "",
      );
      if (!match) return reply(401);
      const length = Number(request.headers.get("content-length"));
      if (!Number.isInteger(length) || length < 2 || length > 1024)
        return reply(400);
      const body = await readBounded(request, length, readMs);
      if (body === null || Buffer.byteLength(body) !== length) return reply(400);
      const verifier = createHash("sha256").update(match[1]).digest("hex");
      const { rows } = await db.query(
        "select public.pilot_command($1,$2::jsonb) as receipt",
        [verifier, JSON.stringify(JSON.parse(body))],
      );
      const result = rows[0].receipt;
      return result.status === "received" ? reply(200, result) : reply(403);
    } catch {
      return reply(400);
    }
  };
}
