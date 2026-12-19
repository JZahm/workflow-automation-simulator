import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
createServer(async (req, res) => {
  const path =
    req.url.replace(/^\/workflow-automation-simulator\//, "") || "index.html";
  try {
    if (!/^(index.html|assets\/[\w.-]+)$/.test(path)) throw Error();
    const data = await readFile("dist/" + path);
    res.setHeader(
      "Content-Type",
      path.endsWith(".js")
        ? "text/javascript"
        : path.endsWith(".css")
          ? "text/css"
          : "text/html",
    );
    res.end(data);
  } catch {
    res.writeHead(404).end();
  }
}).listen(4277, "127.0.0.1");
