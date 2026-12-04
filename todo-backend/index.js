const http = require("http");
const { Pool } = require("pg");

const port = Number(process.env.PORT);
const databaseUrl = process.env.DATABASE_URL;

if (!port || !databaseUrl) {
  throw new Error("Missing required env variables: PORT, DATABASE_URL");
}

const pool = new Pool({ connectionString: databaseUrl });

async function initDb() {
  await pool.query(
    "CREATE TABLE IF NOT EXISTS todos (id SERIAL PRIMARY KEY, text VARCHAR(140) NOT NULL);"
  );
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1e6) {
        reject(new Error("Payload too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || "/").split("?")[0];
  console.log("[request] method=" + req.method + " path=" + urlPath);

  try {
    if (req.method === "GET" && urlPath === "/todos") {
      const result = await pool.query("SELECT id, text FROM todos ORDER BY id ASC");
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify(result.rows));
      return;
    }

    if (req.method === "POST" && urlPath === "/todos") {
      let body;
      try {
        body = await readJsonBody(req);
      } catch (err) {
        console.warn("[rejected] reason=invalid_json error=" + JSON.stringify(err.message));
        res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ error: err.message }));
        return;
      }

      const text = typeof body.text === "string" ? body.text.trim() : "";

      if (!text) {
        console.warn("[rejected] reason=empty_todo");
        res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ error: "Todo text cannot be empty" }));
        return;
      }

      if (text.length > 140) {
        console.warn("[rejected] reason=too_long length=" + text.length + " text=" + JSON.stringify(text));
        res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ error: "Todo text exceeds 140 characters" }));
        return;
      }

      const result = await pool.query(
        "INSERT INTO todos (text) VALUES ($1) RETURNING id, text",
        [text]
      );
      console.log("[created] id=" + result.rows[0].id + " text=" + JSON.stringify(result.rows[0].text));

      res.writeHead(201, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify(result.rows[0]));
      return;
    }

    res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ error: "Not found" }));
  } catch (err) {
    console.error("[error]", err);
    res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ error: "Internal server error" }));
  }
});

async function start() {
  await initDb();
  server.listen(port, () => {
    console.log("Todo backend listening on port " + port);
  });
}

process.on("SIGTERM", async () => {
  console.log("Received SIGTERM, shutting down...");
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
});

start().catch((err) => {
  console.error("Failed to start:", err);
  process.exit(1);
});
