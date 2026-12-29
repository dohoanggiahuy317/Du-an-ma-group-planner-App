import { mapFrame } from "./mapFrame";
import { Globe2, LocateFixed } from "lucide-react";
import { useState } from "react";
import {
  clock,
  day,
  distance,
  isoDay,
  type Member,
  type Snapshot,
} from "./data";
import { Ghost, type Cities } from "./Art";
export default function Scene({
  data,
  cities,
  now,
  pick,
}: {
  data: Snapshot;
  cities: Cities;
  now: Date;
  pick: (m: Member) => void;
}) {
  const mine = data.members.find((m) => m.person === data.me.id)!;
  const members = data.members;
  const group = members.length > 2;
  const [world, setWorld] = useState(false);
  const shown = members.filter(
    (m) => !m.hide_city && Array.isArray(cities[m.city]),
  );
  const { pins, zoom, period, origin, top } = mapFrame(
    shown.map((m) => {
      const [lat, lon] = cities[m.city];
      return { m, lat, lon };
    }),
    world,
  );
  const [a, b] = pins;
  const end = b && b.x - a.x > period / 2 ? b.x - period : b?.x;
  const [selected, select] = useState("");
  const chosen =
    members.find((m) => m.person === selected && m !== mine) ||
    shown.find((m) => m !== mine) ||
    members.find((m) => m !== mine);
  const days = Math.floor(
    (Date.parse(isoDay(now, "UTC")) - Date.parse(data.project!.anniversary)) /
      86400000,
  );
  const windowStart = Array.from({ length: 49 }, (_, i) =>
    i ? new Date((Math.floor(+now / 1800000) + i) * 1800000) : now,
  ).find((t) =>
    members.every((m) => {
      const h = Number(clock(t, m.zone).slice(0, 2));
      return h >= 8 && h < 22;
    }),
  );
  const km = distance(cities[mine.city], cities[chosen?.city || ""]);
  return (
    <section className="scene pane">
      <svg
        className="moon"
        viewBox="0 0 16 16"
        shapeRendering="crispEdges"
        aria-hidden
      >
        <path
          fill="#ffe88c"
          stroke="#62366b"
          d="M7 1H4v2H2v3H1v5h2v2h2v1h7v-2h2V9h-4V8H8V6H6V3h1Z"
        />
      </svg>
      <svg
        className="sun"
        viewBox="0 0 20 20"
        shapeRendering="crispEdges"
        aria-hidden
      >
        <path
          stroke="#ffeb90"
          strokeWidth="2"
          d="M10 0v3m0 14v3M0 10h3m14 0h3M2 2l2 2m12 12 2 2M2 18l2-2M16 4l2-2"
        />
        <circle cx="10" cy="10" r="5" fill="#ffdb73" stroke="#ed8a57" />
      </svg>
      <div className="ribbon">
        <span>★</span>{" "}
        {days >= 0
          ? days.toLocaleString("vi-VN") + " ngày"
          : "Còn " + -days + " ngày"}{" "}
        <span>★</span>
      </div>
      <div className="atlas">
        <svg
          className="world"
          data-zoomed={zoom > 1}
          role="img"
          aria-label={
            world || !pins.length
              ? "Bản đồ thế giới"
              : "Bản đồ theo vị trí thành viên"
          }
          viewBox="0 0 360 153"
        >
          {(origin < 0 ? [origin, origin + period] : [origin]).map((x) => (
            <image
              key={x}
              href={zoom > 1.1 ? "/regions.png" : "/map.png"}
              x={x}
              y={-top}
              width={period}
              height={153 * zoom}
              preserveAspectRatio="none"
            />
          ))}
          {pins.map((p) =>
            p.bx === p.x && p.by === p.y ? null : (
              <line
                key={p.m.person}
                x1={p.x}
                y1={p.y}
                x2={p.bx}
                y2={p.by - 7}
                stroke="#563469"
                strokeWidth="1.5"
              />
            ),
          )}
        </svg>
        {pins.length === 2 && Math.hypot(end - a.x, b.y - a.y) > 8 && (
          <svg className="route" viewBox="0 0 360 153" aria-hidden>
            {[-period, 0, period].map((dx) => (
              <path
                key={dx}
                transform={"translate(" + dx + ")"}
                d={`M${a.x} ${a.y} Q${(a.x + end) / 2 + (Math.abs(end - a.x) < 48 ? 62 : 0)} ${Math.abs(end - a.x) < 48 ? (a.y + b.y) / 2 : Math.max(4, Math.min(a.y, b.y) - 26)} ${end} ${b.y}`}
                fill="none"
                stroke="#fff9dd"
                strokeWidth="2"
                strokeDasharray="4 3"
              />
            ))}
          </svg>
        )}
        {pins.map(({ m, x, y, bx, by }, i) => {
          return (
            <div
              className="marker"
              key={m.person}
              style={{
                left: x / 3.6 + "%",
                top: y / 1.53 + "%",
                zIndex: i + 1,
              }}
            >
              <button
                aria-label={m.name + " · " + m.city}
                title={m.name + " · " + m.city + " · " + clock(now, m.zone)}
                style={{
                  left: (bx - x) / 3.6 + "cqw",
                  bottom: "calc(5px + " + (y - by) / 3.6 + "cqw)",
                }}
                onClick={() => {
                  select(m.person);
                  pick(m);
                }}
              >
                <Ghost {...m} size={group ? 40 : 64} />
                <span className="mapTip" aria-hidden>
                  {m.name} · {clock(now, m.zone)}
                  <br />
                  {m.city}
                </span>
              </button>
            </div>
          );
        })}
      </div>
      <div className="mapTools">
        <div
          className="apart"
          style={
            !km ? { fontFamily: "Be Vietnam Pro", fontSize: 12 } : undefined
          }
        >
          {km
            ? "≈ " + km
            : mine.hide_city
              ? "Bạn đã ẩn vị trí trong dự án này"
              : !mine.city
                ? "Chọn thành phố trong Hồ sơ cá nhân"
                : !chosen
                  ? "Mời thêm thành viên để xem khoảng cách"
                  : !chosen.city
                    ? chosen.name + " chưa chia sẻ vị trí"
                    : "Đang tải tọa độ"}
        </div>
        {pins.length > 0 && (
          <button
            className="mapToggle"
            type="button"
            onClick={() => setWorld((v) => !v)}
          >
            {world ? (
              <>
                <LocateFixed size={17} />
                Theo nhóm
              </>
            ) : (
              <>
                <Globe2 size={17} />
                Toàn thế giới
              </>
            )}
          </button>
        )}
      </div>
      {group && (
        <select
          className="compare"
          aria-label="So sánh giờ với"
          value={chosen?.person}
          onChange={(e) => select(e.target.value)}
        >
          {members
            .filter((m) => m !== mine)
            .map((m) => (
              <option key={m.person} value={m.person}>
                {m.name} · {m.city || "Ẩn vị trí"}
              </option>
            ))}
        </select>
      )}
      <div className="clocks">
        {(group
          ? [mine, ...(chosen && chosen !== mine ? [chosen] : [])]
          : members
        ).map((m) => (
          <button key={m.person} onClick={() => pick(m)}>
            <strong>
              {!cities[m.city] && <Ghost {...m} size={32} />} {m.name}
            </strong>
            <b>{clock(now, m.zone)}</b>
            <span>{m.city || "Giờ địa phương"}</span>
            <small>{day(now, m.zone)}</small>
          </button>
        ))}
      </div>
      {members.length > 1 && (
        <div className="sharedTime">
          {windowStart
            ? +windowStart === +now
              ? "Hiện tại cả nhóm đều trong khung 8–22 giờ"
              : "Giờ chung gợi ý · " +
                day(windowStart, mine.zone) +
                " " +
                clock(windowStart, mine.zone) +
                " theo giờ bạn"
            : "Không có giờ chung trong khung 8–22 giờ hôm nay"}
        </div>
      )}
    </section>
  );
}
