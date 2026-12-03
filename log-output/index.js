const crypto = require("crypto");
const fs = require("fs");
const http = require("http");

const randomString = crypto.randomUUID();
let latestTimestamp = new Date().toISOString();
const countFile = process.env.PINGPONG_FILE || "/usr/src/app/files/pingpong.txt";

setInterval(() => {
  latestTimestamp = new Date().toISOString();
  console.log(`${latestTimestamp}: ${randomString}`);
}, 5000);

function getPingPongCount() {
  try {
    if (!fs.existsSync(countFile)) return 0;
    const n = parseInt(fs.readFileSync(countFile, "utf8").trim(), 10);
    return Number.isNaN(n) ? 0 : n;
  } catch {
    return 0;
  }
}

const port = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
  if (req.method === "GET") {
    const pongs = getPingPongCount();
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(`${latestTimestamp}: ${randomString}.Ping / Pongs: ${pongs}\n`);
    return;
  }

  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Not found\n");
});

server.listen(port, () => {
  console.log(`Log-output server started in port ${port}`);
});