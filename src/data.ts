export type Member = {
  person: string;
  admin: boolean;
  editing?: string;
  edit_until?: string;
  hide_city?: boolean;
  gear?: Record<string, string>;
  name: string;
  city: string;
  zone: string;
  color: string;
  hat: string;
  glasses: string;
  vest: string;
  tool: string;
};
export type List = {
  id: string;
  title: string;
  kind: string;
  icon: string;
  archived: boolean;
  tint: string;
};
export type Item = {
  id: string;
  list: string;
  title: string;
  details: Record<string, string>;
};
export type Plan = {
  id: string;
  title: string;
  place: string;
  note: string;
  items: string[];
  at_time: string;
  steps: Step[];
  auto_item: string | null;
  closed: string | null;
  report: { title: string; status: string }[] | null;
};
export type Memory = {
  id: string;
  source: string;
  title: string;
  kind: string;
  note: string;
  guests: { id: string; name: string }[];
  created: string;
  author: string;
  rating: number;
  plan_id: string;
  step_id: string;
  category: string;
  symbol: string;
  reviews: { person: string; stars: number | null; body: string }[];
};
export type Snapshot = {
  me: {
    id: string;
    name: string;
    zone: string;
    birthday: string;
    city: string;
    awards: string[];
    outfits?: Record<string, import("./sprites").Outfit>;
    stats: Record<string, number>;
  };
  projects: { id: string; title: string }[];
  project: {
    id: string;
    title: string;
    anniversary: string;
  } | null;
  members: Member[];
  rooms: Room[];
  recent?: { id: string; title: string; updated: string; kind: string }[];
  lost?: string;
  prefs: Record<string, { pin?: boolean; filter?: string; query?: string }>;
  lists: List[];
  items: Item[];
  plans: Plan[];
  memories: Memory[];
  invites: { token: string; expires: string }[];
};
export const types: Record<string, [string, string, ...string[]]> = {
  film: ["🎬", "Phim", "Thể loại", "Thời lượng", "Link xem"],
  food: ["🍜", "Quán ăn", "Địa chỉ", "Mức giá", "Google Maps"],
  place: ["⛰️", "Địa điểm", "Địa chỉ", "Giờ mở cửa", "Google Maps"],
  game: ["🎮", "Game", "Nền tảng", "Số người chơi"],
  book: ["📚", "Sách", "Tác giả", "Thể loại"],
  music: ["🎧", "Âm nhạc", "Nghệ sĩ", "Link nghe"],
  other: ["🌟", "Tùy chỉnh", "Nội dung", "Link"],
};
export const prizes: Record<string, { name: string; secret?: boolean }> = {
  bow: { name: "Nơ nhỏ" },
  sprout: { name: "Mầm cây" },
  heart: { name: "Trái tim bay" },
  dice: { name: "Xúc xắc" },
  film: { name: "Mũ bắp rang" },
  glasses: { name: "Kính 3D" },
  director: { name: "Mũ đạo diễn" },
  game: { name: "Tai nghe" },
  food: { name: "Mũ đầu bếp" },
  place: { name: "Balo" },
  book: { name: "Kính học giả" },
  music: { name: "Nốt nhạc bay" },
  flower: { name: "Hoa cài đầu" },
  star: { name: "Hào quang sao" },
  crown: { name: "Vương miện" },
  moon: { name: "Mặt trăng nhỏ" },
  wings: { name: "Đôi cánh" },
  owl: { name: "Cú đêm", secret: true },
  xmas: { name: "Noel cùng nhau", secret: true },
  repeat: { name: "Gu không đổi", secret: true },
  cake: { name: "Happy Birthday", secret: true },
  ufo: { name: "Người ngoài hành tinh", secret: true },
};
export const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
export const clock = (d: Date | string, z: string) =>
  new Date(d).toLocaleTimeString("vi-VN", {
    timeZone: z,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
export const day = (d: Date | string, z: string) =>
  new Date(d).toLocaleDateString("vi-VN", {
    timeZone: z,
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
  });
export const isoDay = (d: Date | string, z: string) =>
  new Date(d).toLocaleDateString("sv-SE", { timeZone: z });
export const asInput = (d: Date | string, z: string) =>
  isoDay(d, z) + "T" + clock(d, z);
export function toUTC(time: string, z: string) {
  const target = Date.parse(time + "Z");
  let v = target;
  for (let i = 0; i < 4; i++)
    v += target - Date.parse(asInput(new Date(v), z) + "Z");
  if (asInput(new Date(v), z) !== time)
    throw Error("Giờ không tồn tại do chuyển giờ mùa hè");
  return new Date(v).toISOString();
}
export function distance(a?: number[], b?: number[]) {
  if (!a || !b) return "";
  const rad = Math.PI / 180;
  const h =
    Math.sin(((a[0] - b[0]) * rad) / 2) ** 2 +
    Math.cos(a[0] * rad) *
      Math.cos(b[0] * rad) *
      Math.sin(((a[1] - b[1]) * rad) / 2) ** 2;
  return (
    Math.round(12742 * Math.asin(Math.sqrt(Math.min(1, h)))).toLocaleString(
      "vi-VN",
    ) + " km"
  );
}

export type Step = {
  id?: string;
  item?: string | null;
  label?: string;
  scheduled?: string | null;
  list?: string;
};
export type Room = {
  id: string;
  kind: "draw" | "match";
  hidden?: boolean;
  pool: string[];
  guests: string[];
  votes: Record<string, string>;
  progress: Record<string, number>;
  results: string[];
  updated: string;
  effect: number;
};
export const badges = Object.fromEntries(
  Object.keys(prizes).map((k, i) => [
    k,
    [
      ["Nhận việc", "Tham gia dự án đầu tiên"],
      ["Khai công", "Hoàn thành hoạt động đầu tiên"],
      ["Thống nhất phương án", "Match lần đầu"],
      ["Phó mặc số phận", "Bốc thăm lần đầu"],
      ["Thợ chiếu phim", "Xem 5 phim"],
      ["Tổ trưởng rạp phim", "Xem 10 phim"],
      ["Nhà thầu điện ảnh", "Xem 50 phim"],
      ["Trốn việc chơi game", "Chơi 5 game"],
      ["Thanh tra an toàn thực phẩm", "Thử 5 quán ăn"],
      ["Khảo sát địa hình", "Đi 5 địa điểm"],
      ["Đọc kỹ hồ sơ", "Đọc 5 cuốn sách"],
      ["Loa công trường", "Nghe 10 bài nhạc"],
      ["Qua thử việc", "Hoàn thành 10 hoạt động"],
      ["Nhân viên chính thức", "Hoàn thành 50 hoạt động"],
      ["Lao động tiên tiến", "Hoàn thành 100 hoạt động"],
      ["Thâm niên 100 ngày", "Đạt 100 ngày"],
      ["Hợp đồng vô thời hạn", "Đạt 1 năm"],
      ["Tăng ca không lương", "Hoàn thành hoạt động từ 0 giờ đến trước 4 giờ"],
      ["Không có ngày nghỉ", "Hoàn thành hoạt động ngày 24 hoặc 25 tháng 12"],
      ["Thi công lại", "Xem cùng một phim 3 lần"],
      ["Sinh nhật vẫn đi làm", "Hoàn thành hoạt động vào sinh nhật"],
      [
        "Lệch ca",
        "Cùng thực hiện hoạt động khi ngày địa phương của hai người khác nhau",
      ],
    ][i],
  ]),
);

export const effects = ["crane", "slots", "wheel", "crate", "truck"];

export const titleOf = (d: Snapshot, s: Step) =>
  d.items.find((i) => i.id === s.item)?.title || s.label || "Đã gỡ";
