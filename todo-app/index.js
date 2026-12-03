const crypto = require("crypto");
const http = require("http");

const randomString = crypto.randomUUID();
let latestTimestamp = new Date().toISOString();

setInterval(() => {
  latestTimestamp = new Date().toISOString();
  console.log(`${latestTimestamp}: ${randomString}`);
}, 5000);

const port = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(`${latestTimestamp}: ${randomString}\n`);
});

server.listen(port, () => {
  console.log(`Server started in port ${port}`);
});