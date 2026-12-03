const fs = require("fs");
const http = require("http");
const https = require("https");
const path = require("path");

const port = process.env.PORT || 3000;
const cacheDir = process.env.CACHE_DIR || path.join(__dirname, "cache");
const imagePath = path.join(cacheDir, "image.jpg");
const metaPath = path.join(cacheDir, "meta.json");
const ttlMs = 10 * 60 * 1000;

const initialTodos = [
  "Learn Kubernetes",
  "Build a todo app",
  "Deploy with Ingress and PersistentVolume",
];

fs.mkdirSync(cacheDir, { recursive: true });

function downloadImage(url, dest, hops = 5) {
  return new Promise((resolve, reject) => {
    if (hops <= 0) return reject(new Error("Too many redirects"));
    https
      .get(url, (res) => {
        if (
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location
        ) {
          const nextUrl = new URL(res.headers.location, url).toString();
          res.resume();
          return resolve(downloadImage(nextUrl, dest, hops - 1));
        }
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error(`HTTP ${res.statusCode}`));
        }
        const tempPath = `${dest}.tmp`;
        const fileStream = fs.createWriteStream(tempPath);
        res.pipe(fileStream);
        fileStream.on("finish", () => {
          fileStream.close(() => {
            fs.renameSync(tempPath, dest);
            resolve();
          });
        });
        fileStream.on("error", (err) => {
          fs.unlink(tempPath, () => {});
          reject(err);
        });
      })
      .on("error", reject);
  });
}

function readMeta() {
  try {
    if (!fs.existsSync(metaPath)) return null;
    return JSON.parse(fs.readFileSync(metaPath, "utf8"));
  } catch {
    return null;
  }
}

function writeMeta(meta) {
  fs.writeFileSync(metaPath, JSON.stringify(meta), "utf8");
}

async function ensureImage() {
  const hasImage = fs.existsSync(imagePath);
  const meta = readMeta();
  const now = Date.now();

  if (!hasImage || !meta || !meta.fetchedAt) {
    await downloadImage("https://picsum.photos/1200", imagePath);
    writeMeta({ fetchedAt: now });
    return;
  }

  if (now - meta.fetchedAt >= ttlMs) {
    writeMeta({ fetchedAt: 0 });
  }
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/image.jpg") {
    try {
      await ensureImage();
      res.writeHead(200, {
        "Content-Type": "image/jpeg",
        "Cache-Control": "no-store",
      });
      fs.createReadStream(imagePath).pipe(res);
    } catch (err) {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end(`Failed to load image: ${err.message}`);
    }
    return;
  }

  if (req.method === "GET" && req.url === "/") {
    const todoItems = initialTodos
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join("\n    ");

    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Todo App</title>
  <style>
    body { font-family: sans-serif; margin: 24px; }
    img { width: 250px; display: block; margin: 12px 0; }
    form { margin: 12px 0; }
    input { padding: 6px; width: 260px; }
    button { padding: 6px 12px; }
    ul { padding-left: 20px; }
  </style>
</head>
<body>
  <h1>Todo App</h1>
  <img src="/image.jpg" alt="Hourly image" />
  <form id="todo-form">
    <input
      id="todo-input"
      type="text"
      maxlength="140"
      placeholder="New todo (max 140 chars)"
    />
    <button type="submit">Send</button>
  </form>
  <ul id="todo-list">
    ${todoItems}
  </ul>
  <p>DevOps with Kubernetes 2026</p>
  <script>
    const form = document.getElementById("todo-form");
    const input = document.getElementById("todo-input");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = input.value.trim();
      if (!val || val.length > 140) return;
      input.value = "";
    });
  </script>
</body>
</html>`);
    return;
  }

  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Not found");
});

process.on("SIGTERM", () => {
  console.log("Received SIGTERM, shutting down...");
  server.close(() => process.exit(0));
});

server.listen(port, () => {
  console.log(`Todo app listening on port ${port}`);
});