import { useEffect, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { localZone, type Snapshot } from "./data";
const env = import.meta.env;
export const demo = env.DEV && env.MODE === "localdemo";
export const db =
  !demo && env.VITE_SUPABASE_URL && env.VITE_SUPABASE_PUBLISHABLE_KEY
    ? createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY, {
        auth: { flowType: "pkce" },
      })
    : null;
export const actor = Number(sessionStorage.actor || 1);
const invite = new URL(location.href).searchParams.get("join");
if (invite) {
  sessionStorage.invite = invite;
  history.replaceState(null, "", "/");
}
const key = "ma.project." + actor;
type Params = Record<string, unknown>;
async function request(action: string, p: Params) {
  if (demo) {
    const r = await fetch("/__demo/rpc", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actor, action, p }),
    });
    const data = await r.json();
    if (!r.ok) throw Error(data.message);
    return data;
  }
  if (!db) throw Error("Chưa cấu hình Supabase");
  const { data, error } = await db.rpc("ghost", { action, p });
  if (error) throw Error(error.message);
  return data;
}
export function useEditing(
  project: string | undefined,
  id: string | undefined,
) {
  useEffect(() => {
    if (!project || !id) return;
    const person = crypto.randomUUID();
    let queue = Promise.resolve();
    const send = (active: boolean) => {
      queue = queue
        .then(async () => {
          await request("editing", { project, id, person, active });
        })
        .catch(() => {});
    };
    send(true);
    const t = window.setInterval(() => {
      if (document.visibilityState === "visible") send(true);
    }, 60000);
    const visible = () => send(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", visible);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", visible);
      send(false);
    };
  }, [project, id]);
}
export function useSync() {
  const [email, setEmail] = useState("");
  const [data, set] = useState<Snapshot>(),
    [online, status] = useState(false),
    [message, notify] = useState(""),
    [busy, lock] = useState(false),
    [ready, done] = useState(false);
  const selected = useRef(sessionStorage[key] || ""),
    serial = useRef(0),
    pending = useRef(false);
  const tell = (e: unknown) =>
    notify(
      (e instanceof Error ? e.message : String(e)).replaceAll(
        "Chỉ huy trưởng",
        "Chủ thầu",
      ),
    );
  function choose(id: string) {
    sessionStorage[key] = selected.current = id;
  }
  async function refresh() {
    const token = ++serial.current;
    const r = (await request("read", {
      picker: selected.current === "picker",
      project: selected.current === "picker" ? "" : selected.current,
    })) as Snapshot;
    if (token === serial.current) {
      if (r.lost) notify(r.lost);
      choose(r.project?.id || "picker");
      set(r);
    }
    return r;
  }
  async function run(action: string, p: Params = {}) {
    if (!navigator.onLine) {
      notify(
        "Đang ngoại tuyến. Thay đổi chưa được lưu, hãy thử lại khi có mạng.",
      );
      return;
    }
    if (pending.current) return;
    pending.current = true;
    lock(true);
    try {
      const project = data?.project?.id;
      const r = await request(action, { project, ...p });
      if (action === "create" || action === "join") choose(r.project);
      await refresh();
      return r;
    } catch (e) {
      tell(e);
      await refresh().catch(() => status(false));
    } finally {
      pending.current = false;
      lock(false);
    }
  }
  useEffect(() => {
    let active = true,
      stop = () => {},
      connected = false;
    let poll = 0;
    function sync() {
      if (!active) return;
      refresh()
        .then(() => status(connected && navigator.onLine))
        .catch(() => {
          connected = false;
          status(false);
        });
    }
    const focus = () => {
      if (document.visibilityState === "visible") sync();
    };
    const off = () => status(false);
    async function start() {
      const { data: auth } = db ? await db.auth.getSession() : { data: null };
      const u = auth?.session?.user;
      if (!demo && !u) return;
      setEmail(u?.email || "");
      let r = await refresh();
      if (!r.me && u) {
        await request("profile", {
          title:
            u.user_metadata.full_name || u.email?.split("@")[0] || "Công nhân",
          zone: localZone,
        });
        r = await refresh();
      }
      if (sessionStorage.invite) {
        const id = sessionStorage.invite;
        try {
          const joined = await request("join", { id });
          choose(joined.project);
          delete sessionStorage.invite;
          await refresh();
        } catch (e) {
          tell(e);
          if (navigator.onLine) delete sessionStorage.invite;
        }
      }
      if (demo) {
        const stream = new EventSource("/__demo/events");
        stream.onmessage = () => {
          connected = true;
          sync();
        };
        stream.onerror = () => {
          connected = false;
          status(false);
        };
        stop = () => stream.close();
      } else if (db && u) {
        const client = db;
        const channel = client.channel("ma-" + u.id).on(
          "postgres_changes",
          {
            schema: "public",
            event: "*",
            table: "ma_updates",
            filter: "person=eq." + u.id,
          },
          sync,
        );
        channel.subscribe((s) => {
          connected = s === "SUBSCRIBED";
          status(connected);
          if (connected) sync();
        });
        const {
          data: { subscription },
        } = client.auth.onAuthStateChange((event, session) => {
          if (session && session.user.id !== u.id) {
            location.reload();
            return;
          }
          setEmail(session?.user.email || "");
          if (event === "SIGNED_OUT") {
            set(undefined);
            status(false);
          }
        });
        stop = () => {
          subscription.unsubscribe();
          void client.removeChannel(channel);
        };
      }
      poll = window.setInterval(() => {
        if (
          !connected &&
          navigator.onLine &&
          document.visibilityState === "visible"
        ) {
          connected = demo ? false : !!db?.realtime.isConnected();
          sync();
        }
      }, 15000);
      window.addEventListener("online", sync);
      window.addEventListener("offline", off);
      document.addEventListener("visibilitychange", focus);
    }
    start()
      .catch(tell)
      .finally(() => done(true));
    return () => {
      active = false;
      stop();
      clearInterval(poll);
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", off);
      document.removeEventListener("visibilitychange", focus);
    };
  }, []);
  useEffect(() => {
    if (message) {
      const id = setTimeout(() => notify(""), 4300);
      return () => clearTimeout(id);
    }
  }, [message]);
  return {
    data,
    online,
    email,
    run,
    busy,
    ready,
    message,
    notify,
    tell,
    switchTo: async (id: string) => {
      choose(id);
      await refresh().catch(tell);
    },
  };
}
