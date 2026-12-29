import pg from "pg";
import { resolve } from "node:path";
export const pool = new pg.Pool({
  host: resolve(".testdb"),
  database: "postgres",
  port: 54813,
  user: process.env.USER,
  password: "",
});
export const user = (n) =>
  "10000000-0000-4000-8000-" + String(n).padStart(12, "0");
export async function rpc(id, action, p = {}) {
  const db = await pool.connect();
  try {
    await db.query("begin");
    await db.query("set local role authenticated");
    await db.query("select set_config('request.jwt.claim.sub',$1,true)", [id]);
    const { rows } = await db.query("select public.ghost($1,$2) as data", [
      action,
      p,
    ]);
    await db.query("commit");
    return rows[0].data;
  } catch (err) {
    await db.query("rollback");
    throw err;
  } finally {
    db.release();
  }
}
