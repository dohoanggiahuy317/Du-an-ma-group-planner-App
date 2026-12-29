import { draw } from "../src/sprites.ts";
// Original pixel scenery, drawn at native pixel resolution.
import { PNG } from "pngjs";
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { feature } from "topojson-client";
const require = createRequire(import.meta.url);
let seed = 13;
function random(n) {
  seed = (seed * 16807) % 2147483647;
  return Math.floor((seed / 2147483647) * n);
}
let pic, W, H;
function start(w, h) {
  W = w;
  H = h;
  pic = new PNG({ width: w, height: h });
}
function rect(x, y, w, h, c) {
  const col = parseInt(c, 16);
  for (let j = Math.max(0, y); j < Math.min(H, y + h); j++)
    for (let i = Math.max(0, x); i < Math.min(W, x + w); i++)
      pic.data.writeUInt32BE(col * 256 + 255, 4 * (j * W + i));
}
function save(name) {
  writeFileSync("public/" + name + ".png", PNG.sync.write(pic));
}
function circle(cx, cy, r, col) {
  for (let y = -r; y <= r; y++) {
    let x = Math.floor(Math.sqrt(r * r - y * y));
    rect(cx - x, cy + y, 2 * x + 1, 1, col);
  }
}
function cloud(x, y, s) {
  for (const [h, c] of [
    [2, "d6bdf5"],
    [0, "fff3fc"],
  ]) {
    for (const [dx, dy, r] of [
      [-8, 0, 4],
      [-2, -2, 6],
      [4, -1, 4],
      [8, 0, 3],
    ])
      circle(x + dx * s, y + (dy + h) * s, r * s, c);
    rect(x - 14 * s, y + h * s, 28 * s, 3 * s, c);
  }
  rect(x - 19 * s, y + 4 * s, 6 * s, s, "fff4ff");
}
function flower(x, y, c) {
  rect(x, y, 1, 5, "418d68");
  rect(x - 2, y + 2, 2, 1, "388261");
  rect(x + 1, y + 3, 2, 1, "388261");
  rect(x - 1, y - 2, 3, 5, c);
  rect(x - 2, y - 1, 5, 3, c);
  rect(x, y, 1, 1, "ffa444");
}
start(256, 224);
for (let y = 0; y < H; y++) {
  const t = Math.min(1, y / 170);
  rect(
    0,
    y,
    W,
    1,
    [
      137 + Math.floor(114 * t),
      112 + Math.floor(102 * t),
      232 + Math.floor(12 * t),
    ]
      .map((v) => v.toString(16))
      .join(""),
  );
}
for (let i = 0; i < 104; i++) {
  let x = random(W),
    y = random(150);
  rect(x, y, 1, 1, "fffadc");
  if (i % 6 === 0) {
    rect(x - 1, y, 3, 1, "fffbcf");
    rect(x, y - 2, 1, 5, "fffbcf");
  }
}
cloud(13, 34, 2);
cloud(57, 51, 1);
cloud(238, 43, 2);
cloud(192, 27, 1);
cloud(4, 107, 1);
cloud(251, 103, 1);
cloud(51, 152, 2);
cloud(210, 142, 2);
cloud(129, 163, 2);
for (let layer = 0; layer < 4; layer++) {
  for (let x = 0; x < W; x++) {
    let y = Math.round(
      169 +
        layer * 14 +
        Math.sin(x * 0.048 + layer * 3) * 7 +
        Math.sin(x * 0.12 + layer) * 2 -
        Math.pow(Math.abs(x - 128) / 128, 3) * (32 - layer * 6),
    );
    rect(x, y, 1, H - y, ["967acb", "62ad9d", "61b875", "a1db68"][layer]);
    rect(x, y, 1, 3, ["b99ae5", "94d8bb", "9ce283", "d5f98a"][layer]);
    if (layer === 3)
      for (let j = y + 3; j < H; j += 2 + random(5))
        if (random(3) === 0)
          rect(x, j, random(4) + 1, 1, ["7bc563", "ebffa8"][random(2)]);
  }
}
function tree(x, y, size) {
  rect(x - 1, y - 12, 3, 14, "775072");
  for (let i = 0; i < 3; i++)
    for (let h = 0; h < size; h++) {
      let w = Math.floor(h * 0.62);
      let top = y - size - 3 - i * 6 + h;
      rect(x - w, top, 2 * w + 1, 1, "387575");
      if (w > 1)
        rect(
          x - w + 1,
          top,
          Math.floor(w * 1.2),
          1,
          i === 2 ? "88db80" : "4eac76",
        );
    }
}
for (let i = 0; i < 19; i++)
  tree(
    i % 2 ? random(48) : 255 - random(46),
    180 + random(19),
    10 + random(11),
  );
for (let i = 0; i < 43; i++)
  flower(
    random(256),
    207 + random(17),
    ["fffdec", "ff9ccb", "ffdb52"][random(3)],
  );
