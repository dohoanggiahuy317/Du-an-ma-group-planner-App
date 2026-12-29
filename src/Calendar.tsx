import { useState, type ReactNode } from "react";
import { isoDay, type Plan } from "./data";
export default function Calendar({
  plans,
  zone,
  ticket,
}: {
  plans: Plan[];
  zone: string;
  ticket: (p: Plan) => ReactNode;
}) {
  const today = isoDay(new Date(), zone);
  const [month, set] = useState(today.slice(0, 7)),
    [selected, pick] = useState("");
  const first = new Date(month + "-01T00:00:00Z");
  const shift = (n: number) => {
    const d = new Date(first);
    d.setUTCMonth(d.getUTCMonth() + n);
    set(d.toISOString().slice(0, 7));
    pick("");
  };
  const offset = (first.getUTCDay() + 6) % 7;
  const days = new Date(
    Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0),
  ).getUTCDate();
  const events = plans
    .map((p) => ({ p, date: isoDay(p.at_time, zone) }))
    .filter((v) => v.date.startsWith(month));
  const shown = events.filter((v) => !selected || selected === v.date);
  return (
    <div className="monthView">
      <div className="panel stack">
        <div className="head">
          <button
            className="chip"
            aria-label="Tháng trước"
            onClick={() => shift(-1)}
          >
            ‹
          </button>
          <h2>
            Tháng {month.slice(-2)}/{month.slice(0, 4)}
          </h2>
          <button
            className="chip"
            aria-label="Tháng sau"
            onClick={() => shift(1)}
          >
            ›
          </button>
        </div>
        <div className="monthGrid">
          {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((t) => (
            <b key={t}>{t}</b>
          ))}
          {Array.from({ length: days }, (_, i) => {
            const date = month + "-" + String(i + 1).padStart(2, "0"),
              count = events.filter((v) => v.date === date).length;
            return (
              <button
                key={date}
                aria-label={date + " · " + count + " lịch"}
                aria-current={date === today ? "date" : undefined}
                aria-pressed={selected === date}
                style={i ? {} : { gridColumnStart: offset + 1 }}
                onClick={() => pick(selected === date ? "" : date)}
              >
                {i + 1}
                {count > 0 && <span>{count}</span>}
              </button>
            );
          })}
        </div>
        <div className="head">
          <button
            className="more"
            onClick={() => {
              set(today.slice(0, 7));
              pick(today);
            }}
          >
            Hôm nay
          </button>
          <button className="more" onClick={() => pick("")}>
            Cả tháng
          </button>
        </div>
      </div>
      <div className="stack">
        <b>
          {selected
            ? "Ngày " + selected.split("-").reverse().join("/")
            : "Lịch trong tháng"}{" "}
          · {zone}
        </b>
        {shown.map((v) => ticket(v.p))}
        {!shown.length && <p>Chưa có lịch hẹn.</p>}
      </div>
    </div>
  );
}
