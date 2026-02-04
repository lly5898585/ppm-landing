import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(".");
const mdPath = path.join(ROOT, "content.md");
const outPath = path.join(ROOT, "content.json");

function readFile(p) {
  return fs.readFileSync(p, "utf8");
}

function stripBom(s) {
  return s.charCodeAt(0) === 0xfeff ? s.slice(1) : s;
}

function getLineKeyValue(line) {
  // "- key: value"
  const m = line.match(/^\s*-\s*([a-zA-Z0-9_.-]+)\s*:\s*(.*)\s*$/);
  if (!m) return null;
  return { key: m[1], value: m[2] };
}

function unquote(s) {
  const t = s.trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) return t.slice(1, -1);
  return t;
}

function parseBlockScalar(lines, startIdx, baseIndent) {
  // Expect subsequent lines indented > baseIndent; return { text, nextIdx }
  let i = startIdx;
  const buf = [];
  while (i < lines.length) {
    const ln = lines[i];
    const indent = ln.match(/^\s*/)?.[0]?.length ?? 0;
    if (ln.trim() === "") {
      buf.push("");
      i++;
      continue;
    }
    if (indent <= baseIndent) break;
    buf.push(ln.slice(baseIndent + 2)); // keep HTML indentation stable (base+2)
    i++;
  }
  return { text: buf.join("\n").trim(), nextIdx: i };
}

function parseContent(md) {
  const lines = stripBom(md).replace(/\r\n/g, "\n").split("\n");

  const out = {
    hero: { title: "", desc: "", sub: "" },
    value: { title: "", items: [] },
    adv: { title: "", items: [] },
    flow: { title: "", steps: [] },
  };

  let section = null; // "hero" | "value" | "adv" | "flow"
  let sub = null; // e.g. "items" | "steps"
  let currentIndex = -1;

  for (let i = 0; i < lines.length; ) {
    const raw = lines[i];
    const line = raw.trim();

    if (line === "## hero") {
      section = "hero";
      sub = null;
      currentIndex = -1;
      i++;
      continue;
    }
    if (line === "## value") {
      section = "value";
      sub = null;
      currentIndex = -1;
      i++;
      continue;
    }
    if (line === "## adv") {
      section = "adv";
      sub = null;
      currentIndex = -1;
      i++;
      continue;
    }
    if (line === "## flow") {
      section = "flow";
      sub = null;
      currentIndex = -1;
      i++;
      continue;
    }

    if (line === "### items") {
      sub = "items";
      currentIndex = -1;
      i++;
      continue;
    }
    if (line === "### steps") {
      sub = "steps";
      currentIndex = -1;
      i++;
      continue;
    }

    // item index markers: "#### 1"
    const idxM = line.match(/^####\s+(\d+)\s*$/);
    if (idxM && section && (sub === "items" || sub === "steps")) {
      currentIndex = Number(idxM[1]) - 1;
      if (section === "value") {
        out.value.items[currentIndex] ??= { title: "", desc: "" };
      } else if (section === "adv") {
        out.adv.items[currentIndex] ??= { tag: "", desc: "" };
      } else if (section === "flow") {
        out.flow.steps[currentIndex] ??= { head: "", sub: "", body: "" };
      }
      i++;
      continue;
    }

    // Ignore other markdown headings (e.g. "# xxx", "### xxx" we don't handle)
    if (line.startsWith("#")) {
      i++;
      continue;
    }

    const kv = getLineKeyValue(raw);
    if (kv && section) {
      const key = kv.key;
      const value = unquote(kv.value);

      // block scalar: "- body: |"
      if (value === "|" && key === "body" && section === "flow" && sub === "steps" && currentIndex >= 0) {
        const baseIndent = raw.match(/^\s*/)?.[0]?.length ?? 0;
        const parsed = parseBlockScalar(lines, i + 1, baseIndent);
        out.flow.steps[currentIndex].body = parsed.text;
        i = parsed.nextIdx;
        continue;
      }

      if (section === "hero") {
        if (key === "title") out.hero.title = value;
        if (key === "desc") out.hero.desc = value;
        if (key === "sub") out.hero.sub = value;
      } else if (section === "value") {
        if (!sub) {
          if (key === "title") out.value.title = value;
        } else if (sub === "items" && currentIndex >= 0) {
          if (key === "title") out.value.items[currentIndex].title = value;
          if (key === "desc") out.value.items[currentIndex].desc = value;
        }
      } else if (section === "adv") {
        if (!sub) {
          if (key === "title") out.adv.title = value;
        } else if (sub === "items" && currentIndex >= 0) {
          if (key === "tag") out.adv.items[currentIndex].tag = value;
          if (key === "desc") out.adv.items[currentIndex].desc = value;
        }
      } else if (section === "flow") {
        if (!sub) {
          if (key === "title") out.flow.title = value;
        } else if (sub === "steps" && currentIndex >= 0) {
          if (key === "head") out.flow.steps[currentIndex].head = value;
          if (key === "sub") out.flow.steps[currentIndex].sub = value;
        }
      }

      i++;
      continue;
    }

    i++;
  }

  // normalize lengths to match design
  out.value.items = out.value.items.slice(0, 5);
  out.adv.items = out.adv.items.slice(0, 4);
  out.flow.steps = out.flow.steps.slice(0, 5);

  return out;
}

function main() {
  if (!fs.existsSync(mdPath)) {
    console.error(`找不到 ${mdPath}`);
    process.exit(1);
  }
  const md = readFile(mdPath);
  const json = parseContent(md);
  fs.writeFileSync(outPath, JSON.stringify(json, null, 2) + "\n", "utf8");
  console.log(`已生成 ${path.relative(ROOT, outPath)}`);
}

main();

