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

  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Not found\n");
});

server.listen(port, () => {
  console.log(`Server started in port ${port}`);
});