const crypto = require("crypto");
const fs = require("fs");
const http = require("http");
const path = require("path");

const mode = process.env.MODE || "reader";
const filePath = process.env.LOG_FILE || "/usr/src/app/files/log.txt";
const dirPath = path.dirname(filePath);

fs.mkdirSync(dirPath, { recursive: true });

if (mode === "generator") {
  const randomString = crypto.randomUUID();

  const writeLine = () => {
    const line = `${new Date().toISOString()}: ${randomString}\n`;
    fs.appendFileSync(filePath, line, "utf8");
    console.log(line.trim());
  };

  writeLine();
  setInterval(writeLine, 5000);
} else {
  const port = process.env.PORT || 3000;

  const server = http.createServer((req, res) => {
    if (req.method === "GET") {
      try {
        const content = fs.existsSync(filePath)
          ? fs.readFileSync(filePath, "utf8")
          : "No logs yet\n";
        res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
        res.end(content);
      } catch (err) {
        res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
        res.end(`Error reading file: ${err.message}\n`);
      }
      return;
    }

    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found\n");
  });

  server.listen(port, () => {
    console.log(`Reader server started in port ${port}`);
  });
}