import { useConfirm } from "./Confirm";
import { useState, useEffect } from "react";
import { Ghost } from "./Art";
import { badges, prizes, type Member, type Snapshot } from "./data";
import type { Outfit } from "./sprites";
import type { Save } from "./Plans";
const labels: Record<string, string> = {
  none: "Không trang bị",
  helmet: "Mũ bảo hộ",
  cap: "Mũ lưỡi trai",
  whitehat: "Mũ trắng",
  mint: "Mũ bạc hà",
  leaf: "Lá",
  orange: "Áo cam",
  lime: "Áo xanh lá",
  blue: "Áo xanh dương",
  pink: "Áo hồng",
  red: "Áo đỏ",
  navy: "Áo xanh đậm",
  teal: "Áo ngọc",
  violet: "Áo tím",
  hammer: "Búa",
  safety: "Kính bảo hộ",
  shades: "Kính râm",
  cat: "Tai mèo",
  horns: "Sừng nhỏ",
  rose: "Hoa hồng",
  smile: "Cười",
  sleep: "Ngái ngủ",
  wink: "Nháy mắt",
  surprise: "Ngạc nhiên",
  blush: "Đỏ mặt",
  scarf: "Khăn choàng",
  bandana: "Khăn xanh",
  tie: "Cà vạt",
  headset: "Tai nghe vàng",
  satchel: "Túi da",
  bat: "Cánh dơi",
  cup: "Cà phê",
  cookie: "Bánh quy",
  pencil: "Bút chì",
  controller: "Tay cầm",
  torch: "Đuốc",
  wrench: "Cờ lê",
  duck: "Vịt con",
  kitten: "Mèo con",
  spark: "Lấp lánh",
  bubble: "Bong bóng",
  cloud: "Mây",
};
const hands = "hammer cup cookie pencil controller torch wrench dice cake";
const slots = [
  ["hat", "Mũ", "helmet cap whitehat mint film director food crown owl xmas"],
  ["hair", "Phụ kiện đầu", "leaf cat horns rose bow sprout flower"],
  ["face", "Biểu cảm", "smile sleep wink surprise blush"],
  ["glasses", "Kính", "safety shades glasses repeat book"],
  ["ears", "Tai nghe", "headset game"],
  ["vest", "Trang phục", "orange lime blue pink red navy teal violet"],
  ["neck", "Cổ", "scarf tie bandana"],
  ["back", "Lưng", "satchel bat place wings"],
  ["leftHand", "Tay trái", hands],
  ["tool", "Tay phải", hands],
  ["aura", "Hiệu ứng", "spark bubble cloud star moon heart music ufo"],
  ["pet", "Bạn đồng hành", "duck kitten"],
];
const colors = [
  "#fffaf1",
  "#ffd6ea",
  "#bef1d5",
  "#ccdcff",
  "#ffed9b",
  "#efcdff",
  "#ffb692",
  "#f99bb9",
  "#d3f3ff",
  "#a6e4e1",
  "#d8e89c",
  "#deaef8",
  "#baa7ed",
  "#aebfe0",
  "#ffdaca",
  "#cfbba5",
];
const defaults = {
  color: colors[0],
  hat: "helmet",
  vest: "orange",
  glasses: "none",
  tool: "none",
  gear: {},
};
const base = (s: string): s is "hat" | "vest" | "glasses" | "tool" =>
  ["hat", "vest", "glasses", "tool"].includes(s);
