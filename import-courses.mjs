// Rebuild the local data file from exact public Git revisions. No account needed.
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { parse } from "yaml";
import assert from "node:assert/strict";
const git = (...args) =>
  execFileSync("git", args, {
    encoding: "utf8",
    env: { ...process.env, GIT_LFS_SKIP_SMUDGE: "1" },
  }).trim();
const pins = JSON.parse(readFileSync("course-pins.json", "utf8"));
const data = [];
// Resolve the public templates for a human working in Orbit's Python editor.
function description(text, course) {
  text = text.replaceAll("{{=<~ ~>=}}", "");
  const active = [{ enabled: true }];
  let result = "";
  for (const part of text.split(/(\{\{[^{}]+\}\})/g)) {
    if (!part.startsWith("{{")) {
      if (active.at(-1).enabled) result += part;
      continue;
    }
    const key = part.slice(2, -2);
    if (key === "language_name") {
      if (active.at(-1).enabled) result += "Python";
      continue;
    }
    assert.match(key, /^[#^/](lang_is_\w+|reader_is_bot)$/);
    const name = key.slice(1);
    if (key[0] === "/") {
      assert.equal(active.pop()?.name, name);
    } else {
      const matches = name === "lang_is_python";
      const enabled =
        active.at(-1).enabled && (key[0] === "#" ? matches : !matches);
      active.push({ name, enabled });
    }
  }
  assert.equal(active.length, 1);
  return result.replace(
    /(?:\.|\/path\/to)\/your_program\.sh/g,
    "python3 ~/projects/" + course + "/main.py",
  );
}
for (const [course, commit] of Object.entries(pins)) {
  const source = "https://github.com/codecrafters-io/build-your-own-" + course;
  const dir = "cache/cc-" + course;
  if (!existsSync(dir)) {
    git("init", "-q", dir);
    git("-C", dir, "fetch", "--depth=1", source + ".git", commit);
    git("-C", dir, "checkout", "-q", commit);
  }
  assert.equal(git("-C", dir, "rev-parse", "HEAD"), commit);
  assert.equal(git("-C", dir, "status", "--porcelain"), "");
  const read = (name) =>
    readFileSync(dir + "/" + name, "utf8").replaceAll("\r\n", "\n");
  const license = read("LICENSE");
  assert.match(license, /^MIT License/);
  const def = parse(read("course-definition.yml"));
  const files = readdirSync(dir + "/stage_descriptions");
  const stages = def.stages.map((s) => {
    const file = files.find((f) => f.endsWith("-" + s.slug + ".md"));
    assert.ok(file, s.slug);
    const group = def.extensions?.find(
      (e) => e.slug === s.primary_extension_slug,
    );
    return {
      id: s.slug,
      title: s.name,
      group: group?.name || "Core",
      difficulty: s.difficulty,
      body: description(read("stage_descriptions/" + file), course),
      file,
    };
  });
  assert.ok(stages.every((s) => s.body.trim() && s.title));
  data.push({
    course,
    title: def.name,
    summary: def.description_md,
    source,
    commit,
    license,
    starter: read("compiled_starters/python/app/main.py"),
    stages,
  });
  console.log(course, stages.length);
}
writeFileSync("library.json", JSON.stringify(data, null, 2) + "\n");
