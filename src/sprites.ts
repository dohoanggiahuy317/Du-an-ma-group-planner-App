// Integer grid shared by the app, equipment previews and launcher icons.
const ink = "#40294e",
  white = "#fffaf1",
  gold = "#ffc02d",
  light = "#fff282",
  shadow = "#d6c4ed";
const swatches: Record<string, string> = {
  k: ink,
  w: white,
  y: gold,
  l: light,
  p: "#ac8af6",
  b: "#62ceec",
  r: "#ff5976",
  g: "#75ce64",
  o: "#f68337",
  s: shadow,
};
const sprites: Record<string, string> = {
  scarf:
    "kkk...kkk/krrkkkrrk/krwwwwwrk/krrrrrrrk/.kkkkkrk./.....krk./.....kwk./.....kkk.",
  tie: "..kkkk../..krrk../...kk.../...krk../..krrk../..krrrk./..krrrk./...kkk..",
  headset:
    "..kkkkk../.kyyyyk./kyk...kyk/kyk...kyk/kkk...kkk/kyk...kyk/kyk...kyk/kkk...kkk",
  cat: "k.......k/kk.....kk/krk...krk/krrkkkrrk/kkkkkkkkk",
  bat: "kk......./kpk....../kppkkk.../kpppppkk./.kpkppppk/..k.kppkk/.....kk..",
  cup: "..w.w..../.w.w...../kkkkkkk../kbbwwbkkk/kbkwkbk.k/kbbwwbkkk/.kbbbk.../..kkk....",
  pencil:
    "......kk./.....krwk/....kyrk./...kyyk../..kyyk.../.kyyk..../kwwk...../kkk......",
  wrench:
    ".....k..k/....ksk.k/....ksssk/....kssk./...kssk../..kssk.../.kssk..../kwsk...../.kk......",
  torch:
    "...r.r.../..roor.../.rolyor../.royyor../..kkk..../..kok..../..kok..../..kkk....",
  kitten:
    "k.......k/kk.....kk/kokkkkkok/koyyyyyok/kykkyykky/kyyyryyyk/.kwwwwwk./..kkkkk..",
  duck: "..kkk..../.kyyyk.../kyykyk.../kyyyook.k/.kyyykkyk/.kyyyyyyk/..kkkkkk.",
  spark: "...y..../...l..../..lll.../yllllly./..lll.../...l..../...y....",
  bubble: "..bbb../.bwwwb./bw...wb/bw....b/b....bb/.bbbbb.",
  cloud: "...kkk.../..kwwwk../kkwwwwwkk/kwwwwwwwk/ksssssssk/.kkkkkkk.",
  rose: "..kkk.../.krrrk../krkwrrk./krrkrkk./.krrkk../..kgk.kk/..kggggk/..kkkkk.",
  horns: "k.......k/krk...krk/krk...krk/krrk.krrk/.kkkkkkk.",
  patch:
    "..kkkkk../.kwwwwwk./krrkwkrrk/kwwwwwwwk/kwwkkkwwk/.kwwwwwk./..kkkkk..",
  cookie:
    "..kkkk.../.kyyoyk../kyoyyyyk./kyyyoykk./koyyyyk../.kyyoyyk./..kkkkk..",
  controller:
    ".kkkkkkk./kpppppppk/kpkppprpk/kkkkpyppk/kpkpppypk/kppkkkppk/.kk...kk.",
  satchel:
    "..kkkkk../.koooook./kkkkkkkkk/koyyyyyok/koookoook/kyyykyyyk/koooooook/kkkkkkkkk",
  bandana: "kkk..kkk/kbbkkbbk/kbbbbbbk/.kbbbbk./..kbbk../...kk...",
  crate:
    "kkkkkkkkk/kyyyoyyyk/kywwowwyk/kkkkkkkkk/koyyyyook/kooyyoyok/koyoooyok/kooyyyyok/kkkkkkkkk",
  truck:
    "kkkkkk.../krrrrkkkk/krllrkbbk/krllrkbbkk/krrrrkyyyk/kkkkkkkkkk/.kwk..kwk./..k....k..",
  crane:
    "...kk..../..kyyk.../kkkkkkkkk/kyoyoyoyk/kkkkkkkkk/..kyk..k./..kok.kkk/..kyk.kok/.kkkkkkkk",
  wheel:
    "..kkkkk../.kyrpryk./kyrwkwryk/krwkkkwrk/kpkkwkkpk/krwkkkwrk/kyrwkwryk/.kyrpryk./..kkkkk..",
  slots:
    ".kkkkkkk../krrrrrrrk./kkkkkkkkkr/kwkwkwkwkk/krkrkrkrkk/kwwwwwwwk./kkkkkkkkk./koyyyyook./kkkkkkkkk.",
  pin: "..kkkkk../.krrrrrk./krwwwwwrk/krwkkkwrk/krwwwwwrk/.krrrrrk./..krrrk../...krk.../....k....",
  books:
    ".kkkkkkkk/kwwwwwwsk/kkkkkkkkk/kbbbbbbbk/kkkkkkkkk/.kwwwwwwk/.krrrrrrk/kkkkkkkkk",
  lock: "..kkkkk../.kw...wk./.k.....k./kkkkkkkkk/kyyyyyyyk/kylkkkoyk/kyyykyook/koooooook/kkkkkkkkk",
  bow: "kkk...kkk/krrkkkrrk/krprlrprk/krrkkkrrk/kkk...kkk",
  leaf: "....kkkkk/..kkgglgk/.kggglgk./kggglgk../kkklkk.../..kk.....",
  sprout: "kkkk..kkkk/kglgkkglgk/.kkggggkk./...kkkk.../....kgk.../....kgk...",
  heart:
    ".kkk.kkk./krwrkrrrk/kwrrrrrrk/krrrrrrrk/.krrrrrk./..krrrk../...krk.../....k....",
  dice: ".kkkkkkk./kwwwwwwwk/kwkkwkkwk/kwkkwkkwk/kwwwwwwwk/kwkkwkkwk/kskkwkksk/ksssssssk/.kkkkkkk.",
  star: "....k..../...klk.../...kyk.../kkklyykkk/kyyyyyyyk/.kyyyyyk./..kyyyk../.kyykyyk./.kkk.kkk.",
  music:
    "...kkkkkk/...kbbpbk/...kbkkbk/...kk.kkk/.kkk.kkpk/kppkkpppk/kppk.kkk./.kk......",
  moon: "...kkkk../..klyk.../.klyk..../klyk...../kyyk....k/kyyykkkkk/.kyyyyyk./..kkkkk..",
  hammer:
    "..kkkkkk../.kwwssssk./kwwssssssk/ksskkkkssk/.kkkok.kk./...kok..../...kok..../...kyk..../...kkk....",
  cake: "....y..../...kok.../....k..../.kkkkkkk./kwrwwwrwk/kwwwwwwwk/koowooook/krrrrrrrk/kyyyyyyyk/kkkkkkkkk",
  flower:
    "...kkk.../..kwwwk../.kkwwwkk./kwwkykwwk/kwwyyywwk/.kkwywkk./..kwwwk../...kgkkgk/..kggggk.",
  ufo: "...kkk.../..kwbbk../.kwbbbbk./kkkkkkkkk/kpylplypk/.kkkkkkk./..b.b.b..",
  film: ".kk.kk.kk../kllklwklwk./kwllwllwwlk/kkkkkkkkkkk/krwwrrrwwrk/.krwrrrwrk./.krwrrrwrk./.kkkkkkkkk.",
  director:
    "......kkkk/..kkkkwwkk/kkwwkkkk../kkkkkkkkkk/kwwkkwwkkk/kkkkkkkkkk/kppppppppk/kkkkkkkkkk",
  food: "...kkkkk.../.kkwwwwwkk./kwwwwwwwwwk/kwwwwwwwwwk/.kswwwwwsk./..kwwwwwk../..kswswsk../..kkkkkkk..",
  crown:
    "k...k...k/ky.klk.yk/klykykylk/kyyyyyyyk/kyooryoyk/kyyyyyyyk/kkkkkkkkk",
  owl: "kk.....kk/kokkkkkok/koooooook/kwkkwkkwk/kwkkwkkwk/koooloook/.koyyyok./..kkkkk..",
  xmas: "....kkkkk../...krrrrrk./..krrrrkrk./.krrrrrkkwk/krrrrrrrkk./kwwwwwwwk../kkkkkkkkk..",
  place:
    "..kkkkk../.krwwwrk./krrrrrrrk/krkkkkkrk/krkyyykrk/krkkkkkrk/krrrrrrrk/kkkkkkkkk",
  wings:
    "kk......./kwkk...../kwwwkk.../kswwwwkk./.ksswwwsk/..ksswwsk/...kkkkk.",
  game: "..kkkkk../.kpppppk./kpk...kpk/kpk...kpk/kkk...kkk/kbk...kbk/kbk...kbk/kkk...kkk",
};
export type Outfit = {
  gear?: Record<string, string>;
  color?: string;
  hat?: string;
  vest?: string;
  glasses?: string;
  tool?: string;
};
export function draw(
  {
    gear = {},
    color = white,
    hat = "helmet",
    vest = "orange",
    glasses = "none",
    tool = "none",
  }: Outfit,
  item?: string,
) {
  const boxes: [number, number, number, number, string][] = [];
  const r = (x: number, y: number, w: number, h: number, c = ink) => {
    boxes.push([x, y, w, h, c]);
  };
  function stamp(key: string, x: number, y: number, scale = 1, flip = false) {
    const rows = sprites[key]?.split("/") || [];
    rows.forEach((row, j) =>
      [...row].forEach((v, i) => {
        if (swatches[v])
          r(
            x + (flip ? row.length - 1 - i : i) * scale,
            y + j * scale,
            scale,
            scale,
            swatches[v],
          );
      }),
    );
  }
  if (item && sprites[item]) {
    stamp(item, 4, 6, 3);
    return boxes;
  }
  if (!item) {
    if (hat === "wings" || gear.back === "wings" || gear.back === "bat") {
      const wing = gear.back === "bat" ? "bat" : "wings";
      stamp(wing, -5, 16, 2);
      stamp(wing, 27, 16, 2, true);
    }
    // Bell silhouette and scalloped hem.
    r(7, 13, 26, 22);
    r(9, 10, 22, 6);
    r(12, 8, 16, 4);
    r(5, 30, 30, 6);
    r(7, 35, 8, 3);
    r(16, 35, 8, 4);
    r(25, 35, 8, 3);
    r(9, 14, 22, 20, shadow);
    r(11, 11, 18, 7, color);
    r(14, 10, 12, 4, color);
    r(9, 14, 20, 15, color);
    r(7, 31, 26, 3, color);
    r(9, 27, 22, 6, color);
    for (const x of [9, 18, 27]) r(x, 33, 4, x === 18 ? 4 : 3, shadow);
    for (const x of [13, 24]) {
      if (gear.face === "sleep") {
        r(x - 1, 19, 5, 1);
        continue;
      }
      if (gear.face === "smile" || (gear.face === "wink" && x === 13)) {
        r(x - 1, 18, 5, 2);
        r(x, 17, 3, 1);
        r(x, 19, 3, 1, color);
        continue;
      }
      r(x, 16, 3, 5);
      r(x + 1, 17, 1, 1, white);
    }
    for (const x of [10, 26]) r(x, 21, 4, 2, "#ff95a8");
    r(17, 21, 1, 1);
    r(22, 21, 1, 1);
    r(18, 22, 4, 1);
    if (gear.face === "surprise") {
      r(17, 21, 6, 2, color);
      r(18, 20, 4, 4);
      r(19, 21, 2, 2, "#fa799c");
    }
    if (gear.face === "blush") {
      r(10, 20, 5, 3, "#fc7193");
      r(25, 20, 5, 3, "#fc7193");
    }
  }
  if (
    !item ||
    [
      "orange",
      "blue",
      "lime",
      "pink",
      "violet",
      "teal",
      "red",
      "navy",
    ].includes(item)
  ) {
    const tone = (
      {
        pink: "#fa81b0",
        violet: "#9254dc",
        teal: "#28bead",
        red: "#dc454c",
        navy: "#456293",
        lime: "#99cf46",
        blue: "#419cec",
        orange: "#ff842a",
      } as Record<string, string>
    )[item || vest];
    if (tone) {
      const y = item ? 10 : 24;
      r(6, y, 28, 9);
      r(8, y + 1, 24, 7, tone);
      for (const x of [12, 25]) r(x, y + 1, 3, 7, light);
      r(8, y + 5, 24, 2, light);
      r(19, y + 1, 2, 8);
      r(20, y + 2, 1, 2, white);
      if (item) {
        r(6, 20, 28, 10);
        r(8, 18, 24, 10, tone);
        r(19, 18, 2, 10);
        for (const x of [10, 23]) r(x, 20, 7, 5, light);
      }
    }
  }
  if (!item)
    for (const x of [4, 29]) {
      r(x, 25, 7, 6);
      r(x + 1, 24, 5, 8);
      r(x + 1, 26, 5, 4, color);
      r(x + 2, 25, 3, 6, color);
      r(x + 2, 30, 3, 1, shadow);
    }
  const head = item || hat,
    y = item ? 10 : 0;
  if (["helmet", "cap", "whitehat", "mint"].includes(head)) {
    const hard = head !== "cap",
      base =
        head === "mint"
          ? "#58dfae"
          : head === "whitehat"
            ? white
            : hard
              ? gold
              : "#6bbcfc",
      dark =
        head === "mint"
          ? "#2f9378"
          : head === "whitehat"
            ? shadow
            : hard
              ? "#ef8422"
              : "#7065c4";
    r(7, y + 7, 26, 6);
    r(9, y + 5, 22, 5);
    r(12, y + 3, 16, 6);
    r(16, y + 1, 8, 8);
    r(9, y + 7, 22, 5, dark);
    r(11, y + 6, 18, 5, base);
    r(13, y + 5, 14, 5, base);
    r(16, y + 3, 8, 7, dark);
    r(18, y + 3, 4, 7, hard ? light : white);
    r(12, y + 6, 2, 3, white);
    r(hard ? 4 : 3, y + 10, hard ? 32 : 30, 5);
    r(hard ? 6 : 5, y + 11, hard ? 28 : 26, 2, base);
    r(7, y + 11, 16, 1, hard ? light : white);
  } else if (!item) {
    if (head === "game") {
      r(8, 8, 24, 3);
      r(6, 10, 4, 9);
      r(30, 10, 4, 9);
      for (const x of [3, 29]) {
        r(x, 15, 8, 9);
        r(x + 2, 16, 4, 6, "#aa88f6");
      }
    } else if (head === "place") {
      stamp(head, 24, 18);
      for (const x of [10, 28]) r(x, 24, 2, 7, "#d63855");
    } else if (head === "bow") stamp(head, 19, 4, 2);
    else if (head !== "wings") stamp(head, 10, 0, 2);
  }
  const lens = item || glasses;
  if (["safety", "glasses", "repeat", "book", "shades"].includes(lens)) {
    r(7, 16, 26, 2);
    for (const x of [9, 21]) {
      r(x, 15, 10, 6);
      r(x + 1, 14, 8, 8);
      if (lens === "repeat") {
        r(x + 2, 16, 6, 4, white);
        r(x + 3, 17, 4, 2);
        r(x + 4, 18, 2, 1, white);
      } else {
        r(
          x + 1,
          15,
          8,
          5,
          lens === "shades"
            ? "#493357"
            : lens === "glasses"
              ? x === 9
                ? "#ff517b"
                : "#4cbaff"
              : lens === "book"
                ? "#ccedff66"
                : "#65def37a",
        );
        r(x + 2, 15, 2, 1, white);
      }
    }
  }
  if (!item) {
    const { back, ears, hair, neck, leftHand, aura, pet } = gear;
    if (back === "place" || back === "satchel") {
      stamp(back, -2, 23);
      for (const x of [10, 28])
        r(x, 24, 2, 7, back === "place" ? "#d63855" : "#945233");
    }
    if (ears === "headset" || ears === "game")
      for (const x of [3, 30]) {
        r(x, 14, 7, 10);
        r(x + 1, 15, 5, 8, ears === "headset" ? gold : "#a177f8");
        r(x + 1, 15, 1, 6, white);
      }
    if (hair === "cat" || hair === "horns") stamp(hair, 7, -3, 3);
    else if (hair) stamp(hair, 25, 4, 1);
    if (neck === "scarf" || neck === "bandana") {
      const c = neck === "scarf" ? "#f05c75" : "#61b6ed";
      r(9, 23, 22, 4);
      r(10, 24, 20, 2, c);
      r(23, 25, 5, 7);
      r(24, 25, 3, 6, c);
      r(24, 29, 3, 1, white);
    } else if (neck === "tie") stamp(neck, 16, 24);
    if (leftHand) stamp(leftHand, 0, 23, 1, true);
    stamp(tool, 30, 23);
    if (aura) {
      stamp(aura, -3, 3);
      stamp(aura, 35, 11);
    }
    if (pet) stamp(pet, 31, 32);
  }
  return boxes;
}
