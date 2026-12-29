import { useConfirm } from "./Confirm";
import { Menu } from "lucide-react";
import type { Save } from "./Plans";
import { titleOf } from "./data";
const Schedule = lazy(() =>
  import("./Plans").then((m) => ({ default: m.Schedule })),
);
const Records = lazy(() =>
  import("./Plans").then((m) => ({ default: m.Records })),
);
const ClosePlan = lazy(() =>
  import("./Plans").then((m) => ({ default: m.ClosePlan })),
);
const Controls = () => import("./Controls");
const Direct = lazy(() => Controls().then((m) => ({ default: m.Direct })));
const AttachPlans = lazy(() =>
  Controls().then((m) => ({ default: m.AttachPlans })),
);
const Hold = lazy(() => Controls().then((m) => ({ default: m.Hold })));
const ListEditor = lazy(() =>
  Controls().then((m) => ({ default: m.ListEditor })),
);
const Closet = lazy(() => import("./Closet"));
const Rooms = lazy(() => import("./Rooms").then((m) => ({ default: m.Rooms })));
import { effects } from "./data";
import { lazy, Suspense } from "react";
const Location = lazy(() =>
  import("./Location").then((m) => ({ default: m.Location })),
);
const Calendar = lazy(() => import("./Calendar"));
const Scene = lazy(() => import("./Scene"));
const Town = lazy(() => import("./Town").then((m) => ({ default: m.Town })));
import { badges } from "./data";
import {
  useState,
  useEffect,
  useRef,
  type ReactNode,
  type FormEvent,
} from "react";
import { createRoot } from "react-dom/client";
import {
  House,
  ListChecks,
  CalendarDays,
  BookHeart,
  Shirt,
  Settings,
  Plus,
  ChevronDown,
  ChevronRight,
  Users,
  Trash2,
  Pencil,
  X,
  Dices,
  Check,
  ArrowLeft,
  Link2,
  CalendarPlus,
  Copy,
} from "lucide-react";
import { actor, db, demo, useEditing, useSync } from "./sync";
import {
  types,
  clock,
  day,
  distance,
  isoDay,
  type Snapshot,
  type List,
  type Plan,
} from "./data";
import { CategoryIcon, Ghost, Pixel, type Cities } from "./Art";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "@fontsource/bungee/400.css";
import "@fontsource/vt323/400.css";
import "@fontsource/jersey-10/400.css";
import "./style.css";
const nav = [
  "Trang chủ",
  "Hạng mục thi công",
  "Công trình thi công",
  "Hồ sơ nghiệm thu",
  "Kho bảo hộ",
];
const tabHelp = [
  "Xem lịch sắp tới, giờ địa phương của từng người và các hoạt động nhóm đã lưu.",
  "Gom các ý tưởng theo hạng mục, ví dụ “Phim muốn xem”. Bạn có thể chọn cùng một phim cho nhiều buổi hẹn.",
  "Mỗi công trình là một buổi hẹn. Ví dụ, “Tối thứ Bảy” có thể gồm ăn tối và xem phim. Mỗi buổi được đánh dấu hoàn thành riêng.",
  "Nhật ký lưu từng lần hoàn thành và đánh giá của mỗi người. Biên bản tổng kết cả buổi hẹn khi bạn đóng công trình.",
  "Đổi trang phục cho ma trong dự án này. Đồ mở khóa từ bằng khen dùng được ở mọi dự án.",
];
const icons = [House, ListChecks, CalendarDays, BookHeart, Shirt];
const cityData: Promise<Cities> = fetch("/cities.json")
  .then((r) => r.json())
  .catch(() => ({}));
