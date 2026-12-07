
const http = require("http");

const PORT = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  if (req.url === "/api/health" && req.method === "GET") {
    res.writeHead(200);
    return res.end(JSON.stringify({
      app: "TOONTRAGRAM AI",
      status: "Backend running",
      version: "1.0"
    }));
  }

  if (req.url === "/api/me" && req.method === "GET") {
    res.writeHead(200);
    return res.end(JSON.stringify({
      role: "user",
      videoLimit: 10,
      unit: "seconds"
    }));
  }

  if (req.url === "/api/generate" && req.method === "POST") {
    res.writeHead(501);
    return res.end(JSON.stringify({
      success: false,
      message: "AI video engine is not connected yet."
    }));
  }

  res.writeHead(404);
  res.end(JSON.stringify({
    error: "Route not found"
  }));
});

server.listen(PORT, () => {
  console.log("TOONTRAGRAM AI running on port " + PORT);
});
      
