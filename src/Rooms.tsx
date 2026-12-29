import { useEffect, useRef, useState } from "react";
import { type Snapshot, type Room } from "./data";
import { Ghost, CategoryIcon } from "./Art";
import { People } from "./People";
import type { useSync } from "./sync";

export function Rooms({
  d,
  sync,
  initial,
  open,
}: {
  d: Snapshot;
  sync: ReturnType<typeof useSync>;
  initial?: string;
  open: (name: string, id: string) => void;
}) {
  const [id, enter] = useState(""),
    [kind, mode] = useState("match"),
    [guests, set] = useState(d.members.map((m) => m.person)),
    [lists, pick] = useState(
      initial ? [initial] : d.lists.filter((l) => !l.archived).map((l) => l.id),
    ),
    [fresh, toggle] = useState(false);
  const mine = d.me.id;
  const rooms = d.rooms.filter(
    (r) => r.kind === "match" || Date.parse(r.updated) > Date.now() - 1800000,
  );
  const active = rooms.filter((r) => !r.hidden),
    hidden = rooms.filter((r) => r.hidden);
  const room = active.find((r) => r.id === id);
  const size = d.items.filter(
    (i) =>
      lists.includes(i.list) &&
      (!fresh || !d.memories.some((m) => m.source === i.id)),
  ).length;
  if (room)
    return (
      <Play key={room.id} {...{ d, sync, room, open }} back={() => enter("")} />
    );
  return (
    <>
      {active.length > 0 && (
        <details open>
          <summary>Phiên của bạn</summary>
          <div className="stack options">
            {active.map((r) => (
              <button className="chip" key={r.id} onClick={() => enter(r.id)}>
                <span>
                  {r.kind === "match" ? "Match" : "Bốc thăm"} ·{" "}
                  {d.lists
                    .filter((l) =>
                      d.items.some(
                        (i) => i.list === l.id && r.pool.includes(i.id),
                      ),
                    )
                    .map((l) => l.title)
                    .join(", ") || "Hết hoạt động"}
                  <small className="block">
                    {d.members
                      .filter((m) => r.guests.includes(m.person))
                      .map((m) => m.name)
                      .join(", ")}{" "}
                    · {day(r.updated, d.me.zone)} {clock(r.updated, d.me.zone)}
                  </small>
                </span>
              </button>
            ))}
          </div>
        </details>
      )}
      {hidden.length > 0 && (
        <details>
          <summary>Đã lưu trữ ({hidden.length})</summary>
          {hidden.map((r) => (
            <button
              key={r.id}
              className="chip"
              disabled={sync.busy}
              onClick={() =>
                sync.run("archiveRoom", { id: r.id, hidden: false })
              }
            >
              Khôi phục {r.kind === "match" ? "Match" : "Bốc thăm"} ·{" "}
              {day(r.updated, d.me.zone)} {clock(r.updated, d.me.zone)}
            </button>
          ))}
        </details>
      )}
      {!!d.recent?.length && (
        <details>
          <summary>Kết quả 7 ngày gần đây</summary>
          <div className="options stack">
            {[...d.recent]
              .sort((a, b) => Date.parse(b.updated) - Date.parse(a.updated))
              .map((x) => (
                <button
                  className="chip"
                  key={x.id}
                  onClick={() => open("Tạo công trình", x.id)}
                >
                  {x.title} · Lên lịch
                </button>
              ))}
          </div>
        </details>
      )}
      <h3>Tạo phiên riêng</h3>
      <div className="row">
        {["match", "draw"].map((k) => (
          <button
            key={k}
            className={"chip " + (kind === k ? "active" : "")}
            onClick={() => mode(k)}
          >
            {k === "match" ? "Match" : "Bốc thăm"}
          </button>
        ))}
      </div>
      <People members={d.members} ids={guests} set={set} />
      <small>
        {kind === "match"
          ? "Cần " + (Math.floor(guests.length / 2) + 1) + " lượt thích. "
          : "Phiên kết thúc sau 30 phút không hoạt động. "}
        Chỉ người tham gia thấy kết quả.
      </small>
      <div className="row wrap">
        {d.lists
          .filter((l) => !l.archived)
          .map((l) => (
            <button
              key={l.id}
              aria-pressed={lists.includes(l.id)}
              className={"chip " + (lists.includes(l.id) ? "active" : "")}
              onClick={() =>
                pick(
                  lists.includes(l.id)
                    ? lists.filter((x) => x !== l.id)
                    : lists.concat(l.id),
                )
              }
            >
              <CategoryIcon kind={l.kind} icon={l.icon} /> {l.title}
            </button>
          ))}
      </div>
      <label>
        <input
          type="checkbox"
          checked={fresh}
          onChange={(e) => toggle(e.target.checked)}
        />{" "}
        Chỉ chọn hoạt động chưa thực hiện
      </label>
      {!guests.includes(mine) ? (
        <small>Chọn cả bạn để bắt đầu.</small>
      ) : (
        kind === "match" &&
        guests.length < 2 && <small>Cần ít nhất hai người để Match.</small>
      )}
      <button
        className="primary"
        disabled={
          sync.busy ||
          !size ||
          !guests.includes(mine) ||
          (kind === "match" && guests.length < 2)
        }
        onClick={async () => {
          const r = await sync.run("room", { kind, guests, lists, fresh });
          if (r) enter(r.room);
        }}
      >
        Bắt đầu · {size} hoạt động
      </button>
    </>
  );
}
import { effects, clock, day } from "./data";
function Play({
  d,
  sync,
  room: r,
  back,
  open,
}: {
  d: Snapshot;
  sync: ReturnType<typeof useSync>;
  room: Room;
  back: () => void;
  open: (name: string, id: string) => void;
}) {
  const [offset, skip] = useState(0),
    [pause, stop] = useState(false);
  const rest = r.pool.filter((x) => !r.votes[x]),
    later = r.pool.filter((x) => r.votes[x] === "later");
  const item = rest[0] || (!pause ? later[offset % later.length] : undefined),
    source = d.items.find((x) => x.id === item);
  const draw = r.kind === "draw",
    left = r.pool.filter((x) => !r.results.includes(x)).length;
  const from = useRef<{ x: number; y: number } | null>(null);
  const vote = (vote: string) => {
    if (!item || !source || sync.busy) return;
    if (vote === "later" && r.votes[item] === "later") {
      if (later.length === 1) stop(true);
      else skip(offset + 1);
      return;
    }
    void sync.run("vote", { id: r.id, item, vote });
  };
  useEffect(() => {
    if (draw) return;
    const key = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const v = (
        { ArrowLeft: "no", ArrowRight: "yes", ArrowUp: "later" } as Record<
          string,
          string
        >
      )[e.key];
      if (v) {
        e.preventDefault();
        vote(v);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <>
      <div className="head wrap">
        <button className="more" onClick={back}>
          ← Tất cả phiên
        </button>
        <button
          className="chip"
          disabled={sync.busy}
          onClick={async () => {
            if (await sync.run("archiveRoom", { id: r.id, hidden: true }))
              back();
          }}
        >
          Lưu trữ cho tôi
        </button>
      </div>
      {!draw && (
        <small>
          Cần {Math.floor(r.guests.length / 2) + 1}/{r.guests.length} người
          thích để khớp.
        </small>
      )}
      <div className="row wrap">
        {d.members
          .filter((m) => r.guests.includes(m.person))
          .map((m) => (
            <span key={m.person}>
              {m.name}{" "}
              {!draw &&
                Math.min(r.progress[m.person], r.pool.length) +
                  "/" +
                  r.pool.length}
            </span>
          ))}
      </div>
      {draw ? (
        <>
          <div
            className="drawstage"
            key={r.results.filter((x) => r.pool.includes(x)).length}
          >
            <span className={"fx fx" + r.effect}>
              <Ghost size={62} item={effects[r.effect] || "dice"} />
            </span>
            <Ghost size={54} />
          </div>
          <button
            className="primary"
            disabled={!left || sync.busy}
            onClick={() =>
              sync.run("draw", { id: r.id, turn: r.results.length })
            }
          >
            {left ? "Bốc thăm · Còn " + left : "Đã bốc hết"}
          </button>
          {!left && (
            <button className="chip" onClick={back}>
              Tạo phiên mới
            </button>
          )}
        </>
      ) : source ? (
        <>
          <div
            className="swipe"
            key={item}
            onPointerDown={(e) => {
              from.current = { x: e.clientX, y: e.clientY };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerUp={(e) => {
              if (!from.current) return;
              const dx = e.clientX - from.current.x,
                dy = e.clientY - from.current.y;
              from.current = null;
              if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy))
                vote(dx > 0 ? "yes" : "no");
              else if (dy < -55) vote("later");
            }}
            onPointerCancel={() => (from.current = null)}
          >
            <Ghost size={85} />
            <h2>{source.title}</h2>
            {Object.values(source.details)
              .filter(Boolean)
              .slice(0, 2)
              .join(" · ")}
            <small>
              {rest.length
                ? "Vuốt trái, lên hoặc phải"
                : "Xem lại thẻ đã để sau"}
            </small>
          </div>
          <div className="row wrap">
            {["← Bỏ qua", "↑ Để sau", "Thích →"].map((t, i) => (
              <button
                key={t}
                disabled={sync.busy}
                className="chip grow"
                onClick={() => vote(["no", "later", "yes"][i])}
              >
                {t}
              </button>
            ))}
          </div>
          {!rest.length && later.length > 0 && (
            <button className="more" onClick={() => stop(true)}>
              Kết thúc lượt này
            </button>
          )}
        </>
      ) : later.length ? (
        <button className="primary" onClick={() => stop(false)}>
          Xem lại {later.length} thẻ để sau
        </button>
      ) : (
        <p>Đã chọn hết thẻ. Kết quả sẽ cập nhật khi cả đội bình chọn.</p>
      )}
      <strong>
        {draw ? "Đã bốc" : "Đã khớp"} ·{" "}
        {r.results.filter((x) => r.pool.includes(x)).length}
      </strong>
      {r.results
        .filter((x) => r.pool.includes(x))
        .slice()
        .reverse()
        .map((x) => {
          const a = d.items.find((i) => i.id === x);
          return a ? (
            <div key={x} className="head">
              <b>{a.title}</b>
              <button
                disabled={d.lists.some((l) => l.id === a.list && l.archived)}
                className="chip"
                onClick={() => open("Tạo công trình", x)}
              >
                Lên lịch
              </button>
            </div>
          ) : (
            <small key={x}>Mục đã bị xóa</small>
          );
        })}
    </>
  );
}
