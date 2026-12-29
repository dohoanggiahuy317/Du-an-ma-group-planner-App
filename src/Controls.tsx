import { People } from "./People";
import { useRef, useState, useEffect } from "react";
import {
  badges,
  clock,
  day,
  type Plan,
  prizes,
  types,
  type Snapshot,
  type List,
  type Member,
} from "./data";
import type { Save } from "./Plans";
import { CalendarDays } from "lucide-react";
import { Ghost, CategoryIcon } from "./Art";
export function Hold({
  fire,
  disabled,
}: {
  fire: () => void;
  disabled: boolean;
}) {
  const timer = useRef(0),
    [on, set] = useState(false);
  function cancel() {
    window.clearTimeout(timer.current);
    timer.current = 0;
    set(false);
  }
  function start() {
    if (disabled || timer.current) return;
    set(true);
    timer.current = window.setTimeout(() => {
      cancel();
      fire();
    }, 3000);
  }
  useEffect(() => {
    window.addEventListener("blur", cancel);
    document.addEventListener("visibilitychange", cancel);
    return () => {
      clearTimeout(timer.current);
      window.removeEventListener("blur", cancel);
      document.removeEventListener("visibilitychange", cancel);
    };
  }, []);
  return (
    <button
      disabled={disabled}
      className={"danger hold " + (on ? "holding" : "")}
      onPointerDown={(e) => {
        if (e.button === 0) start();
      }}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        if (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        )
          cancel();
      }}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onContextMenu={(e) => e.preventDefault()}
      onBlur={cancel}
      onKeyDown={(e) => {
        if ([" ", "Enter"].includes(e.key) && !e.repeat) start();
      }}
      onKeyUp={cancel}
    >
      Giữ 3 giây để phá dỡ dự án
    </button>
  );
}
const emoji: Record<string, string> = {
  "Giải trí phim nhạc sách game":
    "🎬 🎧 🎼 🎮 🎹 📚 🎤 🎨 🎸 🍿 🎭 📸 🧩 🎲 🎻",
  "Ăn uống quán cà phê": "☕ 🍜 🍲 🍕 🍱 🥗 🍣 🧋 🍨 🍔 🍺 🍰 🍉 🥘 🥐",
  "Địa điểm du lịch": "🚂 🏖️ 🏕️ 🏔️ ✈️ 🚲 🚗 🏨 🗺️ 🏡 🚀 🗽 🌉 🛶 🛤️",
  "Thể thao sở thích": "⚽ 🏀 🏓 🎾 🏊 🚴 🧘 🏋️ 🏹 🎳 🌱 🐈 🐕 🌟 👻",
};
export function ListEditor({
  l,
  save,
  busy,
}: {
  l?: List;
  save: Save;
  busy: boolean;
}) {
  const [title, rename] = useState<string | undefined>(l?.title);
  const [kind, choose] = useState(l?.kind || "film"),
    [icon, pick] = useState(l?.icon || types[kind][0]),
    [show, toggle] = useState(false),
    [q, search] = useState(""),
    [tint, paint] = useState(l?.tint || "#ffe8a4");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save("list", {
          id: l?.id,
          kind,
          icon,
          tint,
          title: new FormData(e.currentTarget).get("title"),
        });
      }}
    >
      {!l && (
        <div className="row wrap">
          {Object.entries(types).map(([key, [i, t]]) => (
            <button
              key={key}
              type="button"
              className={"chip " + (key === kind ? "active" : "")}
              onClick={() => {
                choose(key);
                pick(i);
              }}
            >
              <CategoryIcon kind={key} /> {t}
            </button>
          ))}
        </div>
      )}
      <label>
        Tên hạng mục
        <input
          onChange={(e) => rename(e.target.value)}
          required
          name="title"
          value={title ?? (kind === "other" ? "" : types[kind][1])}
          maxLength={120}
        />
      </label>
      <button type="button" className="chip" onClick={() => toggle(!show)}>
        Biểu tượng · <CategoryIcon kind={kind} icon={icon} /> ▾
      </button>
      {show && (
        <div className="stack panel">
          <input
            placeholder="Tìm nhóm emoji"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          <div className="options">
            {Object.entries(emoji)
              .filter(([k, v]) =>
                (k + v).toLowerCase().includes(q.toLowerCase()),
              )
              .map(([k, v]) => (
                <div key={k}>
                  <small>{k}</small>
                  <div className="row wrap">
                    {v.split(" ").map((i) => (
                      <button
                        key={i}
                        type="button"
                        className="text-2xl"
                        onClick={() => {
                          pick(i);
                          toggle(false);
                        }}
                      >
                        {i}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
      <div className="row wrap">
        Màu{" "}
        {["#ffe8a4", "#cef1cb", "#cfe6ff", "#f8cbdb", "#decafa"].map((c) => (
          <button
            type="button"
            className="color"
            aria-label={c}
            key={c}
            onClick={() => paint(c)}
            style={{ background: c }}
          >
            {c === tint ? "✓" : ""}
          </button>
        ))}
      </div>
      <button disabled={busy} className="primary">
        {l ? "Lưu" : "Tạo hạng mục"}
      </button>
    </form>
  );
}
export function AttachPlans({
  plans,
  item,
  zone,
  save,
  busy,
}: {
  plans: Plan[];
  item: { id: string; title: string };
  zone: string;
  save: Save;
  busy: boolean;
}) {
  const [selected, select] = useState<string[]>([]);
  const [showTime, toggleTime] = useState(false);
  const available = plans.filter((p) => !p.items.includes(item.id));
  const ids = available.filter((p) => selected.includes(p.id)).map((p) => p.id);
  if (!available.length)
    return (
      <p>
        {plans.length ? (
          <>“{item.title}” đã có trong tất cả công trình đang mở.</>
        ) : (
          "Chưa có công trình nào đang mở."
        )}
      </p>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (ids.length && !busy)
          void save("attach", { id: item.id, plans: ids });
      }}
    >
      <p>
        Chọn một hoặc nhiều công trình để thêm <strong>{item.title}</strong>.
      </p>
      <button
        type="button"
        className="more self-start"
        aria-expanded={showTime}
        onClick={() => toggleTime(!showTime)}
      >
        <CalendarDays size={18} />
        {showTime ? "Ẩn giờ hẹn" : "Xem giờ hẹn"}
      </button>
      {plans.map((p) => {
        const linked = p.items.includes(item.id);
        return (
          <label key={p.id} className="planChoice">
            <input
              type="checkbox"
              disabled={linked || busy}
              checked={linked || selected.includes(p.id)}
              onChange={(e) =>
                select(
                  e.target.checked
                    ? [...selected, p.id]
                    : selected.filter((id) => id !== p.id),
                )
              }
            />
            <span className="grow">
              {p.title}
              {showTime && (
                <span className="block font-normal">
                  {day(p.at_time, zone)} · {clock(p.at_time, zone)}
                </span>
              )}
            </span>
            {linked && <span>Đã thêm</span>}
          </label>
        );
      })}
      <button className="primary" disabled={!ids.length || busy}>
        {ids.length
          ? "Thêm vào " + ids.length + " công trình"
          : "Chọn công trình"}
      </button>
    </form>
  );
}

export function Direct({
  id,
  d,
  save,
  busy,
}: {
  id: string;
  d: Snapshot;
  save: Save;
  busy: boolean;
}) {
  const [guests, set] = useState(d.members.map((m) => m.person)),
    [previous] = useState(d.memories.find((m) => m.source === id)?.id);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save("finish", {
          id,
          guests,
          previous,
          note: new FormData(e.currentTarget).get("note"),
        });
      }}
    >
      <strong>
        {d.items.find((i) => i.id === id)?.title ||
          d.plans.find((p) => p.id === id)?.title}
      </strong>
      {previous && <p>Lần hoàn thành này sẽ được lưu riêng trong Nhật ký.</p>}Ai
      đã tham gia?
      <People members={d.members} ids={guests} set={set} />
      <label>
        Ghi chú
        <textarea name="note" />
      </label>
      <button className="primary" disabled={!guests.length || busy}>
        Xác nhận nghiệm thu
      </button>
    </form>
  );
}
