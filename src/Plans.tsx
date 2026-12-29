import { useConfirm } from "./Confirm";
import { CategoryIcon } from "./Art";
import { useState, useRef } from "react";
import { Plus, X, ChevronUp, ChevronDown } from "lucide-react";
import {
  asInput,
  titleOf,
  clock,
  day,
  toUTC,
  types,
  type Step,
  type Plan,
  type Snapshot,
} from "./data";
import { People } from "./People";
export type Save = (
  action: string,
  p: Record<string, unknown>,
) => Promise<void>;
type Props = { d: Snapshot; save: Save; busy: boolean };
export function Schedule({
  d,
  plan,
  start,
  save,
  busy,
}: Props & { plan?: Plan; start?: string }) {
  const zone = d.me.zone;
  const original = useRef(JSON.stringify(plan));
  const originalTime = useRef(plan?.at_time);
  const changed = !!plan && original.current !== JSON.stringify(plan);
  const first = d.items.find((i) => i.id === start);
  const [title, setTitle] = useState(plan?.title || first?.title || ""),
    [auto, link] = useState(plan?.auto_item ?? first?.id ?? null);
  const [at, time] = useState(
    asInput(plan?.at_time || new Date(Date.now() + 3600000), zone),
  );
  const [steps, change] = useState<Step[]>(
    plan?.steps ?? (first ? [{ item: first.id }] : []),
  );
  const anchors = useRef(new Map<Step, string>());
  const [query, search] = useState(""),
    [error, warn] = useState(""),
    [choice, ask] = useState(false);
  const active = d.lists.filter((l) => !l.archived);
  const update = (i: number, obj: Step) =>
    change(
      steps.map((s, j) => {
        if (j !== i) return s;
        const next = { ...s, ...obj };
        if (next.scheduled)
          anchors.current.set(
            next,
            obj.scheduled
              ? at
              : anchors.current.get(s) ||
                  (originalTime.current
                    ? asInput(originalTime.current, zone)
                    : at),
          );
        return next;
      }),
    );
  const swap = (i: number, j: number) => {
    const copy = steps.slice();
    [copy[i], copy[j]] = [copy[j], copy[i]];
    change(copy);
  };
  const doneStep = (s: Step) =>
    s.id && d.memories.some((m) => m.step_id === s.id);
  const origin = (s: Step) =>
    anchors.current.get(s) ||
    (originalTime.current ? asInput(originalTime.current, zone) : at);
  const moved = (s: Step) =>
    new Date(
      Date.parse(s.scheduled!) +
        Date.parse(toUTC(at, zone)) -
        Date.parse(toUTC(origin(s), zone)),
    ).toISOString();
  const { ask: confirmOverwrite, box } = useConfirm();
  const edit = async (
    form: HTMLFormElement,
    move?: boolean,
    approved = false,
  ) => {
    try {
      const stamp = toUTC(at, zone);
      if (
        steps.some((s) => s.scheduled && origin(s) !== at && !doneStep(s)) &&
        move === undefined
      ) {
        ask(true);
        return;
      }
      if (changed && !approved) {
        confirmOverwrite({
          title: "Ghi đè lịch mới?",
          message:
            "Người khác vừa cập nhật công trình này. Nếu lưu, bản của bạn sẽ thay thế các thay đổi đó.",
          cancel: "Quay lại",
          accept: "Ghi đè",
          onAccept: () => void edit(form, move, true),
        });
        return;
      }
      await save("plan", {
        ...Object.fromEntries(new FormData(form)),
        id: plan?.id,
        title,
        at: stamp,
        auto_item: auto,
        steps: steps.map((s) => ({
          ...s,
          list: s.list || undefined,
          scheduled: s.scheduled
            ? move && !doneStep(s)
              ? moved(s)
              : s.scheduled
            : null,
        })),
      });
    } catch (e) {
      warn((e as Error).message);
    }
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const v = (e.nativeEvent as SubmitEvent).submitter?.getAttribute(
          "value",
        );
        void edit(e.currentTarget, v ? v === "move" : undefined);
      }}
    >
      {box}
      <label>
        {changed && (
          <p className="error">
            Lịch đã thay đổi trên thiết bị khác. Kiểm tra trước khi lưu.
          </p>
        )}
        Tên công trình
        <input
          required
          maxLength={120}
          value={title}
          onChange={(e) => {
            link(null);
            setTitle(e.target.value);
          }}
        />
      </label>
      <label>
        Ngày giờ · {zone}
        <input
          required
          type="datetime-local"
          value={at}
          onChange={(e) => {
            time(e.target.value);
            ask(false);
          }}
        />
      </label>
      <label>
        Địa điểm
        <input name="place" defaultValue={plan?.place || ""} />
      </label>
      <label>
        Ghi chú
        <textarea
          name="note"
          maxLength={1500}
          defaultValue={plan?.note || ""}
        />
      </label>
      <h3>Hoạt động · {steps.length}</h3>
      {steps.map((s, i) => {
        const done = s.id && d.memories.some((m) => m.step_id === s.id);
        return (
          <div key={s.id || s.item || i} className="panel stack">
            <div className="row">
              {s.item ? (
                <b className="grow">{titleOf(d, s)}</b>
              ) : (
                <input
                  required
                  className="grow w-0"
                  aria-label="Tên hoạt động"
                  placeholder="Tên hoạt động"
                  value={s.label || ""}
                  onChange={(e) => update(i, { label: e.target.value })}
                />
              )}
              {i > 0 && (
                <button
                  type="button"
                  aria-label="Lên"
                  onClick={() => swap(i, i - 1)}
                >
                  <ChevronUp />
                </button>
              )}
              {i < steps.length - 1 && (
                <button
                  type="button"
                  aria-label="Xuống"
                  onClick={() => swap(i, i + 1)}
                >
                  <ChevronDown />
                </button>
              )}
              {!done && (
                <button
                  type="button"
                  aria-label="Gỡ"
                  onClick={() => {
                    if (auto === s.item) link(null);
                    change(steps.filter((_, j) => j !== i));
                  }}
                >
                  <X />
                </button>
              )}
            </div>
            {!s.item && !done && (
              <label>
                Lưu vào hạng mục
                <select
                  value={s.list || ""}
                  onChange={(e) => update(i, { list: e.target.value })}
                >
                  <option value="">Chỉ dùng cho lịch này</option>
                  {active.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.title}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {done ? (
              <small>Đã nghiệm thu</small>
            ) : (
              <label>
                Giờ riêng · không bắt buộc
                <input
                  type="time"
                  value={
                    s.scheduled ? asInput(s.scheduled, zone).slice(11) : ""
                  }
                  onChange={(e) => {
                    try {
                      update(i, {
                        scheduled: e.target.value
                          ? toUTC(
                              (s.scheduled
                                ? asInput(s.scheduled, zone)
                                : at
                              ).slice(0, 10) +
                                "T" +
                                e.target.value,
                              zone,
                            )
                          : null,
                      });
                      warn("");
                    } catch {
                      warn("Giờ không hợp lệ");
                    }
                  }}
                />
              </label>
            )}
            {!done && s.scheduled && (
              <label>
                Ngày của hoạt động
                <input
                  type="date"
                  required
                  value={asInput(s.scheduled, zone).slice(0, 10)}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    try {
                      update(i, {
                        scheduled: toUTC(
                          e.target.value +
                            asInput(s.scheduled!, zone).slice(10),
                          zone,
                        ),
                      });
                      warn("");
                    } catch {
                      warn("Ngày giờ không hợp lệ");
                    }
                  }}
                />
              </label>
            )}
          </div>
        );
      })}
      <button
        type="button"
        className="chip"
        onClick={() => change([...steps, { label: "" }])}
      >
        <Plus />
        Nhập hoạt động
      </button>
      <details>
        <summary>Chọn từ hạng mục</summary>
        <input
          className="w-full my-2"
          placeholder="Tìm hoạt động"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <div className="options stack">
          {d.items
            .filter(
              (i) =>
                active.some((l) => l.id === i.list) &&
                !steps.some((s) => s.item === i.id) &&
                i.title.toLowerCase().includes(query.toLowerCase()),
            )
            .map((i) => (
              <button
                className="row text-left"
                type="button"
                key={i.id}
                onClick={() => {
                  change([...steps, { item: i.id }]);
                  if (!title.trim()) {
                    setTitle(i.title);
                    link(i.id);
                  }
                }}
              >
                <Plus size={16} />
                {i.title}
                <small>{active.find((l) => l.id === i.list)?.title}</small>
              </button>
            ))}
        </div>
      </details>
      {error && <p className="error">{error}</p>}
      {choice ? (
        <>
          <strong>Đổi cả giờ của các hoạt động?</strong>
          {steps
            .filter((s) => s.scheduled && !doneStep(s) && origin(s) !== at)
            .map((s, i) => (
              <p key={i}>
                {titleOf(d, s)} ·{" "}
                {asInput(s.scheduled!, zone).replace("T", " ")} →{" "}
                {asInput(moved(s), zone).replace("T", " ")}
              </p>
            ))}
          <button className="primary" disabled={busy} value="move">
            Dời toàn bộ lịch trình
          </button>
          <button className="chip" disabled={busy} value="keep">
            Giữ nguyên giờ từng hoạt động
          </button>
        </>
      ) : (
        <button disabled={busy} className="primary">
          Lưu công trình
        </button>
      )}
    </form>
  );
}
export function ClosePlan({
  d,
  plan,
  save,
  busy,
  single,
}: Props & { plan: Plan; single?: string }) {
  const [group, set] = useState(d.members.map((m) => m.person)),
    [choices, choose] = useState<
      Record<string, { status?: string; guests?: string[]; to?: string }>
    >({});
  const todo = plan.steps.filter(
    (s) =>
      (!single || single === s.id) &&
      !d.memories.some((m) => m.step_id === s.id),
  );
  const count = (v: string) =>
    todo.filter((s) => (choices[s.id!]?.status || "done") === v).length;
  const missing = todo.some((s) => {
    const c = choices[s.id!];
    return (!c?.status || c.status === "done") && !(c?.guests || group).length;
  });
  const others = d.plans.filter((p) => !p.closed && p.id !== plan.id);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save(single ? "stepDone" : "closePlan", {
          id: plan.id,
          entries: Object.fromEntries(
            plan.steps
              .filter((s) => !single || s.id === single)
              .map((s) => [
                s.id,
                { status: "done", guests: group, ...choices[s.id!] },
              ]),
          ),
        });
      }}
    >
      <strong>{plan.title}</strong>
      <p>Người tham gia {single ? "" : "mặc định"}</p>
      <People members={d.members} ids={group} set={set} />
      {todo.map((s) => {
        const key = s.id!,
          c = choices[key] || {},
          patch = (v: typeof c) =>
            choose({ ...choices, [key]: { ...c, ...v } });
        return (
          <div key={key} className="stack panel">
            <b>{titleOf(d, s)}</b>
            {!single && (
              <>
                <select
                  aria-label="Trạng thái"
                  value={c.status || "done"}
                  onChange={(e) => patch({ status: e.target.value })}
                >
                  <option value="done">Đã thực hiện</option>
                  <option value="skip">Bỏ qua</option>
                  {others.length > 0 && (
                    <option value="move">Chuyển công trình</option>
                  )}
                </select>
                {c.status === "move" ? (
                  <select
                    required
                    aria-label="Chuyển đến"
                    value={c.to || ""}
                    onChange={(e) => patch({ to: e.target.value })}
                  >
                    <option value="">Chọn công trình</option>
                    {others.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                ) : (
                  c.status !== "skip" && (
                    <details>
                      <summary>
                        {c.guests ? "Đã chọn riêng" : "Chọn riêng"} ·{" "}
                        {(c.guests || group).length} người
                      </summary>
                      <People
                        members={d.members}
                        ids={c.guests || group}
                        set={(guests) => patch({ guests })}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const { guests, ...rest } = c;
                          choose({ ...choices, [key]: rest });
                        }}
                      >
                        Dùng nhóm chung
                      </button>
                    </details>
                  )
                )}
              </>
            )}
          </div>
        );
      })}
      {!single && (
        <p className="summaryLine">
          Đóng công trình · {plan.steps.length - todo.length + count("done")}{" "}
          hoàn thành · {count("move")} chuyển lịch · {count("skip")} bỏ qua
        </p>
      )}
      {missing && (
        <p className="error">
          Chọn ít nhất một người cho mỗi hoạt động đã thực hiện.
        </p>
      )}
      <button className="primary" disabled={busy || missing}>
        Xác nhận nghiệm thu
      </button>
    </form>
  );
}
export function Records({
  d,
  open,
}: {
  d: Snapshot;
  open: (s: string, id: string) => void;
}) {
  const [log, set] = useState(true),
    [q, search] = useState(""),
    [stars, rate] = useState(0),
    [best, sort] = useState(false),
    [who, pick] = useState(""),
    [date, time] = useState(""),
    [kind, category] = useState("");
  const score = (m: Snapshot["memories"][number]) => {
    const values = m.reviews.map((r) => r.stars || 0).filter(Boolean);
    if (m.rating) values.push(m.rating / 2);
    return values.reduce((n, x) => n + x, 0) / (values.length || 1);
  };
  const filtered = d.memories.filter(
    (m) =>
      score(m) >= stars &&
      (!who || m.guests.some((g) => g.id === who)) &&
      (!date || asInput(m.created, d.me.zone).startsWith(date)) &&
      (!kind || kind === (m.category || types[m.kind]?.[1])) &&
      (m.title + " " + (m.note || "")).toLowerCase().includes(q.toLowerCase()),
  );
  if (best) filtered.sort((a, b) => score(b) - score(a));
  const reports = d.plans.filter((p) => p.closed);
  return (
    <div className="stack">
      <div className="row">
        <button
          className={"chip " + (log ? "active" : "")}
          onClick={() => set(true)}
        >
          Nhật ký
        </button>
        <button
          className={"chip " + (!log ? "active" : "")}
          onClick={() => set(false)}
        >
          Biên bản
        </button>
      </div>
      {log ? (
        <>
          <div className="row wrap filters">
            <input
              placeholder="Tìm trong nhật ký"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
            <select
              aria-label="Người tham gia"
              value={who}
              onChange={(e) => pick(e.target.value)}
            >
              <option value="">Cả đội</option>
              {d.members.map((m) => (
                <option key={m.person} value={m.person}>
                  {m.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Hạng mục"
              value={kind}
              onChange={(e) => category(e.target.value)}
            >
              <option value="">Mọi hạng mục</option>
              {[
                ...new Set(
                  d.memories.map((m) => m.category || types[m.kind]?.[1]),
                ),
              ].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
            <input
              type="date"
              aria-label="Ngày"
              value={date}
              onChange={(e) => time(e.target.value)}
            />
            <select
              aria-label="Số sao tối thiểu"
              value={stars}
              onChange={(e) => rate(+e.target.value)}
            >
              <option value={0}>Mọi đánh giá</option>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  Từ {n} sao
                </option>
              ))}
            </select>
            <button
              className={"chip " + (best ? "active" : "")}
              aria-pressed={best}
              onClick={() => sort(!best)}
            >
              Sao cao nhất
            </button>
          </div>
          {!filtered.length && <p>Chưa có hoạt động phù hợp.</p>}
          <div className="planGrid">
            {filtered.map((m) => (
              <article key={m.id} className="panel stack">
                <div className="head wrap">
                  <h3>
                    <CategoryIcon kind={m.kind} icon={m.symbol} /> {m.title}
                  </h3>
                  <small>
                    {day(m.created, d.me.zone)} · {clock(m.created, d.me.zone)}
                  </small>
                </div>
                <p>{m.guests.map((g) => g.name).join(" · ")}</p>
                {m.note}
                {m.rating && <small>Đánh giá cũ · {m.rating / 2}/5</small>}
                {m.reviews.map((r) => (
                  <p key={r.person}>
                    <b>{m.guests.find((g) => g.id === r.person)?.name}</b>{" "}
                    {r.stars ? "★".repeat(r.stars) : ""} {r.body}
                  </p>
                ))}
                <div className="row wrap">
                  {m.guests.some((g) => g.id === d.me.id) && (
                    <button
                      className="chip"
                      onClick={() => open("Đánh giá", m.id)}
                    >
                      Đánh giá
                    </button>
                  )}
                  {d.items.some((i) => i.id === m.source) && (
                    <button
                      className="chip"
                      onClick={() => open("Nghiệm thu", m.source)}
                    >
                      +1 lần hoàn thành thi công
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>{" "}
        </>
      ) : (
        <>
          {!reports.length && (
            <p>Biên bản xuất hiện sau khi đóng công trình.</p>
          )}
          <div className="planGrid">
            {reports.map((p) => (
              <article key={p.id} className="panel stack">
                <div className="head wrap">
                  <h3>{p.title}</h3>
                  <b className="stamp">Đã nghiệm thu</b>
                </div>
                {p.report?.map((s, i) => (
                  <p key={i}>
                    {s.status === "done"
                      ? "✓"
                      : s.status === "move"
                        ? "Đã chuyển ·"
                        : "Bỏ qua ·"}{" "}
                    {s.title}
                  </p>
                ))}
                <small>
                  {day(p.closed!, d.me.zone)} · {clock(p.closed!, d.me.zone)}
                </small>
              </article>
            ))}
          </div>{" "}
        </>
      )}
    </div>
  );
}
