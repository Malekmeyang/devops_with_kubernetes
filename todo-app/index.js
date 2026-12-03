const fs = require("fs");
const http = require("http");
const https = require("https");
const path = require("path");

const port = Number(process.env.PORT);
const cacheDir = process.env.CACHE_DIR;
const imageUrl = process.env.IMAGE_URL;
const imageFileName = process.env.IMAGE_FILE_NAME;
const metaFileName = process.env.META_FILE_NAME;
const ttlMs = Number(process.env.IMAGE_TTL_MS);

if (!port || !cacheDir || !imageUrl || !imageFileName || !metaFileName || !ttlMs) {
  throw new Error("Missing required env variables");
}

const imagePath = path.join(cacheDir, imageFileName);
const metaPath = path.join(cacheDir, metaFileName);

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
    await downloadImage(imageUrl, imagePath);
    writeMeta({ fetchedAt: now });
    return;
  }

  if (now - meta.fetchedAt >= ttlMs) {
    writeMeta({ fetchedAt: 0 });
  }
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
  <ul id="todo-list"></ul>
  <p>DevOps with Kubernetes 2026</p>
  <script>
    const form = document.getElementById("todo-form");
    const input = document.getElementById("todo-input");
    const list = document.getElementById("todo-list");

    function renderTodos(todos) {
      list.innerHTML = "";
      for (const todo of todos) {
        const li = document.createElement("li");
        li.textContent = todo.text;
        list.appendChild(li);
      }
    }

    async function loadTodos() {
      const res = await fetch("/todos");
      if (!res.ok) return;
      const todos = await res.json();
      renderTodos(todos);
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const val = input.value.trim();
      if (!val || val.length > 140) return;

      const res = await fetch("/todos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: val }),
      });

      if (res.ok) {
        input.value = "";
        await loadTodos();
      }
    });

    loadTodos();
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