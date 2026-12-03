const http = require("http");
const fs = require("fs");
const crypto = require("crypto");

const port = Number(process.env.PORT);
const pingpongUrl = process.env.PINGPONG_URL;
const message = process.env.MESSAGE;
const infoFilePath = process.env.INFO_FILE_PATH;
const instanceId = crypto.randomUUID();

if (!port || !pingpongUrl || !infoFilePath) {
  throw new Error("Missing required env variables");
}

function readInfoFile() {
  return fs.readFileSync(infoFilePath, "utf8").trim();
}

async function getPingCount() {
  const res = await fetch(pingpongUrl);
  const text = await res.text();
  const match = text.match(/(\d+)/);
  return match ? Number(match[1]) : 0;
}

async function buildOutput() {
  const fileContent = readInfoFile();
  const timestamp = new Date().toISOString();
  const pingCount = await getPingCount();

  return [
    `file content: ${fileContent}`,
    `env variable: MESSAGE=${message}`,
    `${timestamp}: ${instanceId}.Ping / Pongs: ${pingCount}`,
  ].join("\n");
}

const server = http.createServer(async (req, res) => {
  try {
    const output = await buildOutput();
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(output);
  } catch (err) {
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(`Error: ${err.message}`);
  }
});

server.listen(port);