for (let x of [7, 17, 29, 218, 239, 249]) flower(x, 199 + random(9), "fff6df");
save("sky");
function raster(raw, scale, color) {
  const poly = [];
  for (const [lon, lat] of raw) {
    let x = lon;
    if (poly.length) {
      while (x - poly.at(-1)[0] > 180) x -= 360;
      while (x - poly.at(-1)[0] < -180) x += 360;
    }
    poly.push([x, lat]);
  }
  let y0 = H,
    y1 = 0;
  for (const [, lat] of raw) {
    const row = (86 - lat) * scale;
    y0 = Math.min(y0, Math.floor(row));
    y1 = Math.max(y1, Math.ceil(row));
  }
  for (let y = Math.max(0, y0); y < Math.min(H, y1); y++) {
    const lat = 86 - (y + 0.5) / scale;
    const hits = [];
    for (let i = 1; i < poly.length; i++) {
      const [x1, y1] = poly[i - 1],
        [x2, y2] = poly[i];
      if (y1 > lat !== y2 > lat)
        hits.push((x1 + ((lat - y1) * (x2 - x1)) / (y2 - y1) + 180) * scale);
    }
    hits.sort((a, b) => a - b);
    for (let i = 0; i < hits.length - 1; i += 2)
      for (let x = Math.round(hits[i]); x < hits[i + 1]; x++)
        rect((x + W) % W, y, 1, 1, color);
  }
}
const land = require("world-atlas/land-110m.json");
start(360, 153);
for (const f of feature(land, land.objects.land).features) {
  for (const [raw] of f.geometry.type === "Polygon"
    ? [f.geometry.coordinates]
    : f.geometry.coordinates)
    raster(raw, 1, "3c8c87");
}
for (let y = 0; y < H - 2; y++)
  for (let x = 0; x < W; x++)
    if (pic.data[(y * W + x) * 4 + 3] && pic.data[((y + 1) * W + x) * 4 + 3]) {
      const edge = y === 0 || !pic.data[((y - 1) * W + x) * 4 + 3];
      rect(
        x,
        y,
        1,
        1,
        edge ? "e0ffc0" : ["95e094", "95e094", "a6ec9d", "86d799"][random(4)],
      );
    }
save("map");
// Higher resolution regional layer, baked locally. No requests to a tile service.
const atlas = require("world-atlas/countries-50m.json");
start(1440, 612);
for (const [i, f] of feature(
  atlas,
  atlas.objects.countries,
).features.entries()) {
  const shade = ["9de39b", "86d99a", "abe9a0", "94e39f", "b2eca0"][i % 5];
  for (const [ring] of f.geometry.type === "Polygon"
    ? [f.geometry.coordinates]
    : f.geometry.coordinates)
    raster(ring, 4, shade);
}
for (let y = 1; y < H - 1; y++)
  for (let x = 0; x < W; x++) {
    const off = (y * W + x) * 4;
    if (!pic.data[off + 3]) continue;
    if (!pic.data[off + 4 * W + 3]) rect(x, y, 1, 1, "3c8c87");
    else if (!pic.data[off - 4 * W + 3]) rect(x, y, 1, 1, "e0ffc0");
    else if (random(30) === 0) rect(x, y, 1, 1, "90d997");
  }
save("regions");
for (let size of [192, 512]) {
  start(size, size);
  rect(0, 0, size, size, "9573ec");
  const u = size / 44;
  for (const [x, y, w, h, c] of draw({})) {
    const pixel = (v) => Math.round((v + 2) * u);
    rect(
      pixel(x),
      pixel(y),
      pixel(x + w) - pixel(x),
      pixel(y + h) - pixel(y),
      c.slice(1),
    );
  }
  save("icon" + size);
}
const cities = {
  "TP. Hồ Chí Minh": [10.78, 106.7],
  "Hà Nội": [21.03, 105.85],
  "Đà Nẵng": [16.05, 108.2],
  "Đà Lạt": [11.94, 108.45],
  "Cần Thơ": [10.04, 105.78],
  "Hải Phòng": [20.86, 106.68],
  Huế: [16.46, 107.59],
  "Hội An": [15.88, 108.33],
  "Nha Trang": [12.24, 109.19],
};
for (const {
  city,
  lat,
  lng,
  iso2,
} of require("city-timezones").cityMapping.sort((a, b) => b.pop - a.pop)) {
  const key = cities[city] ? city + ", " + iso2 : city;
  cities[key] ??= [+lat.toFixed(3), +lng.toFixed(3)];
}
writeFileSync("public/cities.json", JSON.stringify(cities));
// Keep legacy keys for existing profiles, including ambiguous names like Portland.
const catalog = [];
const original = Object.entries(cities).slice(0, 9);
const seen = new Set();
for (const {
  city,
  city_ascii,
  province,
  state_ansi,
  iso2,
  lat,
  lng,
  timezone,
} of require("city-timezones").cityMapping) {
  if (!timezone || !iso2) continue;
  const translated =
    iso2 === "VN" &&
    original.find(
      ([, p]) => Math.abs(p[0] - lat) < 0.12 && Math.abs(p[1] - lng) < 0.12,
    );
  const key =
    (translated ? translated[0] : city) +
    ", " +
    [translated ? "" : state_ansi || province, iso2].filter(Boolean).join(", ");
  if (seen.has(key)) continue;
  seen.add(key);
  cities[key] = translated ? translated[1] : [+lat.toFixed(3), +lng.toFixed(3)];
  catalog.push([
    key,
    timezone,
    translated ? "" : province || "",
    city_ascii || city,
    iso2,
  ]);
}
for (const [city, coords] of original)
  if (!catalog.some(([key]) => key.startsWith(city + ", "))) {
    const key = city + ", VN";
    cities[key] = coords;
    catalog.unshift([key, "Asia/Ho_Chi_Minh", "", city, "VN"]);
  }
writeFileSync("public/cities.json", JSON.stringify(cities));
writeFileSync("public/locations.json", JSON.stringify(catalog));
