import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const html = await readFile("dist/index.html", "utf8");
const [js, css] = await Promise.all(
  ["js", "css"].map((ext) =>
    readFile(
      "dist/" + html.match(new RegExp("assets/[\\w-]+\\." + ext))[0],
      "utf8",
    ),
  ),
);
const digest = createHash("sha256").update(js).digest("base64");
await writeFile(
  "Simulator.html",
  html
    .replace("connect-src", "script-src 'sha256-" + digest + "'; connect-src")
    .replace(
      /<script[^>]*><\/script>/,
      () => '<script type="module">' + js + "</script>",
    )
    .replace(
      /<link rel="stylesheet"[^>]*>/,
      () => "<style>" + css + "</style>",
    ),
);
