import { types } from "./data";
export type Cities = Record<string, number[]>;
import { draw, type Outfit } from "./sprites";
export function Ghost({
  size = 62,
  item,
  ...outfit
}: Outfit & { size?: number; item?: string }) {
  const paths: { fill: string; d: string }[] = [];
  for (const [x, y, w, h, fill] of draw(outfit, item)) {
    if (paths.at(-1)?.fill !== fill) paths.push({ fill, d: "" });
    paths.at(-1)!.d += "M" + x + " " + y + "h" + w + "v" + h + "h-" + w + "Z";
  }
  return (
    <span className="ghost" style={{ width: size, height: size }}>
      <svg
        viewBox={
          outfit.gear && Object.keys(outfit.gear).length
            ? "-5 -4 50 48"
            : "0 0 40 40"
        }
        shapeRendering="crispEdges"
        aria-hidden
      >
        {paths.map(({ fill, d }, i) => (
          <path key={i} fill={fill} d={d} />
        ))}
      </svg>
    </span>
  );
}
export function CategoryIcon({ kind, icon }: { kind: string; icon?: string }) {
  if (icon && icon !== types[kind]?.[0]) return <>{icon}</>;
  return ["film", "food", "game", "place"].includes(kind) ? (
    <Pixel kind={kind} />
  ) : (
    <Ghost
      size={32}
      item={kind === "book" ? "books" : kind === "music" ? "game" : "star"}
    />
  );
}
export function Pixel({ kind }: { kind: string }) {
  const pixels: Record<string, string[]> = {
    film: [
      "     kkkk  ",
      "  kkkwwkk  ",
      "kkwwkkk    ",
      "kkkkkkkkkkk",
      "kwwkkwwkkwk",
      "kkkkkkkkkkk",
      "kpppppppppk",
      "kpwwwwwwwpk",
      "kpwwwwwwwpk",
      "kkkkkkkkkkk",
    ],
    food: [
      "   w w   kk",
      "  w w  kk k",
      "   w kk kk ",
      "   kkykk   ",
      " kyyyoyyyk ",
      "kyoyyyoyyyk",
      "kkkkkkkkkkk",
      "krwwwwwwwrk",
      " krrrrrrrk ",
      "  kkrrrkk  ",
      "   kkkkk   ",
    ],
    place: [
      "        y  ",
      "  kk   yyy ",
      " kggk   y  ",
      " kgggk kk  ",
      "kgggggkwwk ",
      "kggggkwppwk",
      " kkkkpppppk",
      "  b kpppppk",
      "kkkkkkkkkkk",
      "kgggggggggk",
      "kkkkkkkkkkk",
    ],
    game: [
      "  kkk kkk  ",
      " kpppkpppk ",
      "kpppppppppk",
      "kpwkpppprpk",
      "kpkkkpprypk",
      "kppkppppppk",
      "kpppkkkpppk",
      "kppk   kppk",
      " kk     kk ",
    ],
    popcorn: [
      "  kk  kk   ",
      " kywkkwwkk ",
      "kwwywwywwwk",
      "kywwywwyywk",
      "kwyywwwwyyk",
      "kkkkkkkkkkk",
      "krwwrrrwwrk",
      " krwrrrwrk ",
      " krwrrrwrk ",
      " krwrrrwrk ",
      "  krwrwrk  ",
      "  krwrwrk  ",
      "  kkkkkkk  ",
    ],
  };
  const pal: Record<string, string> = {
    k: "#43254e",
    r: "#fc6276",
    p: "#9676ed",
    w: "#fff8dd",
    y: "#ffce54",
    o: "#ec863c",
    g: "#76cb7e",
    b: "#9f6141",
  };
  return (
    <svg
      className="pixel"
      viewBox="0 0 11 13"
      shapeRendering="crispEdges"
      aria-hidden
    >
      {pixels[kind].map((row, y) =>
        row
          .split("")
          .map(
            (c, x) =>
              pal[c] && (
                <rect
                  key={y * 20 + x}
                  x={x}
                  y={y + (13 - pixels[kind].length) / 2}
                  width="1"
                  height="1"
                  fill={pal[c]}
                />
              ),
          ),
      )}
    </svg>
  );
}
