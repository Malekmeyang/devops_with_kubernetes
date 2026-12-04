const http = require("http");
const { Pool } = require("pg");

const port = Number(process.env.PORT);
const databaseUrl = process.env.DATABASE_URL;

if (!port || !databaseUrl) {
  throw new Error("Missing required env variables: PORT, DATABASE_URL");
}

const pool = new Pool({ connectionString: databaseUrl });

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS pingpong_counter (
      id INTEGER PRIMARY KEY,
      counter INTEGER NOT NULL
    );
  `);
  await pool.query(`
    INSERT INTO pingpong_counter (id, counter)
    VALUES (1, 0)
    ON CONFLICT (id) DO NOTHING;
  `);
}

async function getCounter() {
  const res = await pool.query("SELECT counter FROM pingpong_counter WHERE id = 1");
  return res.rows[0]?.counter ?? 0;
}

async function incrementAndGetCounter() {
  const res = await pool.query(`
    UPDATE pingpong_counter
    SET counter = counter + 1
    WHERE id = 1
    RETURNING counter;
  `);
  return res.rows[0].counter;
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === "GET" && req.url === "/") {
      res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("ok\n");
      return;
    }

    if (req.method === "GET" && req.url === "/pingpong") {
      const current = await getCounter();
      await incrementAndGetCounter();
      res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
      res.end(`pong ${current}\n`);
      return;
    }

    if (req.method === "GET" && req.url === "/count") {
      const current = await getCounter();
      res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
      res.end(`${current}\n`);
      return;
    }

    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found\n");
  } catch (err) {
    console.error("Request error:", err);
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Internal server error\n");
  }
});

async function start() {
  await initDb();
  server.listen(port, () => {
    console.log(`Ping-pong server started in port ${port}`);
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