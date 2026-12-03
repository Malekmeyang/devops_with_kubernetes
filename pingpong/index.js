const fs = require("fs");
const http = require("http");
const path = require("path");

const filePath = process.env.PINGPONG_FILE || "/usr/src/app/files/pingpong.txt";
fs.mkdirSync(path.dirname(filePath), { recursive: true });

let counter = 0;
if (fs.existsSync(filePath)) {
  const existing = parseInt(fs.readFileSync(filePath, "utf8").trim(), 10);
  if (!Number.isNaN(existing)) {
    counter = existing;
  }
}
fs.writeFileSync(filePath, String(counter), "utf8");

const port = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
  if (req.method === "GET" && req.url === "/pingpong") {
    const body = `pong ${counter}\n`;
    counter += 1;
    fs.writeFileSync(filePath, String(counter), "utf8");
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(body);
    return;
  }

  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Not found\n");
});

server.listen(port, () => {
  console.log(`Ping-pong server started in port ${port}`);
});