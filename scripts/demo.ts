// Development only. Never bundle the simulated login or database driver in the PWA.
import type { Plugin } from "vite";
import type { ServerResponse } from "node:http";
// @ts-expect-error Local Node test adapter
import { rpc, user } from "./local.mjs";
export const demo: Plugin = {
  name: "loopback-demo",
  configureServer(server) {
    const clients = new Set<ServerResponse>();
    server.middlewares.use("/__demo", async (req, res, next) => {
      if (
        !["127.0.0.1:5173", "localhost:5173"].includes(
          req.headers.host || "",
        ) ||
        req.socket.remoteAddress !== "127.0.0.1"
      ) {
        res.writeHead(403).end();
        return;
      }
      if (req.url === "/events") {
        res.writeHead(200, {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-store",
        });
        res.write("data: ready\n\n");
        clients.add(res);
        res.on("close", () => clients.delete(res));
        return;
      }
      if (
        req.method !== "POST" ||
        req.headers.origin !== "http://" + req.headers.host ||
        req.headers["content-type"] !== "application/json"
      ) {
        res.writeHead(403).end();
        return;
      }
      try {
        let raw = "";
        for await (const chunk of req) {
          raw += chunk;
          if (raw.length > 40000) throw Error("Quá dài");
        }
        const { actor, action, p } = JSON.parse(raw);
        if (![1, 2, 3].includes(actor)) throw Error("Chọn tài khoản mẫu");
        const data = await rpc(user(actor), action, p);
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify(data));
        if (action !== "read")
          clients.forEach((c) => c.write("data: update\n\n"));
      } catch (err) {
        res
          .writeHead(400)
          .end(JSON.stringify({ message: (err as Error).message }));
      }
    });
  },
};
