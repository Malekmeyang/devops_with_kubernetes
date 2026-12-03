const http = require("http");

let counter = 0;
const port = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
  if (req.method === "GET" && req.url === "/pingpong") {
    const body = `pong ${counter}\n`;
    counter += 1;
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(body);
    return;
  }

  if (req.method === "GET" && req.url === "/count") {
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(`${counter}\n`);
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
  console.log(`Ping-pong server started in port ${port}`);
});