const Account = lazy(() => import("./Account"));
const link = (token: string) => location.origin + "/?join=" + token;
const localNames = ["Huy", "Mây", "An"];
function Modal({
  name,
  back,
  close,
  children,
}: {
  name: string;
  back?: () => void;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const dirty = useRef(false);
  const { ask, box } = useConfirm();
  const leave = (fn: () => void) => {
    if (!dirty.current) return fn();
    ask({
      title: "Bỏ thay đổi?",
      message: "Những thay đổi bạn vừa nhập chưa được lưu.",
      cancel: "Tiếp tục sửa",
      accept: "Bỏ thay đổi",
      onAccept: () => {
        dirty.current = false;
        fn();
      },
    });
  };
  useEffect(() => {
    ref.current?.showModal();
    return () => ref.current?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={name === "Menu" ? "side" : ""}
      onCancel={(e) => {
        e.preventDefault();
        leave(close);
      }}
      onInputCapture={(e) => {
        if (
          (e.target as Element).closest("form") &&
          !(e.target as Element).matches("[type=search],[name=cityQuery]")
        )
          dirty.current = true;
      }}
      onClickCapture={(e) => {
        if (
          (e.target as Element).closest(
            "form button[type=button],form button[aria-pressed]",
          )
        )
          dirty.current = true;
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) leave(close);
      }}
    >
      <div className="dialog">
        <div className="head">
          {back && (
            <button aria-label="Quay lại" onClick={() => leave(back)}>
              <ArrowLeft />
            </button>
          )}
          <h2 className="grow">{name}</h2>
          <button aria-label="Đóng" onClick={() => leave(close)}>
            <X />
          </button>
        </div>
        {children}
        {box}
      </div>
    </dialog>
  );
}
function Field({
  label,
  name = "title",
  value = "",
  required = false,
  type = "text",
  placeholder = "",
}: {
  label: string;
  name?: string;
  value?: string;
  required?: boolean;
  type?: string;
  placeholder?: string;
}) {
  return (
    <label>
      {label}
      <input
        name={name}
        defaultValue={value}
        type={type}
        required={required}
        maxLength={name === "title" ? 120 : 500}
        placeholder={placeholder}
      />
    </label>
  );
}
const Login = lazy(() => import("./Login"));
function App() {
  const sync = useSync();
  const { data, ready, message, online } = sync;
  const [cities, setCities] = useState<Cities>({});
  useEffect(() => {
    cityData.then(setCities);
  }, []);
  return (
    <>
      {!ready ? (
        <div className="center">
          <Ghost hat="helmet" />
          Đang tải…
        </div>
      ) : !data?.me ? (
        <Suspense fallback={<div className="center">Đang tải…</div>}>
          <Login sync={sync} />
        </Suspense>
      ) : (
        <Suspense fallback={<div className="center">Đang tải…</div>}>
          <Workspace
            key={data.me.id + data.project?.id}
            data={data}
            sync={sync}
            cities={cities}
          />
        </Suspense>
      )}
      {message && data?.me && (
        <div role="status" className="toast">
          {message}
        </div>
      )}
      {ready && data?.me && !online && (
        <div className="network">
          {navigator.onLine
            ? "Đang kết nối lại…"
            : "Ngoại tuyến · Chưa thể lưu"}
        </div>
      )}
    </>
  );
}
type Sheet = {
  name: string;
  id?: string;
  payload?: Record<string, unknown>;
  text?: string;
  action?: string;
};
function offsetLabel(now: Date, zone: string, own: string) {
  const minutes =
    (Date.parse(isoDay(now, zone) + "T" + clock(now, zone) + "Z") -
      Date.parse(isoDay(now, own) + "T" + clock(now, own) + "Z")) /
    60000;
  return minutes === 0
    ? "Cùng giờ với bạn"
    : (minutes > 0 ? "Nhanh hơn bạn " : "Chậm hơn bạn ") +
        Math.floor(Math.abs(minutes) / 60) +
        " giờ" +
        (minutes % 60 ? " " + Math.abs(minutes % 60) + " phút" : "");
}
function Workspace({
  data: d,
  sync,
  cities: catalog,
}: {
  data: Snapshot;
  sync: ReturnType<typeof useSync>;
  cities: Cities;
}) {
  const { run, notify, busy, switchTo } = sync;
  const { members, items, me, project, lists, plans, memories } = d;
  const mine = members.find((m) => m.person === me.id);
  const admin = !!mine?.admin;
  const cities: Cities = Object.create(catalog);
  for (const m of members) {
    const match = /^Vị trí · (-?\d+), (-?\d+)$/.exec(m.city);
    if (match) cities[m.city] = [Number(match[1]), Number(match[2])];
  }

  const [screen, screenSet] = useState(0),
    [listId, openList] = useState(""),
    [sheet, show] = useState<Sheet>({ name: "" });

  useEditing(
    project?.id,
    sheet.name === "Sửa công trình" ? sheet.id : undefined,
  );
  const [now, tick] = useState(new Date());
  const [calendar, viewCalendar] = useState(false);
  const trail = useRef<Sheet[]>([]);
  const [err, error] = useState(""),
    [token, share] = useState(""),
    [town, viewTown] = useState(false);
  const list = lists.find((l) => l.id === listId),
    editList = lists.find((l) => l.id === sheet.id),
    item = items.find((i) => i.id === sheet.id),
    plan = plans.find((p) => p.id === sheet.id),
    member = members.find((m) => m.person === sheet.id),
    memory = memories.find((m) => m.id === sheet.id),
    review = memory?.reviews.find((r) => r.person === me.id);
  const editing = members.filter(
    (m) =>
      m.person !== me.id &&
      m.editing === plan?.id &&
      m.edit_until &&
      Date.parse(m.edit_until) > +now,
  );
  const active = lists
    .filter((l) => !l.archived)
    .sort(
      (a, b) => Number(!!d.prefs[b.id]?.pin) - Number(!!d.prefs[a.id]?.pin),
    );
  const current = plans.filter((p) => !p.closed),
    upcoming = current.filter((p) => Date.parse(p.at_time) >= now.getTime());
  const completed = (id: string) => memories.find((m) => m.source === id);
  const close = () => {
    trail.current = [];
    show({ name: "" });
    error("");
    share("");
  };
  const modal = (name: string, id?: string) => {
    error("");
    if (sheet.name && sheet.name !== "Menu") trail.current.push(sheet);
    show({ name, id });
  };
  const confirmIt = (
    action: string,
    text: string,
    payload: Record<string, unknown>,
  ) => {
    error("");
    show({ name: "Xác nhận", action, text, payload });
  };
  const go = (n: number, id = "") => {
    screenSet(n);
    openList(id);
    close();
    window.scrollTo(0, 0);
  };
  const finish = (id: string) => modal("Nghiệm thu", id);
  const createPlan = (id?: string) => modal("Tạo công trình", id);
  const openProject = () => modal("Dự án");
  const awards = useRef(me.awards),
    wasAdmin = useRef(admin),
    oldRooms = useRef(d.rooms);
  const [effect, animate] = useState<{ text: string; n: number }>();
  useEffect(() => {
    const t = setInterval(() => tick(new Date()), 10000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (wasAdmin.current && !admin) {
      close();
      notify("Quyền Chủ thầu của bạn đã được thu hồi.");
    }
    wasAdmin.current = admin;
    const added = me.awards.filter((a) => !awards.current.includes(a));
    if (added.length)
      notify("Bằng khen · " + added.map((a) => badges[a]?.[0]).join(", "));
    awards.current = me.awards;
    if (
      sheet.id &&
      ((!item && !plan && !member && !memory && !editList) ||
        (sheet.name === "Nghiệm thu" &&
          sheet.text &&
          !plan?.steps.some((s) => s.id === sheet.text)))
    ) {
      close();
      notify("Nội dung đã bị xóa. Thay đổi chưa lưu đã bị hủy.");
    }
    if (listId && !list) {
      go(1);
      notify("Hạng mục đã bị xóa.");
    }
    for (const r of d.rooms) {
      const last = oldRooms.current.find((x) => x.id === r.id);
      if (r.results.length > (last?.results.length || 0)) {
        const title = items.find((i) => i.id === r.results.at(-1))?.title;
        if (title)
          animate({
            text: (r.kind === "draw" ? "Bốc thăm · " : "Đã khớp · ") + title,
            n: r.kind === "draw" ? r.effect : 5,
          });
      }
    }
    oldRooms.current = d.rooms;
  }, [d]);
  useEffect(() => {
    if (!effect) return;
    const t = setTimeout(() => animate(undefined), 3200);
    return () => clearTimeout(t);
  }, [effect]);

  useEffect(() => {
    if (sheet.name && sync.message && !sync.message.startsWith("Bằng khen"))
      error(sync.message);
  }, [sync.message]);
  const alertFx = effect && (
    <div className="result" key={effect.text} role="status">
      <span className={"fx fx" + effect.n}>
        <Ghost size={62} item={effects[effect.n] || "heart"} />
      </span>
      {effect.text}
    </div>
  );
  const prefs = (key: string, value: Record<string, unknown>) =>
    run("prefs", { key, value: { ...d.prefs[key], ...value } });
  const manage = (l: List) => modal("Quản lý hạng mục", l.id);
  const linkedCount = (l: List) =>
    plans.filter((p) =>
      p.items.some((id) => items.find((i) => i.id === id)?.list === l.id),
    ).length;
  const liveRooms = d.rooms.filter(
    (r) =>
      !r.hidden &&
      (r.kind === "match" || Date.parse(r.updated) > now.getTime() - 1800000),
  ).length;
  const roomButton = (
    <button className="chip" onClick={() => modal("Chọn hoạt động")}>
      <Dices size={19} />
      Match & Bốc thăm {liveRooms > 0 && <small>{liveRooms} phiên</small>}
    </button>
  );
  const listCard = (l: List) => {
    const rows = items.filter((i) => i.list === l.id);
    return (
      <article key={l.id} className="listRow row">
        <button className="row grow text-left" onClick={() => go(1, l.id)}>
          <span
            className={"tile " + l.kind}
            style={{ background: l.tint || undefined }}
          >
            <CategoryIcon kind={l.kind} icon={l.icon} />
          </span>
          <span className="grow">
            <strong>
              {d.prefs[l.id]?.pin && <Ghost item="pin" size={22} />}
              {l.title}
            </strong>
            <small className="block">
              {rows.length} mục · Đã làm{" "}
              {rows.filter((i) => completed(i.id)).length}
            </small>
          </span>
        </button>
        <button
          className="dots"
          aria-label={"Quản lý " + l.title}
          onClick={() => manage(l)}
        >
          •••
        </button>
      </article>
    );
  };
  const names: Record<string, string> = {
    film: "phim",
    food: "quán ăn",
    place: "địa điểm",
    game: "game",
    book: "sách",
    music: "bài hát",
    other: "mục",
  };
  const navButtons = nav.map((v, i) => {
    const Icon = icons[i];
    return (
      <button
        key={v}
        className={screen === i ? "current" : ""}
        onClick={() => go(i)}
      >
        <Icon size={18} />
        {v}
      </button>
    );
  });
  const overview = (
    <>
      <div className="head wrap">
        <h2>Hạng mục hiện tại ({active.length})</h2>
        <button className="primary" onClick={() => modal("Tạo hạng mục")}>
          <Plus />
          Tạo hạng mục
        </button>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {active.map(listCard)}
      </div>
      <details>
        <summary>Đã lưu trữ ({lists.length - active.length})</summary>
        <div className="grid gap-4 mt-3 sm:grid-cols-2">
          {lists.filter((l) => l.archived).map(listCard)}
        </div>
      </details>
    </>
  );

  async function save(a: string, p: Record<string, unknown> = {}) {
    error("");
    const r = await run(a, p);
    if (r) {
      close();
      if (a === "look" || a === "removeOutfit")
        notify(
          a === "removeOutfit"
            ? "Đã xóa bộ đồ"
            : p.slot
              ? "Đã lưu bộ " + p.slot
              : "Đã lưu trang phục",
        );
    }
  }
  function form(
    a: string,
    fields: ReactNode,
    prepare?: (f: FormData) => Record<string, unknown>,
    button = "Lưu",
  ) {
    return (
      <form
        onSubmit={(e: FormEvent<HTMLFormElement>) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          try {
            void save(a, prepare ? prepare(f) : Object.fromEntries(f));
          } catch (e) {
            error((e as Error).message);
          }
        }}
      >
        {fields}
        <button disabled={busy} className="primary w-full">
          {button}
        </button>
      </form>
    );
  }
  function ticket(p: Plan) {
    return (
      <button
        key={p.id}
        className="ticket row"
        onClick={() => modal("Chi tiết công trình", p.id)}
      >
        <div className="stub">
          <Pixel
            kind={
              p.items.some(
                (id) =>
                  lists.find(
                    (l) => l.id === items.find((i) => i.id === id)?.list,
                  )?.kind === "film",
              )
                ? "popcorn"
                : "place"
            }
          />
        </div>
        <div className="grow text-left">
          <h3>{p.title}</h3>
          {p.steps.length > 0 && (
            <div className="ticketProgress">
              {
                p.steps.filter((s) => memories.some((m) => m.step_id === s.id))
                  .length
              }
              /{p.steps.length} hoạt động đã xong
            </div>
          )}
          {[mine, ...members.filter((m) => m !== mine)].slice(0, 2).map(
            (m) =>
              m && (
                <div key={m.person} className="schedule">
                  <b>{m.name}</b> {day(p.at_time, m.zone)} ·{" "}
                  {clock(p.at_time, m.zone)}
                </div>
              ),
          )}
          {members.length > 2 && (
            <small>+{members.length - 2} thành viên</small>
          )}
        </div>
        <ChevronRight />
      </button>
    );
  }
  const section = (title: string, n: number) => (
    <div className="head">
      <h2>{title}</h2>
      <button className="more" onClick={() => go(n)}>
        {n === 1 ? "Xem hạng mục" : "Xem lịch"} <ChevronRight size={16} />
      </button>
    </div>
  );
  const create = (title: string, action: () => void) => (
    <button className="empty" onClick={action}>
      <Plus size={18} />
      {title}
    </button>
  );
  return (
    <>
      <header>
        <div className="bar">
          {project && (
            <button
              className="hamb"
              aria-label="Menu"
              onClick={() => modal("Menu")}
            >
              <Menu />
            </button>
          )}
          <button className="logo" onClick={() => go(0)}>
            <Ghost size={54} />
            Dự án ma
          </button>
          <button className="project switcher" onClick={openProject}>
            <span>{project?.title || "Chọn dự án"}</span>
            <ChevronDown size={16} />
          </button>
          <div className="row tools">
            {project && (
              <button
                className="memberLine"
                aria-label="Đội thi công"
                onClick={() => modal("Đội thi công")}
              >
                <Users size={18} />
                {members.length}{" "}
                <span className={sync.online ? "ok" : "wait"}>
                  {sync.online ? "Đã đồng bộ" : "Đang kết nối"}
                </span>
              </button>
            )}
            <button aria-label="Cài đặt" onClick={() => modal("Cài đặt")}>
              <Settings />
            </button>
            <button
              className="profile"
              onClick={() => modal("Hồ sơ cá nhân")}
              aria-label="Hồ sơ cá nhân"
            >
              <Ghost {...mine} size={36} />
            </button>
          </div>
        </div>
        {project && <nav>{navButtons}</nav>}
      </header>
      <main>
        {demo && (
          <div className="demo">
            <span className="dot" />
            Bản thử cục bộ ·{" "}
            <select
              aria-label="Tài khoản mẫu"
              value={actor}
              onChange={(e) => {
                sessionStorage.actor = e.target.value;
                location.reload();
              }}
            >
              {localNames.map((x, i) => (
                <option value={i + 1} key={x}>
                  {x}
                </option>
              ))}
            </select>
          </div>
        )}

        {!project ? (
          <div className="welcome pane">
            <Ghost size={88} />
            <h1>Chọn dự án</h1>
            {d.projects.map((p) => (
              <button
                key={p.id}
                className="chip"
                onClick={() => switchTo(p.id)}
              >
                {p.title} <ChevronRight />
              </button>
            ))}
            <button className="primary" onClick={() => modal("Tạo dự án")}>
              Tạo dự án
            </button>
            <button className="chip" onClick={openProject}>
              Tham gia bằng link
            </button>
          </div>
        ) : (
          <>
            <div className="head wrap pageTitle">
              <h1>{screen === 1 && list ? list.title : nav[screen]}</h1>
              {(screen === 0 || screen === 1) && (
                <div className="row wrap homeActions">
                  {roomButton}
                  {screen === 0 && (
                    <button className="primary" onClick={() => createPlan()}>
                      <CalendarPlus size={18} /> Tạo lịch
                    </button>
                  )}
                </div>
              )}
              {screen === 2 && (
                <button className="primary" onClick={() => createPlan()}>
                  <Plus />
                  Tạo công trình
                </button>
              )}
            </div>
            <p className="tabHelp">
              {screen === 1 && list
                ? list.archived
                  ? "Hạng mục đã lưu trữ. Khôi phục để thêm mục hoặc lên lịch mới."
                  : "Chọn một mục để lên lịch hoặc nghiệm thu ngay. Mỗi lần hoàn thành được lưu riêng trong Nhật ký."
                : tabHelp[screen]}
            </p>
            {screen === 0 &&
              !memories.length &&
              (!lists.length || !items.length || !plans.length) && (
                <div className="row wrap checklist">
                  {admin && members.length === 1 && (
                    <button
                      className="chip"
                      onClick={() => modal("Đội thi công")}
                    >
                      Mời thành viên
                    </button>
                  )}
                  {active.length > 0 && !items.length && (
                    <button
                      className="chip"
                      onClick={() => go(1, active[0].id)}
                    >
                      Thêm hoạt động đầu tiên
                    </button>
                  )}
                </div>
              )}
            {screen === 0 && (
              <div className={town ? "home townOpen" : "home"}>
                <div className="land">
                  <div className="tabs">
                    <button
                      className={!town ? "sel" : ""}
                      onClick={() => viewTown(false)}
                    >
                      Bản đồ
                    </button>
                    <button
                      className={town ? "sel" : ""}
                      onClick={() => viewTown(true)}
                    >
                      Thành phố
                    </button>
                  </div>
                  {town ? (
                    <Suspense fallback={<p>Đang tải thành phố…</p>}>
                      <Town d={d} />
                    </Suspense>
                  ) : (
                    <Suspense fallback={<div className="scene pane" />}>
                      <Scene
                        key={d.project!.id}
                        data={d}
                        cities={cities}
                        now={now}
                        pick={(m) => modal("Thông tin thành viên", m.person)}
                      />
                    </Suspense>
                  )}
                </div>
                <div className="stack">
                  {section("Lịch sắp tới", 2)}
                  {upcoming.length ? (
                    upcoming.slice(0, 2).map(ticket)
                  ) : (
                    <button className="panel head" onClick={() => createPlan()}>
                      <CalendarDays />{" "}
                      <span className="grow text-left">Tạo lịch hẹn</span>{" "}
                      <ChevronRight />
                    </button>
                  )}
                  {section("Hạng mục", 1)}
                  {active.length ? (
                    active.slice(0, 4).map(listCard)
                  ) : (
                    <button
                      className="panel head"
                      onClick={() => modal("Tạo hạng mục")}
                    >
                      <ListChecks />{" "}
                      <span className="grow text-left">
                        Tạo hạng mục đầu tiên
                      </span>{" "}
                      <ChevronRight />
                    </button>
                  )}
                  {!upcoming.length && active.length < 3 && (
                    <>
                      <div className="head">
                        <h2>Đội thi công</h2>
                        <button
                          className="more"
                          onClick={() => modal("Đội thi công")}
                        >
                          Thành viên & lời mời <ChevronRight />
                        </button>
                      </div>
                      <div className="crew">
                        {members.slice(0, 6).map((m) => (
                          <button
                            key={m.person}
                            className="panel row"
                            onClick={() =>
                              modal("Thông tin thành viên", m.person)
                            }
                          >
                            <Ghost {...m} size={54} />
                            <span>
                              {m.name}
                              <small className="block">
                                {m.city || m.zone}
                              </small>
                            </span>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
            {screen === 1 && (
              <div className="stack">
                {list ? (
                  <>
                    <div className="head wrap">
                      <button className="chip" onClick={() => go(1)}>
                        <ArrowLeft />
                        Hạng mục
                      </button>
                      <button className="chip" onClick={() => manage(list)}>
                        ••• Quản lý
                      </button>
                      {!list.archived && (
                        <button
                          className="primary"
                          onClick={() => modal("Thêm mục")}
                        >
                          <Plus />
                          Thêm {names[list.kind]}
                        </button>
                      )}
                    </div>
                    <Items
                      key={list.id}
                      {...{ list, d, sync, modal, finish }}
                    />
                  </>
                ) : (
                  overview
                )}
              </div>
            )}
            {screen === 2 && (
              <div className="stack">
                <div className="tabs">
                  <button
                    className={!calendar ? "sel" : ""}
                    onClick={() => viewCalendar(false)}
                  >
                    Danh sách
                  </button>
                  <button
                    className={calendar ? "sel" : ""}
                    onClick={() => viewCalendar(true)}
                  >
                    Lịch tháng
                  </button>
                </div>
                {calendar ? (
                  <Suspense fallback={<p>Đang tải lịch…</p>}>
                    <Calendar plans={current} zone={me.zone} ticket={ticket} />
                  </Suspense>
                ) : (
                  <>
                    <div className="planGrid">{upcoming.map(ticket)}</div>
                    {!upcoming.length && <p>Chưa có lịch sắp tới.</p>}
                    {current.length > upcoming.length && (
                      <>
                        <h2>Lịch đã qua · Chưa nghiệm thu</h2>
                        <div className="planGrid">
                          {current
                            .filter((p) => !upcoming.includes(p))
                            .reverse()
                            .map(ticket)}
                        </div>
                      </>
                    )}
                  </>
                )}
                <button className="chip" onClick={() => go(3)}>
                  Hồ sơ nghiệm thu <ChevronRight />
                </button>
              </div>
            )}
            {screen === 3 && <Records d={d} open={modal} />}
            {screen === 4 && mine && (
              <Closet
                key={JSON.stringify([
                  mine.color,
                  mine.hat,
                  mine.gear,
                  mine.glasses,
                  mine.tool,
                  mine.vest,
                ])}
                {...{ mine, d, busy, save }}
              />
            )}
          </>
        )}
      </main>
      {!sheet.name && alertFx}
      {sheet.name && (
        <Modal
          key={sheet.name + sheet.id}
          name={sheet.name}
          back={
            trail.current.length
              ? () => {
                  error("");
                  show(trail.current.pop()!);
                }
              : undefined
          }
          close={close}
        >
          {alertFx}
          {sheet.name === "Menu" && (
            <div className="stack drawer">
              {navButtons}
              <button onClick={() => modal("Đội thi công")}>
                <Users />
                Thành viên & lời mời
              </button>
            </div>
          )}
          {sheet.name === "Chọn hoạt động" && (
            <Suspense fallback={<p>Đang mở phiên…</p>}>
              <Rooms
                d={d}
                sync={sync}
                initial={list?.archived ? undefined : list?.id}
                open={modal}
              />
            </Suspense>
          )}
          {sheet.name === "Phá dỡ dự án" && project && admin && (
            <>
              <h3>{project.title}</h3>
              <p>
                Xóa vĩnh viễn {lists.length} hạng mục, {items.length} mục,{" "}
                {plans.length} công trình, {memories.length} hồ sơ và thành phố
                của dự án. Thành phố cá nhân và trang phục đã lưu vẫn được giữ.
                Tất cả {members.length} thành viên sẽ mất quyền truy cập.
              </p>
              <strong>Không thể hoàn tác.</strong>
              <Hold
                disabled={busy}
                fire={() => save("demolish", { confirm: project.id })}
              />
              <button className="chip" onClick={close}>
                Hủy
              </button>
            </>
          )}
          {sheet.name === "Quản lý hạng mục" && editList && (
            <>
              <h3>{editList.title}</h3>
              <button
                className="chip"
                onClick={() => modal("Chỉnh sửa hạng mục", editList.id)}
              >
                Chỉnh sửa
              </button>
              <button
                className="chip"
                onClick={async () => {
                  await prefs(editList.id, { pin: !d.prefs[editList.id]?.pin });
                  close();
                }}
              >
                {d.prefs[editList.id]?.pin ? "Bỏ ghim" : "Ghim lên đầu"}
              </button>
              <button
                className="chip"
                onClick={() =>
                  save("archive", {
                    id: editList.id,
                    archived: !editList.archived,
                  })
                }
              >
                {editList.archived ? "Khôi phục" : "Lưu trữ"}
              </button>
              {admin && (
                <button
                  className="danger"
                  onClick={() =>
                    confirmIt(
                      "deleteList",
                      "Xóa toàn bộ “" +
                        editList.title +
                        "” và gỡ các mục khỏi " +
                        linkedCount(editList) +
                        " công trình? Hồ sơ nghiệm thu vẫn được giữ.",
                      { id: editList.id, count: linkedCount(editList) },
                    )
                  }
                >
                  Xóa hạng mục
                </button>
              )}
            </>
          )}
          {["Tạo hạng mục", "Chỉnh sửa hạng mục"].includes(sheet.name) && (
            <ListEditor l={editList} save={save} busy={busy} />
          )}
          {plan && editing.length > 0 && (
            <p className="summaryLine">
              {editing.map((m) => m.name).join(", ")} đang sửa công trình này.
              Bản lưu sau cùng sẽ được dùng.
            </p>
          )}
          {["Tạo công trình", "Sửa công trình"].includes(sheet.name) && (
            <Schedule {...{ d, plan, start: item?.id, busy, save }} />
          )}
          {sheet.name === "Thêm vào công trình" && item && (
            <>
              <button className="primary" onClick={() => createPlan(item.id)}>
                Tạo công trình mới
              </button>
              <Suspense fallback={<p>Đang tải công trình…</p>}>
                <AttachPlans
                  plans={current}
                  item={item}
                  zone={me.zone}
                  save={save}
                  busy={busy}
                />
              </Suspense>
            </>
          )}
          {sheet.name === "Chi tiết công trình" && plan && (
            <>
              <h3>{plan.title}</h3>
              {members.map((m) => (
                <div className="head" key={m.person}>
                  <b>{m.name}</b>
                  {day(plan.at_time, m.zone)} · {clock(plan.at_time, m.zone)}
                </div>
              ))}
              {plan.place && (
                <p>
                  <Ghost item="pin" size={24} /> {plan.place}
                </p>
              )}
              {plan.note && <p>{plan.note}</p>}
              {plan.steps.map((s) => {
                const done = memories.some((m) => m.step_id === s.id);
                return (
                  <div className="panel stack" key={s.id}>
                    <strong>{titleOf(d, s)}</strong>
                    {s.scheduled &&
                      members.map((m) => (
                        <small key={m.person}>
                          {m.name} · {day(s.scheduled!, m.zone)}{" "}
                          {clock(s.scheduled!, m.zone)}
                        </small>
                      ))}
                    {Object.entries(
                      items.find((i) => i.id === s.item)?.details || {},
                    )
                      .filter(([, v]) => v)
                      .map(([key, v]) => (
                        <p key={key}>
                          <b>{key}</b> ·
                          {/^https?:\/\//.test(v) ? (
                            <a href={v} target="_blank" rel="noreferrer">
                              {v}
                            </a>
                          ) : (
                            v
                          )}
                        </p>
                      ))}
                    {done
                      ? "✓ Đã nghiệm thu"
                      : !plan.closed && (
                          <button
                            className="chip"
                            onClick={() =>
                              show({
                                name: "Nghiệm thu",
                                id: plan.id,
                                text: s.id,
                              })
                            }
                          >
                            Nghiệm thu mục này
                          </button>
                        )}
                  </div>
                );
              })}
              {!plan.closed && (
                <div className="planActions">
                  <button className="primary" onClick={() => finish(plan.id)}>
                    <Check /> Nghiệm thu công trình
                  </button>
                  <button
                    className="chip"
                    onClick={() => modal("Sửa công trình", plan.id)}
                  >
                    <Pencil /> Sửa công trình
                  </button>
                  {admin && (
                    <button
                      className="danger"
                      onClick={() =>
                        confirmIt(
                          "deletePlan",
                          "Xóa công trình? Nhật ký vẫn được giữ.",
                          { id: plan.id },
                        )
                      }
                    >
                      <Trash2 /> Xóa công trình
                    </button>
                  )}
                </div>
              )}
            </>
          )}
          {sheet.name === "Nghiệm thu" &&
            (plan?.steps.length ? (
              <ClosePlan
                plan={plan}
                {...{ d, busy, save }}
                single={sheet.text}
              />
            ) : (
              sheet.id && (
                <Suspense fallback={<p>Đang tải…</p>}>
                  <Direct {...{ d, id: sheet.id, save, busy }} />
                </Suspense>
              )
            ))}
          {sheet.name === "Đánh giá" &&
            memory &&
            form(
              "review",
              <>
                <b>{memory.title}</b>
                <label>
                  Chấm sao
                  <select name="stars" defaultValue={review?.stars || ""}>
                    <option value="">Bỏ qua</option>
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {"★".repeat(n)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Nhận xét
                  <textarea
                    name="body"
                    maxLength={1200}
                    defaultValue={review?.body}
                  />
                </label>
              </>,
              (f) => ({ ...Object.fromEntries(f), id: memory.id }),
            )}

          {sheet.name === "Xác nhận" && (
            <>
              <p>{sheet.text}</p>
              <div className="row">
                <button className="chip" onClick={close}>
                  Hủy
                </button>
                <button
                  disabled={busy}
                  className="danger"
                  onClick={() => save(sheet.action!, sheet.payload)}
                >
                  Xác nhận
                </button>
              </div>
            </>
          )}
          {sheet.name === "Dự án" && (
            <>
              {d.projects.map((p) => (
                <button
                  key={p.id}
                  className="row listRow"
                  onClick={() => {
                    go(0);
                    void switchTo(p.id);
                  }}
                >
                  {p.title}
                  {p.id === project?.id && <Check />}
                </button>
              ))}
              {create("Tạo dự án", () => modal("Tạo dự án"))}
              {form(
                "join",
                <Field name="invite" label="Dán link mời" required />,
                (f) => {
                  const v = String(f.get("invite"));
                  return { id: v.split("join=").at(-1)?.split("&")[0] };
                },
                "Tham gia",
              )}
            </>
          )}
          {sheet.name === "Tạo dự án" &&
            form(
              "create",
              <Field label="Tên dự án" required placeholder="Tên dự án" />,
              undefined,
              "Tạo dự án",
            )}
          {sheet.name === "Cài đặt" && (
            <>
              <button className="chip" onClick={openProject}>
                Đổi hoặc tạo dự án
              </button>
              {project && (
                <>
                  <button
                    className="chip"
                    onClick={() => modal("Đội thi công")}
                  >
                    <Users />
                    Thành viên & lời mời
                  </button>
                  {admin &&
                    form(
                      "settings",
                      <>
                        <Field
                          label="Tên dự án"
                          value={project.title}
                          required
                        />
                        <Field
                          type="date"
                          name="date"
                          label="Ngày kỷ niệm"
                          value={project.anniversary}
                          required
                        />
                      </>,
                    )}

                  {members.length > 1 && (
                    <button
                      className="danger"
                      onClick={() => modal("Rời dự án")}
                    >
                      Rời dự án
                    </button>
                  )}
                  {admin && (
                    <button
                      className="danger"
                      onClick={() => modal("Phá dỡ dự án")}
                    >
                      Phá dỡ dự án
                    </button>
                  )}
                </>
              )}
            </>
          )}
          {sheet.name === "Rời dự án" &&
            members.length > 1 &&
            form(
              "leave",
              <>
                {admin && !members.some((m) => m.admin && m !== mine) ? (
                  <label>
                    Chủ thầu mới
                    <select name="id" required>
                      {members
                        .filter((m) => m !== mine)
                        .map((m) => (
                          <option value={m.person} key={m.person}>
                            {m.name}
                          </option>
                        ))}
                    </select>
                  </label>
                ) : (
                  <p>
                    Bạn sẽ mất quyền truy cập dự án này. Các phiên Match và Bốc
                    thăm của bạn sẽ kết thúc cho cả nhóm.
                  </p>
                )}
              </>,
              undefined,
              "Xác nhận rời dự án",
            )}
          {sheet.name === "Hồ sơ cá nhân" && (
            <>
              {sync.email && (
                <div className="accountEmail">
                  <small>Đang đăng nhập bằng</small>
                  <strong>{sync.email}</strong>
                </div>
              )}
              {form(
                "profile",
                <>
                  <Field label="Biệt danh" required value={me.name} />
                  <Location {...{ me, mine, cities }} />
                  <label>
                    Sinh nhật · không bắt buộc
                    <input
                      name="birthday"
                      pattern="(0[1-9]|[12][0-9]|3[01])/(0[1-9]|1[0-2])"
                      placeholder="Ngày/tháng · 25/12"
                      defaultValue={me.birthday?.split("-").reverse().join("/")}
                    />
                  </label>
                </>,
                (f) => {
                  const birthday = String(f.get("birthday"))
                    .split("/")
                    .reverse()
                    .join("-");
                  if (
                    birthday &&
                    isoDay("2000-" + birthday, "UTC") !== "2000-" + birthday
                  )
                    throw Error("Ngày sinh không hợp lệ");
                  if (String(f.get("cityQuery") || "").trim())
                    throw Error(
                      "Chọn thành phố trong kết quả hoặc xóa từ khóa",
                    );
                  return {
                    ...Object.fromEntries(f),
                    birthday,
                    hideCity: f.has("hideCity"),
                  };
                },
              )}
              <a
                className="privacyLink"
                href="/privacy.html"
                target="_blank"
                rel="noreferrer"
              >
                Chính sách quyền riêng tư
              </a>
              {db && (
                <Suspense fallback={null}>
                  <Account email={sync.email} userId={me.id} />
                </Suspense>
              )}
            </>
          )}
          {sheet.name === "Đội thi công" && (
            <>
              {members.map((m) => (
                <div className="row wrap" key={m.person}>
                  <Ghost {...m} size={38} />
                  <strong className="grow">
                    {m.name} {m.admin && <small>★ Chủ thầu</small>}
                  </strong>
                  {admin && m !== mine && (
                    <>
                      <button
                        className="chip"
                        onClick={() =>
                          confirmIt(
                            "role",
                            (m.admin
                              ? "Thu hồi quyền Chủ thầu của "
                              : "Cấp quyền Chủ thầu cho ") +
                              m.name +
                              "?",
                            { person: m.person, admin: !m.admin },
                          )
                        }
                      >
                        {m.admin ? "Thu quyền Chủ thầu" : "Cấp quyền Chủ thầu"}
                      </button>
                      <button
                        className="danger"
                        onClick={() =>
                          confirmIt(
                            "kick",
                            "Loại " +
                              m.name +
                              " và thu hồi tất cả link mời cũ? Những phiên Match và Bốc thăm có người này cũng sẽ kết thúc.",
                            { person: m.person },
                          )
                        }
                      >
                        Loại khỏi dự án
                      </button>
                    </>
                  )}
                </div>
              ))}
              {admin && (
                <>
                  <button
                    className="primary"
                    disabled={busy}
                    onClick={async () => {
                      const r = await run("invite");
                      if (r) share(r.token);
                    }}
                  >
                    <Link2 />
                    Tạo link mời 7 ngày
                  </button>
                  {demo && (
                    <small>
                      Link thử nghiệm chỉ dùng được trong trình duyệt trên máy
                      này. Chọn tài khoản mẫu khác trước khi mở link.
                    </small>
                  )}
                  {d.invites.map((t) => (
                    <div key={t.token}>
                      <small>
                        Hết hạn{" "}
                        {new Date(t.expires).toLocaleDateString("vi-VN")}
                      </small>
                      <div className="row">
                        <input
                          readOnly
                          aria-label="Link mời"
                          onFocus={(e) => e.target.select()}
                          value={link(t.token)}
                        />
                        <button
                          aria-label="Sao chép"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(
                                link(t.token),
                              );
                              share("copied" + t.token);
                            } catch {
                              error("Chọn link và sao chép thủ công");
                            }
                          }}
                        >
                          <Copy />
                        </button>
                        <button
                          aria-label="Thu hồi"
                          onClick={() => save("revoke", { id: t.token })}
                        >
                          <Trash2 />
                        </button>
                      </div>
                      <small>
                        {token === "copied" + t.token
                          ? "Đã sao chép"
                          : token === t.token
                            ? "Vừa tạo"
                            : ""}
                      </small>
                    </div>
                  ))}
                </>
              )}
            </>
          )}
          {sheet.name === "Thông tin thành viên" && member && (
            <div className="stack items-center">
              <Ghost {...member} size={110} />
              <h2>{member.name}</h2>
              <p>
                {day(now, member.zone)} · {clock(now, member.zone)}
              </p>
              <b>{member.city || "Chưa chia sẻ thành phố"}</b>
              {mine && member !== mine && (
                <span>{offsetLabel(now, member.zone, mine.zone)}</span>
              )}
              {member === mine ? (
                <button
                  className="primary"
                  onClick={() => modal("Hồ sơ cá nhân")}
                >
                  Sửa hồ sơ
                </button>
              ) : member.city && mine?.city ? (
                <p>≈ {distance(cities[mine.city], cities[member.city])}</p>
              ) : null}
            </div>
          )}
          {["Thêm mục", "Sửa mục"].includes(sheet.name) &&
            list &&
            (!sheet.id || item) &&
            form(
              "item",
              <>
                <Field label="Tên" value={item?.title} required />
                {[...types[list.kind].slice(2), "Ghi chú"].map((k) => (
                  <Field key={k} label={k} name={k} value={item?.details[k]} />
                ))}
              </>,
              (f) => {
                const title = f.get("title");
                f.delete("title");
                return {
                  list: list.id,
                  id: item?.id,
                  title,
                  details: Object.fromEntries(f),
                };
              },
            )}
          {sheet.name === "Chi tiết" && item && (
            <>
              <h3>{item.title}</h3>
              {Object.entries(item.details)
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k}>
                    <strong>{k}</strong>
                    <p>
                      {/^https?:\/\//.test(v) ? (
                        <a href={v} target="_blank" rel="noreferrer">
                          {v}
                        </a>
                      ) : (
                        v
                      )}
                    </p>
                  </div>
                ))}
              {current.some((p) => p.items.includes(item.id)) && (
                <>
                  <b>Công trình liên quan</b>
                  {current
                    .filter((p) => p.items.includes(item.id))
                    .map((p) => (
                      <button
                        key={p.id}
                        className="chip"
                        onClick={() => modal("Chi tiết công trình", p.id)}
                      >
                        {p.title} · {day(p.at_time, me.zone)} ·{" "}
                        {clock(p.at_time, me.zone)}
                      </button>
                    ))}
                </>
              )}
              <div className="planActions itemActions">
                <button className="primary" onClick={() => finish(item.id)}>
                  <Check />
                  {completed(item.id)
                    ? "+1 lần hoàn thành thi công"
                    : "Nghiệm thu"}
                </button>
                {!list?.archived && (
                  <button
                    className="chip"
                    onClick={() => modal("Thêm vào công trình", item.id)}
                  >
                    <CalendarPlus /> Thêm vào công trình
                  </button>
                )}

                <button
                  className="chip"
                  onClick={() => modal("Sửa mục", item.id)}
                >
                  <Pencil /> Sửa
                </button>
                <button
                  className="danger"
                  onClick={() => {
                    const linked = plans.filter((p) =>
                      p.items.includes(item.id),
                    );
                    confirmIt(
                      "deleteItem",
                      "Xóa “" +
                        item.title +
                        "” và gỡ khỏi " +
                        linked.length +
                        " công trình" +
                        (linked.length
                          ? " (" + linked.map((p) => p.title).join(", ") + ")"
                          : "") +
                        "? Hồ sơ nghiệm thu vẫn được giữ.",
                      { id: item.id, count: linked.length },
                    );
                  }}
                >
                  <Trash2 /> Xóa mục
                </button>
              </div>
            </>
          )}
          {err && (
            <p className="error" role="alert">
              {err}
            </p>
          )}
        </Modal>
      )}
    </>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js");
function Items({
  list,
  d,
  sync,
  modal,
  finish,
}: {
  list: List;
  d: Snapshot;
  sync: ReturnType<typeof useSync>;
  modal: (name: string, id: string) => void;
  finish: (id: string) => void;
}) {
  const pref = d.prefs[list.id] || {};
  const [query, search] = useState(pref.query || ""),
    [filter, set] = useState(pref.filter || "all");
  const dirty = useRef(false);
  useEffect(() => {
    if (!dirty.current) {
      search(pref.query || "");
      set(pref.filter || "all");
    }
  }, [pref.query, pref.filter]);
  useEffect(() => {
    if (!dirty.current || sync.busy) return;
    const t = setTimeout(async () => {
      dirty.current = false;
      await sync.run("prefs", {
        key: list.id,
        value: { ...pref, query, filter },
      });
    }, 400);
    return () => clearTimeout(t);
  }, [query, filter, sync.busy]);
  const rows = d.items.filter(
    (i) =>
      i.list === list.id &&
      i.title.toLowerCase().includes(query.toLowerCase()) &&
      (filter === "all" ||
        d.memories.some((m) => m.source === i.id) === (filter === "done")),
  );
  return (
    <>
      <div className="row wrap">
        <input
          className="grow"
          placeholder="Tìm hoạt động"
          maxLength={120}
          value={query}
          onChange={(e) => {
            dirty.current = true;
            search(e.target.value);
          }}
        />
        <select
          value={filter}
          onChange={(e) => {
            dirty.current = true;
            set(e.target.value);
          }}
          aria-label="Lọc"
        >
          <option value="all">Tất cả</option>
          <option value="todo">Chưa làm</option>
          <option value="done">Đã làm</option>
        </select>
      </div>
      {!rows.length && <p>Chưa có mục phù hợp.</p>}
      <div className="planGrid">
        {rows.map((i) => {
          const linked = d.plans.filter(
            (p) => !p.closed && p.items.includes(i.id),
          ).length;
          const history = d.memories.filter((m) => m.source === i.id),
            stars = history
              .flatMap((m) => m.reviews)
              .map((r) => r.stars || 0)
              .filter(Boolean);
          return (
            <article className="panel row wrap" key={i.id}>
              <button
                className="grow text-left"
                onClick={() => modal("Chi tiết", i.id)}
              >
                <b>{i.title}</b>
                {linked > 0 && (
                  <small className="linked">Đã lên lịch · {linked}</small>
                )}
                <small className="block">
                  {history.length
                    ? "Đã làm " + history.length + " lần"
                    : "Chưa thực hiện"}{" "}
                  {stars.length
                    ? " · ★ " +
                      (stars.reduce((a, b) => a + b) / stars.length).toFixed(1)
                    : ""}
                </small>
              </button>
              {!list.archived && (
                <button
                  className="chip"
                  title="Lên lịch"
                  aria-label={"Lên lịch " + i.title}
                  onClick={() => modal("Thêm vào công trình", i.id)}
                >
                  <CalendarPlus size={18} />
                  <span className="mobileLabel">Lên lịch</span>
                </button>
              )}
              <button
                className="chip"
                title="Nghiệm thu"
                aria-label={"Nghiệm thu " + i.title}
                onClick={() => finish(i.id)}
              >
                <Check size={18} />
                <span className="mobileLabel">Xong</span>
              </button>
            </article>
          );
        })}
      </div>{" "}
    </>
  );
}
