import { useState, useEffect } from "react";
import { clock, localZone } from "./data";
import type { Snapshot, Member } from "./data";
import type { Cities } from "./Art";
type Place = [string, string, string, string, string];
const normalize = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Mark}/gu, "")
    .replace(/đ/g, "d")
    .replace(/[^\p{Letter}\d]+/gu, " ")
    .trim();
const names = new Intl.DisplayNames(["vi"], { type: "region" });
const english = new Intl.DisplayNames(["en"], { type: "region" });
const region = (s: string, lang = names) =>
  /^[A-Z]{2}$/.test(s) ? lang.of(s) || s : s;
const flag = (s: string) =>
  /^[A-Z]{2}$/.test(s)
    ? String.fromCodePoint(...[...s].map((c) => 127397 + c.charCodeAt(0)))
    : "";
const keyOf = ([key, , state, alias, code]: Place) =>
  normalize(
    [
      key,
      alias,
      state,
      region(code),
      region(code, english),
      code === "US" ? "USA Mỹ" : "",
    ].join(" "),
  );
let data: { place: Place; search: string }[] = [];
export function Location({
  me,
  mine,
  cities,
}: {
  me: Snapshot["me"];
  mine?: Member;
  cities: Cities;
}) {
  const [query, set] = useState(""),
    [city, choose] = useState(me.city || ""),
    [zone, time] = useState(me.city ? me.zone : localZone),
    [open, show] = useState(!city),
    [map, pin] = useState(false),
    [limit, more] = useState(15),
    [ready, loaded] = useState(!!data.length),
    [failed, fail] = useState(false);
  useEffect(() => {
    if (!data.length)
      fetch("/locations.json")
        .then((r) => r.json())
        .then((v: Place[]) => {
          data = v.map((place) => ({ place, search: keyOf(place) }));
          loaded(true);
        })
        .catch(() => fail(true));
  }, []);
  useEffect(() => {
    if (ready && city) {
      const match = data.find((x) => x.place[0] === city);
      if (match) time(match.place[1]);
    }
  }, [ready, city]);
  const q = normalize(query),
    tokens = q.split(" ");
  const matches = open
    ? data
        .filter((x) => tokens.every((t) => x.search.includes(t)))
        .sort(
          (a, b) =>
            Number(b.search.startsWith(q)) - Number(a.search.startsWith(q)),
        )
    : [];
  const pick = (place: Place) => {
    choose(place[0]);
    time(place[1]);
    set("");
    show(false);
    pin(false);
  };
  return (
    <>
      <input type="hidden" name="city" value={city} />
      <div className="stack location">
        <b>Thành phố</b>
        {city && (
          <div className="head wrap">
            <strong>{city}</strong>
            <button
              className="more"
              type="button"
              onClick={() => {
                set("");
                show(!open);
              }}
            >
              {open ? "Hủy đổi" : "Đổi"}
            </button>
            <button
              className="more"
              type="button"
              onClick={() => {
                choose("");
                time(localZone);
                show(true);
                set("");
              }}
            >
              Xóa vị trí
            </button>
          </div>
        )}
        {open && (
          <>
            <input
              name="cityQuery"
              type="search"
              aria-label="Tìm thành phố"
              placeholder="Tên thành phố, tỉnh, bang hoặc quốc gia"
              value={query}
              onChange={(e) => {
                set(e.target.value);
                more(15);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (q && matches[0]) pick(matches[0].place);
                }
              }}
            />
            <div className="locations" key={q}>
              {matches.slice(0, limit).map(({ place }) => (
                <button
                  key={place[0]}
                  type="button"
                  onClick={() => pick(place)}
                >
                  <span>
                    {flag(place[4])} <b>{place[0]}</b>
                    <small className="block">
                      {[place[2], region(place[4])].filter(Boolean).join(" · ")}
                    </small>
                  </span>
                  <span>{clock(new Date(), place[1])}</span>
                </button>
              ))}
              {matches.length > limit && (
                <button type="button" onClick={() => more(limit + 30)}>
                  Xem thêm · {matches.length - limit} địa danh
                </button>
              )}
              {!matches.length && (
                <p>
                  {failed
                    ? "Không tải được danh mục."
                    : ready
                      ? "Chưa tìm thấy. Thử thành phố lân cận hoặc ghim trên bản đồ."
                      : "Đang tải…"}
                </p>
              )}
            </div>
            <button type="button" className="chip" onClick={() => pin(!map)}>
              {map ? "Ẩn bản đồ" : "Ghim vị trí gần đúng trên bản đồ"}
            </button>
            {map && (
              <>
                <small>
                  Vị trí làm tròn đến 1°. Giờ địa phương được ước tính theo
                  thành phố gần nhất.
                </small>
                <button
                  className="mapPick"
                  type="button"
                  aria-label="Ghim vị trí"
                  onClick={(e) => {
                    const b = e.currentTarget.getBoundingClientRect();
                    const lat = Math.round(
                        86 - (153 * (e.clientY - b.top)) / b.height,
                      ),
                      lon = Math.round(
                        (360 * (e.clientX - b.left)) / b.width - 180,
                      );
                    let best = Infinity,
                      tz = localZone;
                    for (const {
                      place: [key, z],
                    } of data) {
                      const v = cities[key];
                      if (!v) continue;
                      const dist =
                        (v[0] - lat) ** 2 +
                        ((((v[1] - lon + 540) % 360) - 180) *
                          Math.cos((lat * Math.PI) / 180)) **
                          2;
                      if (dist < best) {
                        best = dist;
                        tz = z;
                      }
                    }
                    choose("Vị trí · " + lat + ", " + lon);
                    time(tz);
                    set("");
                    show(false);
                    pin(false);
                  }}
                >
                  <img alt="" src="/map.png" />
                </button>
              </>
            )}
          </>
        )}
        <small>
          Vị trí dùng chung cho các dự án. Xóa vị trí để ngừng chia sẻ ở mọi
          nơi.
        </small>
        {mine && (
          <label>
            <input
              type="checkbox"
              name="hideCity"
              defaultChecked={mine.hide_city}
            />
            Ẩn vị trí trong dự án này
          </label>
        )}
        <input type="hidden" name="zone" value={zone} />
      </div>
    </>
  );
}
