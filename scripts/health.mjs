const res = await fetch(process.env.VITE_SUPABASE_URL + "/auth/v1/settings", {
  headers: { apikey: process.env.VITE_SUPABASE_PUBLISHABLE_KEY },
});
if (!res.ok) throw Error("Auth settings: " + res.status);
const data = await res.json();
console.log("Google provider enabled:", !!data.external?.google);
import { createClient } from "@supabase/supabase-js";
const client = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
);
const { error } = await client.rpc("ghost", { action: "read", p: {} });
if (!error) throw Error("Unexpected anonymous access");
console.log("Anonymous RPC:", error.code);
const channel = client.channel("connection-test");
try {
  await new Promise((resolve, reject) =>
    channel.subscribe((s) => {
      console.log("Realtime:", s);
      if (s === "SUBSCRIBED") resolve();
      else reject(Error(s));
    }),
  );
} finally {
  await client.removeChannel(channel);
  client.realtime.disconnect();
}
