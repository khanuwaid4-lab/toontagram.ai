const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const OWNER_KEY = process.env.OWNER_KEY || "";
const PUBLIC_DIR = path.join(__dirname, "public");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4"
};

const OWNER_DURATION_MAP = {
  "10s": 10,
  "10": 10,
  "1m": 60,
  "60": 60,
  "2m": 120,
  "120": 120,
  "5m": 300,
  "300": 300,
  "10m": 600,
  "600": 600
};

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk.toString();
      if (raw.length > 1e6) {
        reject(new Error("Payload too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

function isValidOwner(req, body = {}) {
  const headerKey = req.headers["x-owner-key"];
  const key = typeof headerKey === "string" && headerKey ? headerKey : body.ownerKey;
  return Boolean(OWNER_KEY && typeof key === "string" && key === OWNER_KEY);
}

function buildScenePlan(prompt, style, totalSeconds) {
  const chunkSec = 10;
  const sceneCount = Math.max(1, Math.ceil(totalSeconds / chunkSec));
  const scenes = [];
  for (let i = 1; i <= sceneCount; i++) {
    const startSec = (i - 1) * chunkSec;
    const endSec = Math.min(totalSeconds, i * chunkSec);
    scenes.push({
      scene: i,
      startSec,
      endSec,
      durationSec: endSec - startSec,
      instruction: `${prompt} — Scene ${i} (${style})`
    });
  }
  return scenes;
}

function serveStaticFile(req, res) {
  const urlPath = (req.url || "/").split("?")[0];
  let relativePath = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
  const fullPath = path.resolve(PUBLIC_DIR, relativePath);

  if (!fullPath.startsWith(PUBLIC_DIR)) {
    sendJson(res, 403, { error: "Forbidden" });
    return true;
  }

  if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
    fs.createReadStream(fullPath).pipe(res);
    return true;
  }

  const fallbackIndex = path.join(PUBLIC_DIR, "index.html");
  if (urlPath !== "/" && !urlPath.startsWith("/api/") && fs.existsSync(fallbackIndex)) {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    fs.createReadStream(fallbackIndex).pipe(res);
    return true;
  }

  return false;
}

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, x-owner-key");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.url === "/api/health" && req.method === "GET") {
    return sendJson(res, 200, {
      app: "TOONTAGRAM AI",
      status: "Backend running",
      version: "1.1"
    });
  }

  if (req.url === "/api/me" && req.method === "GET") {
    const owner = isValidOwner(req);
    return sendJson(res, 200, owner
      ? {
          role: "owner",
          videoLimit: 600,
          unit: "seconds",
          allowedDurations: ["10s", "1m", "2m", "5m", "10m"]
        }
      : {
          role: "user",
          videoLimit: 10,
          unit: "seconds",
          allowedDurations: ["10s"]
        });
  }

  if (req.url === "/api/generate" && req.method === "POST") {
    try {
      const body = await readBody(req);
      const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
      const style = typeof body.style === "string" && body.style.trim() ? body.style.trim() : "3D Cartoon";
      const owner = isValidOwner(req, body);

      if (!prompt) {
        return sendJson(res, 400, { error: "Prompt is required." });
      }

      let durationLabel = "10s";
      let totalSeconds = 10;

      if (owner && body.duration !== undefined) {
        const key = String(body.duration).trim().toLowerCase();
        if (!OWNER_DURATION_MAP[key]) {
          return sendJson(res, 400, {
            error: "Invalid duration. Allowed owner durations: 10s, 1m, 2m, 5m, 10m."
          });
        }
        totalSeconds = OWNER_DURATION_MAP[key];
        durationLabel = totalSeconds < 60 ? `${totalSeconds}s` : `${totalSeconds / 60}m`;
      }

      const scenes = buildScenePlan(prompt, style, totalSeconds);

      return sendJson(res, 200, {
        status: "plan_ready",
        role: owner ? "owner" : "user",
        duration: durationLabel,
        seconds: totalSeconds,
        style,
        prompt,
        totalScenes: scenes.length,
        scenes,
        message: owner
          ? `Owner command locked: ${durationLabel} (${totalSeconds}s) across ${scenes.length} scene(s).`
          : "User video job ready: 10s limit applied."
      });
    } catch (err) {
      return sendJson(res, 400, { error: err.message || "Bad request" });
    }
  }

  if ((req.method === "GET" || req.method === "HEAD") && serveStaticFile(req, res)) {
    return;
  }

  return sendJson(res, 404, { error: "Route not found" });
});

server.listen(PORT, () => {
  console.log("TOONTAGRAM AI server running on " + PORT);
});function isValidOwner(req) {
  const key = req.headers["x-owner-key"];
  return Boolean(
    OWNER_KEY &&
    typeof key === "string" &&
    key === OWNER_KEY
  );
}
    