function put(o: Outfit, s: string, k: string): Outfit {
  if (base(s)) return { ...o, [s]: k };
  const gear = { ...o.gear };
  if (k === "none") delete gear[s];
  else gear[s] = k;
  return { ...o, gear };
}
function current(o: Outfit, s: string) {
  return (base(s) ? o[s] : o.gear?.[s]) || "none";
}
function initial(m: Member) {
  let outfit: Outfit = {
    color: m.color,
    hat: m.hat,
    vest: m.vest,
    glasses: m.glasses,
    tool: m.tool,
    gear: m.gear || {},
  };
  for (const s of ["hat", "tool"]) {
    const k = current(outfit, s);
    if (
      k === "none" ||
      slots
        .find((v) => v[0] === s)![2]
        .split(" ")
        .includes(k)
    )
      continue;
    const target = slots.find((v) => v[2].split(" ").includes(k));
    if (target) outfit = put(put(outfit, s, "none"), target[0], k);
  }
  return outfit;
}
const progress: Record<string, [string, number]> = {
  sprout: ["total", 1],
  flower: ["total", 10],
  star: ["total", 50],
  crown: ["total", 100],
  film: ["film", 5],
  glasses: ["film", 10],
  director: ["film", 50],
  game: ["game", 5],
  place: ["place", 5],
  food: ["food", 5],
  music: ["music", 10],
  book: ["book", 5],
};
export default function Closet({
  mine,
  d,
  save,
  busy,
}: {
  mine: Member;
  d: Snapshot;
  save: Save;
  busy: boolean;
}) {
  const { ask, box } = useConfirm();
  const saved = initial(mine);
  const draftKey = "ma.look." + mine.person + "." + d.project!.id;
  const [look, wear] = useState<Outfit>(() => {
    try {
      const draft = JSON.parse(sessionStorage.getItem(draftKey) || "null");
      if (draft?.from === JSON.stringify(saved)) return draft.look;
    } catch {}
    return saved;
  });
  const [tab, view] = useState(0),
    [layer, choose] = useState("hat"),
    [past, history] = useState<Outfit[]>([]),
    [preview, tryOn] = useState(""),
    [map, showMap] = useState(false);
  const dirty = JSON.stringify(look) !== JSON.stringify(saved);
  useEffect(() => {
    if (dirty)
      sessionStorage.setItem(
        draftKey,
        JSON.stringify({ from: JSON.stringify(saved), look }),
      );
    else sessionStorage.removeItem(draftKey);
  }, [dirty, look, draftKey]);
  const unlocked = (k: string) => !prizes[k] || d.me.awards.includes(k);
  const label = (k: string) => labels[k] || prizes[k]?.name;
  function change(o: Outfit) {
    history((h) => [...h.slice(-19), look]);
    wear(o);
    tryOn("");
  }
  function randomize() {
    const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)];
    let next: Outfit = { ...defaults, color: pick(colors) };
    for (const [s, , keys] of slots)
      next = put(
        next,
        s,
        ["hat", "vest", "face"].includes(s) || Math.random() < 0.45
          ? pick(keys.split(" ").filter(unlocked))
          : "none",
      );
    change(next);
  }
  const shown = preview ? put(look, layer, preview) : look;
  return (
    <div className="stack">
      {box}
      <div className="tabs wardrobeTabs">
        {[
          "Trang phục",
          "Bộ đã lưu",
          "Bằng khen · " + d.me.awards.length + "/22",
        ].map((name, i) => (
          <button
            key={name}
            className={tab === i ? "sel" : ""}
            onClick={() => view(i)}
          >
            {name}
          </button>
        ))}
      </div>
      {tab === 2 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(prizes).map(([k, p]) => {
            const got = d.me.awards.includes(k),
              hidden = p.secret && !got;
            const [stat, goal] = progress[k] || ["", 0],
              n = Math.min(goal, d.me.stats[stat] || 0);
            return (
              <article className={"panel row " + (got ? "won" : "")} key={k}>
                <Ghost item={hidden ? "lock" : k} size={48} />
                <div className="grow">
                  <strong>{hidden ? "Bằng khen bí mật" : badges[k][0]}</strong>
                  {!hidden && (
                    <>
                      <p>{badges[k][1]}</p>
                      {goal > 0 && !got && (
                        <div className="row">
                          <progress max={goal} value={n} />
                          {n}/{goal}
                        </div>
                      )}
                      <small>
                        {got ? "Đã nhận" : "Phần thưởng"} · {p.name}
                      </small>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="ward">
          <div className={"panel display " + (map ? "mapLook" : "")}>
            <Ghost {...shown} size={170} />
            <div className="previewTools">
              <b>
                {preview
                  ? "Đang thử · " + label(preview)
                  : dirty
                    ? "Bản nháp · " + d.project?.title
                    : d.project?.title}
              </b>
              <div className="row wrap">
                <button className="chip" onClick={() => showMap(!map)}>
                  {map ? "Nền trời" : "Bản đồ"}
                </button>
                <button className="chip" onClick={randomize}>
                  Ngẫu nhiên
                </button>
              </div>
              <button
                className="primary"
                disabled={busy || !!preview || !dirty}
                onClick={() => save("look", { ...look })}
              >
                Lưu trang phục
              </button>
            </div>
          </div>
          {tab === 1 ? (
            <div className="panel stack">
              <p>
                Lưu tối đa 6 bộ cho toàn tài khoản. Chọn một bộ rồi bấm Lưu
                trang phục để mặc trong dự án này.
              </p>
              <div className="presetGrid">
                {Array.from({ length: 6 }, (_, i) => {
                  const slot = String(i + 1),
                    outfit = d.me.outfits?.[slot];
                  return (
                    <div className="stack" key={slot}>
                      <b>Bộ {slot}</b>
                      {outfit && (
                        <button
                          onClick={() => {
                            change(outfit);
                            view(0);
                          }}
                        >
                          <Ghost {...outfit} size={88} /> Mặc thử
                        </button>
                      )}
                      <button
                        className="chip"
                        disabled={busy || !!preview}
                        onClick={() => {
                          const store = () =>
                            void save("look", { ...look, slot });
                          if (!outfit) store();
                          else
                            ask({
                              title: "Thay bộ " + slot + "?",
                              message:
                                "Trang phục hiện tại sẽ thay thế bộ đã lưu trong ô này trên toàn tài khoản.",
                              accept: "Thay bộ",
                              onAccept: store,
                            });
                        }}
                      >
                        {outfit ? "Thay bộ" : "Lưu vào ô này"}
                      </button>
                      {outfit && (
                        <button
                          className="more"
                          disabled={busy}
                          onClick={() => {
                            ask({
                              title: "Xóa bộ " + slot + "?",
                              message:
                                "Bộ này sẽ bị xóa khỏi các bộ đã lưu. Bạn vẫn giữ các món đồ và trang phục đang mặc.",
                              accept: "Xóa bộ",
                              onAccept: () =>
                                void save("removeOutfit", { slot }),
                            });
                          }}
                        >
                          Xóa bộ
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="stack panel gearPanel">
              <div className="head wrap">
                <b>Màu cơ thể</b>
                <div className="row">
                  <button
                    className="more"
                    disabled={!past.length && !preview}
                    onClick={() => {
                      if (preview) tryOn("");
                      else {
                        wear(past.at(-1)!);
                        history(past.slice(0, -1));
                      }
                    }}
                  >
                    Hoàn tác
                  </button>
                  <button className="more" onClick={() => change(defaults)}>
                    Mặc định
                  </button>
                </div>
              </div>
              <div className="row wrap">
                {colors.map((color, i) => (
                  <button
                    key={color}
                    aria-label={"Màu " + (i + 1)}
                    className="color"
                    aria-pressed={look.color === color}
                    style={{ background: color }}
                    onClick={() => change({ ...look, color })}
                  >
                    {look.color === color ? "✓" : ""}
                  </button>
                ))}
                <input
                  type="color"
                  aria-label="Màu tùy chỉnh"
                  value={look.color}
                  onChange={(e) => change({ ...look, color: e.target.value })}
                />
              </div>
              <div className="gearTabs">
                {slots.map(([s, title]) => (
                  <button
                    key={s}
                    className={"chip " + (layer === s ? "active" : "")}
                    aria-pressed={layer === s}
                    onClick={() => {
                      choose(s);
                      tryOn("");
                    }}
                  >
                    {title}
                  </button>
                ))}
              </div>
              {preview && (
                <div className="head wrap">
                  <b>Để mở khóa · {badges[preview][1]}</b>
                  <button className="more" onClick={() => tryOn("")}>
                    Dừng thử
                  </button>
                </div>
              )}
              <div className="gearGrid">
                {[
                  "none",
                  ...slots.find((row) => row[0] === layer)![2].split(" "),
                ]
                  .filter((k) => !prizes[k]?.secret || unlocked(k))
                  .map((k) => {
                    const on = (preview || current(look, layer)) === k,
                      locked = !unlocked(k);
                    return (
                      <button
                        className={"chip " + (on ? "active" : "")}
                        key={k}
                        aria-pressed={on}
                        onClick={() =>
                          locked ? tryOn(k) : change(put(look, layer, k))
                        }
                      >
                        {k === "none" ? (
                          <span className="noGear">×</span>
                        ) : layer === "face" ? (
                          <Ghost
                            hat="none"
                            vest="none"
                            gear={{ face: k }}
                            size={55}
                          />
                        ) : (
                          <Ghost item={k} size={55} />
                        )}
                        {label(k)}
                        {locked && <small>Thử · Chưa mở</small>}
                      </button>
                    );
                  })}
              </div>
              {dirty && (
                <button className="more" onClick={() => change(saved)}>
                  Bỏ thay đổi
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
