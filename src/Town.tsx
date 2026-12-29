import { useState, useRef, useLayoutEffect } from "react";
import { Ghost } from "./Art";
import type { Snapshot } from "./data";
const lots = [
  ["film", "RẠP PHIM", "#fb7671", 1, 1],
  ["food", "QUÁN ĂN", "#ffa233", 4, 1],
  ["place", "NHÀ GA", "#55bbbf", 1, 4],
  ["game", "ARCADE", "#9d7ad9", 4, 4],
  ["book", "SÁCH", "#449b75", 6, 1],
  ["coffee", "CAFÉ", "#b97956", 1, 6],
  ["music", "NHẠC", "#e0649b", 6, 4],
  ["other", "CÔNG VIÊN", "#659b49", 4, 6],
] as const;
export function Town({ d }: { d: Snapshot }) {
  const [personal, setPersonal] = useState(false);
  const [focus, choose] = useState("");
  const records = (k: string) =>
    d.memories.filter(
      (m) =>
        (m.symbol === "☕" || /cà phê|cafe|coffee/i.test(m.category || "")
          ? "coffee"
          : m.kind) === k,
    );
  const [zoom, setZoom] = useState(1);
  const canvas = useRef<HTMLCanvasElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const levels = lots.map(([kind]) =>
    personal ? Number(d.me.stats["town:" + kind] || 0) : records(kind).length,
  );
  const total = levels.reduce((a, b) => a + b, 0);
  useLayoutEffect(() => {
    paint(canvas.current!, levels);
  }, [d.memories, d.me.stats, personal]);
  useLayoutEffect(() => {
    const el = viewport.current!;
    el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
    el.scrollTop = (el.scrollHeight - el.clientHeight) / 2;
  }, [zoom]);
  return (
    <>
      <div className="tabs">
        <button
          className={personal ? "" : "sel"}
          onClick={() => {
            setPersonal(false);
            choose("");
          }}
        >
          Dự án
        </button>
        <button
          className={personal ? "sel" : ""}
          onClick={() => {
            setPersonal(true);
            choose("");
          }}
        >
          Cá nhân
        </button>
      </div>
      <section className="town pane">
        <div className="zoomBar">
          <button
            aria-label="Thu nhỏ"
            disabled={zoom === 1}
            onClick={() => setZoom(zoom - 0.5)}
          >
            −
          </button>
          <button aria-label="Về kích thước ban đầu" onClick={() => setZoom(1)}>
            {zoom * 100}%
          </button>
          <button
            aria-label="Phóng to"
            disabled={zoom === 3}
            onClick={() => setZoom(zoom + 0.5)}
          >
            +
          </button>
        </div>
        <div className="townViewport" ref={viewport}>
          <div className="townMap" style={{ width: zoom * 100 + "%" }}>
            <canvas
              ref={canvas}
              width="264"
              height="192"
              aria-label={
                personal ? "Thành phố cá nhân" : "Thành phố của dự án"
              }
            />
            {lots.map(([k, name, , i, j], n) => {
              const [x, y] = point(i, j),
                count = levels[n];
              return (
                count > 0 && (
                  <button
                    key={k}
                    className={"building " + (focus === k ? "chosen" : "")}
                    title={name + " · " + count}
                    aria-label={name + " · " + count}
                    aria-pressed={focus === k}
                    style={{
                      left: x / 2.64 + "%",
                      bottom: (186 - y) / 1.92 + "%",
                      height: (34 + extra(count)) / 1.92 + "%",
                    }}
                    onClick={() => choose(k === focus ? "" : k)}
                  />
                )
              );
            })}
            {d.members
              .filter((m) => !personal || m.person === d.me.id)
              .slice(0, 4)
              .map((m, i) => (
                <span
                  key={m.person}
                  title={m.name}
                  style={{
                    left: [34, 59, 47, 24][i] + "%",
                    top: [52, 52, 43, 30][i] + "%",
                    animationDelay: -i + "s",
                  }}
                  className="worker"
                >
                  <Ghost {...m} size={39} />
                </span>
              ))}
          </div>
        </div>
        <div className="townNote">
          {personal ? (
            <button onClick={() => choose("")}>
              {focus
                ? lots.find((l) => l[0] === focus)?.[1] +
                  " · " +
                  d.me.stats["town:" + focus] +
                  " lần ×"
                : total + " hoạt động bạn tham gia trên tất cả dự án"}
            </button>
          ) : focus && records(focus).length ? (
            <button onClick={() => choose("")}>
              {lots.find((l) => l[0] === focus)?.[1]} ·{" "}
              {records(focus)
                .map((m) => m.title)
                .join(" · ")}{" "}
              ×
            </button>
          ) : d.memories.length ? (
            d.memories.length + " hoạt động · Chọn tòa nhà để xem lịch sử"
          ) : (
            "Nghiệm thu hoạt động đầu tiên để xây thành phố."
          )}
        </div>
      </section>
    </>
  );
}
const point = (i: number, j: number) => [132 + (i - j) * 16, 51 + (i + j) * 8];
const extra = (count: number) => Math.min(4, Math.floor(count / 3)) * 6;
// Draw at native resolution so sloping roofs, roads and props share a pixel grid.
function paint(canvas: HTMLCanvasElement, levels: number[]) {
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 264, 192);
  const k = "#432e52",
    w = "#fff6cf",
    a = "#ffbd37",
    b = "#7ce0ef",
    pink = "#ff6c88";
  function r(x: number, y: number, width: number, height: number, c = k) {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, width, height);
  }
  function diamond(x: number, y: number, size: number, c: string) {
    for (let i = 0; i < size / 2; i++) {
      const half = size - i * 2;
      r(x - half, y + i, 2 * half, 1, c);
      r(x - half, y - i - 1, 2 * half, 1, c);
    }
  }
  const tiles = Array.from({ length: 64 }, (_, n) => [n % 8, n >> 3]).sort(
    ([i, j], [u, v]) => i + j - u - v,
  );
  for (const [i, j] of tiles) {
    const [x, y] = point(i, j),
      road = i === 3 || j === 3;
    for (let t = 10; t > 0; t--)
      diamond(
        x,
        y + t,
        16,
        t === 10
          ? k
          : t > 4
            ? i === 7
              ? "#966071"
              : "#c2876b"
            : road
              ? "#565674"
              : "#52995e",
      );
    diamond(x, y, 16, road ? "#aaa6b3" : (i + j) % 2 ? "#a2d969" : "#b1df70");
    if (road) {
      for (let u = -16; u < 16; u++) {
        const sy = Math.floor(u / 2);
        for (let v = -8; v < 8; v++)
          if (
            Math.abs(u + 0.5) + Math.abs(v + 0.5) * 2 < 16 &&
            ((i === 3 && Math.abs(v + sy + 1) < 7) ||
              (j === 3 && Math.abs(v - sy) < 7))
          )
            r(x + u, y + v, 1, 1, "#736f89");
      }
      if (i !== j)
        for (let u = -4; u < 4; u++)
          r(x + u, y + Math.floor((i === 3 ? -u : u) / 2), 1, 1, w);
      else
        for (let s = -6; s < 7; s += 3)
          for (let l = 0; l < 5; l++)
            r(x + s + l, y + Math.floor(s / 2) - Math.floor(l / 2), 1, 1, w);
    } else {
      r(x - 8, y, 4, 1, "#77bc61");
      r(x + 3, y + 2, 2, 1, "#79be60");
      r(x + 5, y - 3, 2, 1, w);
      if ((i + j) % 3 === 1) {
        r(x - 7, y - 1, 1, 1, pink);
        r(x - 5, y - 2, 1, 1, w);
      }
    }
  }
  // Tower crane with lattice boom.
  const orange = "#ef8e32";
  r(139, 10, 7, 46);
  r(140, 11, 5, 44, orange);
  for (let n = 0; n < 42; n++) r(140 + Math.abs((n % 8) - 4), 11 + n, 1, 1, k);
  for (let n = 0; n < 62; n++)
    r(124 + n, 4 + Math.round(Math.abs(n - 18) * (n < 18 ? 0.55 : 0.23)), 1, 1);
  r(122, 13, 67, 6);
  r(123, 14, 65, 4, a);
  for (let n = 0; n < 64; n++)
    r(123 + n, 14 + Math.abs((n % 6) - 3), 1, 1, orange);
  r(138, 5, 9, 9);
  r(139, 6, 7, 7, a);
  r(122, 18, 10, 7);
  r(123, 19, 8, 5, "#8b8292");
  r(137, 18, 13, 11);
  r(138, 19, 11, 9, a);
  r(139, 20, 9, 5);
  r(140, 21, 7, 3, b);
  r(180, 18, 1, 13);
  r(175, 31, 11, 7);
  r(176, 32, 9, 5, orange);
  r(178, 32, 1, 5, w);
  r(182, 32, 1, 5, w);
  const signs = [
    ["kkwkwkk", "kwwkwwk", "kkkkkkk", "kwwwwwk", "krrwrrk", "kkkkkkk"],
    [
      "..w.w..",
      "...w...",
      "..w.w..",
      "kkkkkkk",
      "klllyyk",
      ".kwwwk.",
      "..kkk..",
    ],
    [
      "..kkk..",
      ".kwwwk.",
      "kwwkwwk",
      "kwwkkwk",
      "kwwwwwk",
      ".kwwwk.",
      "..kkk..",
    ],
    [
      ".b...b.",
      "..bbb..",
      ".bbbbb.",
      "bbkbkbb",
      "bbbbbbb",
      "b.b.b.b",
      ".b...b.",
    ],
    [
      ".kkkkkk",
      "kwwwwwk",
      "kgggggk",
      ".kkkkk.",
      "kwwwwwk",
      "krrrrrk",
      "kkkkkkk",
    ],
    [
      "..w.w..",
      ".w.w...",
      "kkkkkk.",
      "kwwwwkk",
      "kwwww.k",
      "kwwwwkk",
      ".kkkk..",
    ],
    [
      "..kkkkk",
      "..krrrk",
      "..kkkrk",
      "..k..rk",
      ".kk.kkr",
      "krk.krr",
      ".k...k.",
    ],
  ];
  const palette: Record<string, string> = {
    w,
    k,
    y: a,
    b,
    r: pink,
    g: "#66cd88",
    l: "#ffed73",
  };
  for (const [i, j] of tiles) {
    const [x, y] = point(i, j),
      n = lots.findIndex((l) => l[3] === i && l[4] === j);
    if (n < 0) {
      if (
        (i === 0 || j === 0 || i === 7 || j === 7) &&
        i !== 3 &&
        j !== 3 &&
        (i + j) % 4 !== 0
      ) {
        diamond(x, y, 8, "#74ac55");
        r(x - 2, y - 10, 4, 11);
        r(x - 1, y - 9, 2, 9, "#a36448");
        for (let t = 0; t < 3; t++)
          for (let m = 0; m < 5; m++) {
            const z = y - 20 + t * 5 + m,
              h = m + t + 1;
            r(x - h, z, h * 2, 2, k);
            r(x - h + 1, z, h * 2 - 2, 1, "#288865");
            r(x - h + 1, z, h, 1, t === 0 ? "#ace568" : "#63c456");
          }
      } else if (
        (i === 2 || j === 2) &&
        (i + j) % 3 === 1 &&
        i !== 3 &&
        j !== 3
      ) {
        r(x - 2, y - 2, 5, 3);
        r(x, y - 13, 2, 13);
        r(x - 2, y - 17, 6, 6);
        r(x - 1, y - 16, 4, 4, a);
        r(x, y - 16, 2, 3, w);
      }
      continue;
    }
    const count = levels[n];
    diamond(x, y, 14, count ? "#fff0c6" : "#8ec368");
    if (!count) {
      for (const t of [-6, 5]) r(x + t, y - 5, 2, 7);
      r(x - 8, y - 8, 17, 6);
      r(x - 7, y - 7, 15, 4, a);
      for (let t = -6; t <= 4; t += 5)
        for (let l = 0; l < 4; l++) r(x + t + l, y - 4 - l, 2, 1, "#733d44");
      continue;
    }
    const color = lots[n][2],
      height = 17 + extra(count);
    if (n === 7) {
      diamond(x, y, 14, k);
      diamond(x, y - 1, 13, w);
      diamond(x, y - 2, 11, b);
      r(x - 2, y - 12, 4, 12, "#428fc0");
      r(x - 1, y - 13, 2, 11, w);
      diamond(x, y - 9, 7, k);
      diamond(x, y - 10, 6, b);
      r(x - 1, y - 17, 2, 7, w);
      r(x - 4, y - 16, 8, 2, b);
      r(x - 6, y - 14, 2, 3, b);
      r(x + 4, y - 14, 2, 3, b);
      continue;
    }
    for (let u = -14; u < 14; u++) {
      const v = y + 7 - Math.floor(Math.abs(u + 0.5) / 2);
      r(x + u, v - height, 1, height + 1);
      if (u === -14 || u === 13 || u === 0) continue;
      r(x + u, v - height, 1, height - 1, u < 0 ? w : "#dfa588");
      if (u < 0 && u >= -10 && u <= -5) {
        r(x + u, v - 10, 1, 10);
        if (u > -10 && u < -5) r(x + u, v - 9, 1, 6, b);
      } else if (u > 1 && u % 6 !== 1) {
        for (let f = 0; f < height - 5; f += 6) {
          r(x + u, v - 6 - f, 1, 5);
          if (u % 6 !== 2 && u % 6 !== 0)
            r(x + u, v - 5 - f, 1, 3, (u + f) % 3 === 1 ? w : b);
        }
      }
      if (u < 0) {
        for (let f = 15; f < height - 5; f += 6) {
          if (u % 6 !== -1) r(x + u, v - f - 5, 1, 5);
          if ([-5, -4, -3].includes(u % 6)) r(x + u, v - f - 4, 1, 3, b);
        }
        r(x + u, v - 13, 1, 4);
        r(x + u, v - 13, 1, 3, Math.floor(-u / 3) % 2 ? w : color);
      }
    }
    const roof = y - height;
    for (let t = 2; t >= -2; t--)
      diamond(x, roof + t, 16, t === 2 || t === -2 ? k : color);
    diamond(x, roof - 3, 14, color);
    diamond(x, roof - 3, 10, "#482e5744");
    r(x - 9, roof - 17, 18, 15);
    r(x - 8, roof - 16, 16, 13, color);
    signs[n].forEach((row, j) =>
      [...row].forEach((v, i) => {
        if (palette[v]) r(x - 7 + i * 2, roof - 16 + j * 2, 2, 2, palette[v]);
      }),
    );
  }
}
