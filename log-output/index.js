const crypto = require("crypto");
const http = require("http");

const randomString = crypto.randomUUID();
let latestTimestamp = new Date().toISOString();
const pingpongUrl = process.env.PINGPONG_URL || "http://pingpong-svc:2346/count";

setInterval(() => {
  latestTimestamp = new Date().toISOString();
  console.log(`${latestTimestamp}: ${randomString}`);
}, 5000);

function fetchPongCount() {
  return new Promise((resolve) => {
    http
      .get(pingpongUrl, (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          return resolve(0);
        }
        let raw = "";
        res.on("data", (chunk) => {
          raw += chunk;
        });
        res.on("end", () => {
          const n = parseInt(raw.trim(), 10);
          resolve(Number.isNaN(n) ? 0 : n);
        });
      })
      .on("error", () => resolve(0));
  });
}

const port = process.env.PORT || 3000;

const server = http.createServer(async (req, res) => {
  if (req.method === "GET") {
    const pongs = await fetchPongCount();
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(`${latestTimestamp}: ${randomString}.Ping / Pongs: ${pongs}\n`);
    return;
  }

  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Not found\n");
});

process.on("SIGTERM", () => {
  console.log("Received SIGTERM, shutting down...");
  server.close(() => process.exit(0));
});

server.listen(port, () => {
  console.log(`Log-output server started in port ${port}`);
});