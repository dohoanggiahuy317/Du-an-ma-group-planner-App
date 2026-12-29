import { Check } from "lucide-react";
import { Ghost } from "./Art";
import type { Member } from "./data";
export function People({
  members,
  ids,
  set,
}: {
  members: Member[];
  ids: string[];
  set: (x: string[]) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {members.map((m) => (
        <button
          type="button"
          key={m.person}
          className={"chip " + (ids.includes(m.person) ? "active" : "")}
          aria-pressed={ids.includes(m.person)}
          onClick={() =>
            set(
              ids.includes(m.person)
                ? ids.filter((i) => i !== m.person)
                : [...ids, m.person],
            )
          }
        >
          <Ghost {...m} size={25} />
          {m.name}
          {ids.includes(m.person) && <Check size={15} />}
        </button>
      ))}
    </div>
  );
}
