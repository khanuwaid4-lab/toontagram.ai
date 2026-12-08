document.addEventListener("DOMContentLoaded", function () {
  const dpInput = document.getElementById("dpInput");
  const headerDp = document.getElementById("headerDp");
  const studioDp = document.getElementById("studioDp");
  const promptEl = document.getElementById("prompt");
  const styleEl = document.getElementById("style");
  const durationEl = document.getElementById("duration");
  const customMinEl = document.getElementById("customMinutes");
  const ratioEl = document.getElementById("aspectRatio");
  const genBtn = document.getElementById("generate");
  const mainStatus = document.getElementById("mainStatus");
  const subStatus = document.getElementById("subStatus");
  const videoWrap = document.getElementById("videoWrap");
  const player = document.getElementById("player");
  const stageCanvas = document.getElementById("stageCanvas");
  const downloadLink = document.getElementById("downloadLink");

  const DP_KEY = "toontagram_custom_dp";

  function applyDp(url) {
    if (!url) return;
    if (headerDp) headerDp.src = url;
    if (studioDp) studioDp.src = url;
  }

  try {
    const saved = localStorage.getItem(DP_KEY);
    if (saved) applyDp(saved);
  } catch (e) {}

  if (dpInput) {
    dpInput.addEventListener("change", function () {
      const file = dpInput.files && dpInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function () {
        applyDp(reader.result);
        try { localStorage.setItem(DP_KEY, reader.result); } catch (e) {}
        if (subStatus) subStatus.textContent = "DP set ho gayi hai.";
      };
      reader.readAsDataURL(file);
    });
  }

  function applyCanvasRatio(ratioStr) {
    if (!stageCanvas) return;
    const map = {
      "16:9": { w: 1280, h: 720 },
      "9:16": { w: 720, h: 1280 },
      "1:1": { w: 900, h: 900 },
      "4:5": { w: 880, h: 1100 }
    };
    const chosen = map[ratioStr] || map["16:9"];
    stageCanvas.width = chosen.w;
    stageCanvas.height = chosen.h;
  }

  function resolveDurationSec(text) {
    if (customMinEl && customMinEl.value !== "") {
      const mins = parseFloat(customMinEl.value);
      if (!isNaN(mins) && mins > 0) {
        return Math.min(3600, Math.max(5, Math.round(mins * 60)));
      }
    }
    const minMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:min|mins|minute|minutes|मिनट)/i);
    if (minMatch) {
      const mins = parseFloat(minMatch[1]);
      if (!isNaN(mins) && mins > 0) {
        return Math.min(3600, Math.max(5, Math.round(mins * 60)));
      }
    }
    const secMatch = text.match(/(\d+)\s*(?:sec|secs|second|seconds|सेकंड)/i);
    if (secMatch) {
      const secs = parseInt(secMatch[1], 10);
      if (!isNaN(secs) && secs > 0) {
        return Math.min(3600, Math.max(5, secs));
      }
    }
    return parseInt(durationEl ? durationEl.value : "10", 10) || 10;
  }

  let animTimer = null;

  function shadeSphere(ctx, x, y, r, hi, mid, lo) {
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.08, x, y, r);
    g.addColorStop(0, hi);
    g.addColorStop(0.55, mid);
    g.addColorStop(1, lo);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();  function getLocationTheme(text, style) {
    const q = (text + " " + style).toLowerCase();
    if (q.includes("space") || q.includes("moon") || q.includes("star") || q.includes("galaxy") || q.includes("rocket")) return "space";
    if (q.includes("ocean") || q.includes("sea") || q.includes("underwater") || q.includes("coral") || q.includes("fish")) return "ocean";
    if (q.includes("snow") || q.includes("ice") || q.includes("winter") || q.includes("barf")) return "snow";
    if (q.includes("candy") || q.includes("rainbow") || q.includes("magic") || q.includes("fairy") || q.includes("rang")) return "rainbow";
    if (q.includes("neon") || q.includes("cyber") || q.includes("city") || q.includes("party") || q.includes("disco")) return "neon";
    if (q.includes("sunset") || q.includes("desert") || q.includes("beach") || q.includes("island")) return "sunset";
    return "jungle";
  }

  const CHAR_CATALOG = [
    { kind: "baby_elephant", keys: ["elephant", "haathi", "hathi", "baby elephant"], hi: "#f8fafc", mid: "#94a3b8", lo: "#334155", outfit: "#06b6d4", move: "stomp" },
    { kind: "baby_lion",     keys: ["lion", "sher", "simba", "baby lion"],          hi: "#fef9c3", mid: "#f59e0b", lo: "#9a3412", outfit: "#ef4444", move: "bhangra" },
    { kind: "baby_panda",    keys: ["panda", "baby panda"],                          hi: "#ffffff", mid: "#cbd5e1", lo: "#1e293b", outfit: "#3b82f6", move: "groove" },
    { kind: "baby_bunny",    keys: ["bunny", "rabbit", "khargosh", "baby bunny"],    hi: "#fce7f3", mid: "#f472b6", lo: "#9d174d", outfit: "#14b8a6", move: "hop" },
    { kind: "baby_monkey",   keys: ["monkey", "bandar", "baby monkey"],              hi: "#ffedd5", mid: "#b45309", lo: "#451a03", outfit: "#eab308", move: "spin" },
    { kind: "baby_cat",      keys: ["cat", "kitty", "billi", "baby cat"],            hi: "#fff7ed", mid: "#fb923c", lo: "#9a3412", outfit: "#ec4899", move: "twist" },
    { kind: "baby_bear",     keys: ["bear", "bhalu", "teddy", "baby bear"],          hi: "#fef3c7", mid: "#92400e", lo: "#451a03", outfit: "#10b981", move: "groove" },
    { kind: "baby_frog",     keys: ["frog", "mendak", "baby frog"],                  hi: "#dcfce7", mid: "#22c55e", lo: "#14532d", outfit: "#f97316", move: "hop" },
    { kind: "baby_dino",     keys: ["dino", "dinosaur", "dragon", "baby dino"],      hi: "#d1fae5", mid: "#10b981", lo: "#064e3b", outfit: "#f43f5e", move: "stomp" },
    { kind: "unicorn",       keys: ["unicorn", "horse", "ghoda", "pony"],            hi: "#fae8ff", mid: "#e879f9", lo: "#701a75", outfit: "#38bdf8", move: "prance" },
    { kind: "owl",           keys: ["owl", "bird", "parrot", "eagle"],               hi: "#fef9c3", mid: "#d97706", lo: "#78350f", outfit: "#8b5cf6", move: "flap" },
    { kind: "robot",         keys: ["robot", "bot", "cyborg", "3d"],                 hi: "#e0f2fe", mid: "#38bdf8", lo: "#0369a1", outfit: "#a855f7", move: "robotic" }
  ];

  function hashText(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  function buildDancers(text, seed, canvasWidth) {
    const q = text.toLowerCase();
    const isBabyPrompt = q.includes("baby") || q.includes("cute") || q.includes("chhota") || q.includes("bachcha");
    const matched = [];

    CHAR_CATALOG.forEach(item => {
      if (item.keys.some(k => q.includes(k))) {
        matched.push(item);
      }
    });

    const promptHash = hashText(q || String(seed));
    const offset = (promptHash + seed) % CHAR_CATALOG.length;
    const rotated = CHAR_CATALOG.map((_, idx) => CHAR_CATALOG[(offset + idx) % CHAR_CATALOG.length]);

    const cast = [...matched, ...rotated.filter(c => !matched.includes(c))].slice(0, 4);
    const margin = Math.max(90, canvasWidth * 0.14);
    const usableW = Math.max(200, canvasWidth - margin * 2);
    const stepX = cast.length > 1 ? usableW / (cast.length - 1) : 0;

    return cast.map((c, i) => ({
      kind: c.kind,
      move: c.move,
      isBaby: isBabyPrompt || c.kind.startsWith("baby_"),
      baseX: cast.length > 1 ? margin + i * stepX : canvasWidth / 2,
      hi: c.hi,
      mid: c.mid,
      lo: c.lo,
      outfit: c.outfit
    }));
  }

  function drawColorfulLocation(ctx, w, h, theme, t) {
    const groundTop = Math.round(h * 0.72);
    const g = ctx.createLinearGradient(0, 0, 0, h);

    if (theme === "space") {
      g.addColorStop(0, "#090d2e");
      g.addColorStop(0.5, "#4c1d95");
      g.addColorStop(1, "#1e1b4b");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      shadeSphere(ctx, w * 0.8, h * 0.22, Math.min(w, h) * 0.11, "#fef08a", "#ec4899", "#581c87");
      for (let i = 0; i < 36; i++) {
        ctx.fillStyle = i % 3 === 0 ? "#fde047" : i % 3 === 1 ? "#38bdf8" : "#f472b6";
        ctx.beginPath();
        ctx.arc((i * 97 + Math.sin(t * 2 + i) * 8) % w, (i * 53) % groundTop, (i % 3) + 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#3b0764";
      ctx.fillRect(0, groundTop, w, h - groundTop);
    } else if (theme === "ocean") {
      g.addColorStop(0, "#06b6d4");
      g.addColorStop(0.55, "#0284c7");
      g.addColorStop(1, "#0f766e");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 18; i++) {
        ctx.strokeStyle = "rgba(255,255,255,0.45)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc((i * 83) % w, ((groundTop - ((t * 45 + i * 31) % Math.max(120, groundTop))) + groundTop) % groundTop, 5 + (i % 4) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = "#115e59";
      ctx.fillRect(0, groundTop, w, h - groundTop);
    } else if (theme === "snow") {
      g.addColorStop(0, "#38bdf8");
      g.addColorStop(0.55, "#bae6fd");
      g.addColorStop(1, "#f0f9ff");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 30; i++) {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc((i * 71 + Math.cos(t + i) * 10) % w, ((t * 50 + i * 47) % groundTop), 3 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(0, groundTop, w, h - groundTop);
    } else if (theme === "rainbow") {
      g.addColorStop(0, "#f472b6");
      g.addColorStop(0.45, "#a855f7");
      g.addColorStop(1, "#38bdf8");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      const bands = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#3b82f6", "#a855f7"];
      bands.forEach((col, idx) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(w * 0.5, groundTop, Math.min(w, h) * (0.25 + idx * 0.03), Math.PI, 0);
        ctx.stroke();
      });
      ctx.fillStyle = "#6d28d9";
      ctx.fillRect(0, groundTop, w, h - groundTop);
    } else if (theme === "neon") {
      g.addColorStop(0, "#09090b");
      g.addColorStop(0.55, "#1e1b4b");
      g.addColorStop(1, "#312e81");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      const neonColors = ["#22d3ee", "#f43f5e", "#a3e635", "#c084fc"];
      for (let i = 0; i < 8; i++) {
        const bx = ((i + 0.5) / 8) * w;
        const bh = 90 + ((i * 37) % 120);
        ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
        ctx.strokeStyle = neonColors[i % neonColors.length];
        ctx.lineWidth = 3;
        ctx.fillRect(bx - 28, groundTop - bh, 56, bh);
        ctx.strokeRect(bx - 28, groundTop - bh, 56, bh);
      }
      ctx.fillStyle = "#172554";
      ctx.fillRect(0, groundTop, w, h - groundTop);
    } else if (theme === "sunset") {
      g.addColorStop(0, "#fb7185");
      g.addColorStop(0.5, "#fb923c");
      g.addColorStop(1, "#fde047");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      shadeSphere(ctx, w * 0.5, groundTop - 40, Math.min(w, h) * 0.14, "#fef9c3", "#facc15", "#ea580c");
      ctx.fillStyle = "#9a3412";
      ctx.fillRect(0, groundTop, w, h - groundTop);
    } else {
      g.addColorStop(0, "#10b981");
      g.addColorStop(0.55, "#059669");
      g.addColorStop(1, "#064e3b");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      const sway = Math.sin(t * 2.5) * 10;
      const treeCols = ["#34d399", "#4ade80", "#a3e635", "#2dd4bf"];
      for (let i = 0; i < 6; i++) {
        const tx = ((i + 0.5) / 6) * w + sway;
        ctx.fillStyle = treeCols[i % treeCols.length];
        ctx.beginPath();
        ctx.arc(tx, groundTop - 55, Math.max(36, Math.min(w, h) * 0.08), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#065f46";
      ctx.fillRect(0, groundTop, w, h - groundTop);
    }

    return groundTop;  function getDanceMotion(d, idx, t) {
    switch (d.move) {
      case "hop":
        return { jumpY: Math.pow(Math.abs(Math.sin(t * 7.5 + idx * 1.3)), 1.4) * 36, sideX: Math.cos(t * 4.5 + idx) * 20, tilt: Math.sin(t * 7.5 + idx) * 0.18, scaleX: 1.08, scaleY: 0.94 };
      case "stomp":
        return { jumpY: Math.abs(Math.sin(t * 4.2 + idx * 0.8)) * 14, sideX: Math.sin(t * 2.5 + idx) * 14, tilt: Math.sin(t * 4.2 + idx) * 0.24, scaleX: 1.14, scaleY: 0.92 };
      case "spin":
        return { jumpY: Math.abs(Math.sin(t * 8 + idx)) * 26, sideX: Math.sin(t * 5.2 + idx * 1.4) * 28, tilt: Math.sin(t * 9 + idx) * 0.35, scaleX: 0.95 + Math.abs(Math.cos(t * 6 + idx)) * 0.12, scaleY: 1.04 };
      case "twist":
        return { jumpY: Math.abs(Math.sin(t * 6.5 + idx)) * 16, sideX: Math.sin(t * 7.5 + idx) * 24, tilt: Math.cos(t * 7.5 + idx) * 0.28, scaleX: 1.0, scaleY: 1.0 };
      case "robotic": {
        const step = Math.round(Math.abs(Math.sin(t * 4.8 + idx)) * 2);
        const dir = Math.round(Math.sin(t * 4.8 + idx));
        return { jumpY: step * 11, sideX: dir * 16, tilt: dir * 0.16, scaleX: 1.04, scaleY: 0.96 };
      }
      case "flap":
        return { jumpY: 14 + Math.sin(t * 8 + idx) * 18, sideX: Math.cos(t * 3.8 + idx) * 20, tilt: Math.sin(t * 8 + idx) * 0.22, scaleX: 1.06, scaleY: 0.96 };
      case "prance":
        return { jumpY: Math.abs(Math.sin(t * 6.2 + idx)) * 26, sideX: Math.sin(t * 3.2 + idx) * 20, tilt: Math.sin(t * 6.2 + idx) * 0.2, scaleX: 1.02, scaleY: 1.05 };
      default:
        return { jumpY: Math.abs(Math.sin(t * 6.5 + idx * 1.1)) * 22, sideX: Math.sin(t * 3.8 + idx * 1.2) * 18, tilt: Math.sin(t * 6.5 + idx * 1.1) * 0.16, scaleX: 1.06, scaleY: 0.98 };
    }
  }

  function drawLimbs(ctx, d, idx, t, s) {
    const legSwing = d.move === "robotic" ? Math.round(Math.sin(t * 4.8 + idx)) * 12 * s : Math.sin(t * 6.8 + idx) * 13 * s;
    const armSwing = d.move === "flap" ? Math.sin(t * 10 + idx) * 24 * s : d.move === "robotic" ? Math.round(Math.cos(t * 4.8 + idx)) * 18 * s : Math.cos(t * 7.5 + idx) * 16 * s;

    ctx.strokeStyle = d.lo;
    ctx.lineWidth = (d.kind.includes("elephant") || d.kind.includes("bear") || d.kind.includes("dino") ? 12 : 8) * s;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-10 * s, 14 * s);
    ctx.lineTo(-14 * s + legSwing, 34 * s);
    ctx.moveTo(10 * s, 14 * s);
    ctx.lineTo(14 * s - legSwing, 34 * s);
    ctx.stroke();

    ctx.strokeStyle = d.outfit;
    ctx.lineWidth = (d.kind === "robot" ? 9 : 7) * s;
    ctx.beginPath();
    ctx.moveTo(-18 * s, -4 * s);
    ctx.lineTo(-35 * s, (-22 + armSwing / Math.max(0.5, s)) * s);
    ctx.moveTo(18 * s, -4 * s);
    ctx.lineTo(35 * s, (-22 - armSwing / Math.max(0.5, s)) * s);
    ctx.stroke();
  }

  function drawBody(ctx, d, idx, t, s) {
    if (d.kind === "robot") {
      ctx.fillStyle = d.outfit;
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 2.5 * s;
      ctx.beginPath();
      ctx.roundRect(-21 * s, -16 * s, 42 * s, 34 * s, 6 * s);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fde047";
      ctx.fillRect(-10 * s, -8 * s, 20 * s, 8 * s);
      return;
    }
    if (d.kind.includes("elephant")) {
      shadeSphere(ctx, 0, 5 * s, 26 * s, "#f8fafc", d.mid, d.lo);
      ctx.fillStyle = d.outfit;
      ctx.fillRect(-20 * s, -4 * s, 40 * s, 14 * s);
      return;
    }
    if (d.kind.includes("frog")) {
      shadeSphere(ctx, 0, 8 * s, 22 * s, "#dcfce7", d.mid, d.lo);
      return;
    }
    if (d.kind.includes("monkey")) {
      ctx.strokeStyle = d.mid;
      ctx.lineWidth = 5 * s;
      ctx.beginPath();
      ctx.moveTo(-16 * s, 12 * s);
      ctx.quadraticCurveTo(-36 * s, (4 + Math.sin(t * 9 + idx) * 14) * s, -30 * s, -16 * s);
      ctx.stroke();
      shadeSphere(ctx, 0, 4 * s, 18 * s, "#ffedd5", d.outfit, d.lo);
      return;
    }
    shadeSphere(ctx, 0, 3 * s, 21 * s, "#ffffff", d.outfit, d.lo);
  }

  function drawHeadAndAccessories(ctx, d, idx, t, s) {
    const headR = d.isBaby ? 24 * s : 21 * s;
    const headY = (d.kind.includes("frog") ? -24 : -34) * s;

    if (d.kind.includes("lion")) {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ctx.fillStyle = "#c2410c";
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 26 * s, headY + Math.sin(a) * 26 * s, 8.5 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (d.kind.includes("elephant")) {
      ctx.fillStyle = d.mid;
      ctx.beginPath();
      ctx.ellipse(-25 * s, headY, 13 * s, 19 * s, -0.25, 0, Math.PI * 2);
      ctx.ellipse(25 * s, headY, 13 * s, 19 * s, 0.25, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.kind.includes("monkey") || d.kind.includes("bear")) {
      ctx.fillStyle = d.mid;
      ctx.beginPath();
      ctx.arc(-19 * s, headY - 15 * s, 9.5 * s, 0, Math.PI * 2);
      ctx.arc(19 * s, headY - 15 * s, 9.5 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.kind.includes("cat") || d.kind === "owl") {
      ctx.fillStyle = d.mid;
      ctx.beginPath();
      ctx.moveTo(-18 * s, headY - 10 * s);
      ctx.lineTo(-12 * s, headY - 28 * s);
      ctx.lineTo(-4 * s, headY - 16 * s);
      ctx.moveTo(18 * s, headY - 10 * s);
      ctx.lineTo(12 * s, headY - 28 * s);
      ctx.lineTo(4 * s, headY - 16 * s);
      ctx.fill();
    } else if (d.kind === "unicorn") {
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.moveTo(-5 * s, headY - 18 * s);
      ctx.lineTo(0, headY - 38 * s);
      ctx.lineTo(5 * s, headY - 18 * s);
      ctx.fill();
    } else if (d.kind.includes("bunny")) {
      ctx.fillStyle = d.mid;
      ctx.beginPath();
      ctx.ellipse(-9 * s, headY - 30 * s, 6.5 * s, 18 * s, -0.1, 0, Math.PI * 2);
      ctx.ellipse(9 * s, headY - 30 * s, 6.5 * s, 18 * s, 0.1, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.kind === "robot") {
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.moveTo(0, headY - 18 * s);
      ctx.lineTo(0, headY - 32 * s);
      ctx.stroke();
      ctx.fillStyle = "#f43f5e";
      ctx.beginPath();
      ctx.arc(0, headY - 34 * s, 5.5 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.kind.includes("dino")) {
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.moveTo(-10 * s, headY - 19 * s);
      ctx.lineTo(-4 * s, headY - 34 * s);
      ctx.lineTo(2 * s, headY - 19 * s);
      ctx.fill();
    } else if (d.kind.includes("frog")) {
      ctx.fillStyle = d.mid;
      ctx.beginPath();
      ctx.arc(-11 * s, headY - 16 * s, 8 * s, 0, Math.PI * 2);
      ctx.arc(11 * s, headY - 16 * s, 8 * s, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(-17 * s, headY - 16 * s, 8.5 * s, 0, Math.PI * 2);
      ctx.arc(17 * s, headY - 16 * s, 8.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    if (d.kind === "robot") {
      ctx.fillStyle = d.mid;
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.roundRect(-19 * s, headY - 17 * s, 38 * s, 32 * s, 6 * s);
      ctx.fill();
      ctx.stroke();
    } else {
      shadeSphere(ctx, 0, headY, headR, d.hi, d.mid, d.lo);
    }

    if (d.kind.includes("elephant")) {
      ctx.strokeStyle = d.mid;
      ctx.lineWidth = 8 * s;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, headY + 4 * s);
      ctx.quadraticCurveTo(8 * s, headY + 20 * s, (17 + Math.sin(t * 6 + idx) * 6) * s, headY + 14 * s);
      ctx.stroke();
    }

    const eyeR = (d.isBaby ? 4.4 : 3.4) * s;
    ctx.fillStyle = d.kind === "robot" ? "#38bdf8" : "#0f172a";
    ctx.beginPath();
    ctx.arc(-8 * s, headY - 2 * s, eyeR, 0, Math.PI * 2);
    ctx.arc(8 * s, headY - 2 * s, eyeR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(-9 * s, headY - 3.2 * s, eyeR * 0.35, 0, Math.PI * 2);
    ctx.arc(7 * s, headY - 3.2 * s, eyeR * 0.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = d.kind === "robot" ? "#e0f2fe" : "#0f172a";
    ctx.lineWidth = 2.4 * s;
    ctx.beginPath();
    ctx.arc(0, headY + 5 * s, 6.5 * s, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
  }
      function drawDancer(ctx, d, idx, t, groundY, canvasWidth) {
    const scale = Math.max(0.9, Math.min(1.65, canvasWidth / 640));
    const motion = getDanceMotion(d, idx, t);
    const x = d.baseX + motion.sideX * scale;

    ctx.fillStyle = "rgba(0,0,0,0.32)";
    ctx.beginPath();
    ctx.ellipse(x, groundY + 10 * scale, Math.max(14, (32 - motion.jumpY * 0.22) * scale), 9 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(x, groundY - motion.jumpY * scale);
    ctx.rotate(motion.tilt);
    ctx.scale(motion.scaleX, motion.scaleY);

    drawLimbs(ctx, d, idx, t, scale);
    drawBody(ctx, d, idx, t, scale);
    drawHeadAndAccessories(ctx, d, idx, t, scale);

    ctx.restore();
  }

  function startMusic(audioCtx, dest) {
    const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 880.0, 783.99];
    let step = 0;
    const timer = setInterval(() => {
      if (!audioCtx || audioCtx.state === "closed") return;
      try {
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(notes[step % notes.length], now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.11, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.31);
        step++;
      } catch (e) {}
    }, 340);

    return () => {
      clearInterval(timer);
      try { audioCtx.close(); } catch (e) {}
    };
  }

  if (!genBtn) return;

  genBtn.addEventListener("click", function () {
    const raw = (promptEl && promptEl.value ? promptEl.value : "").trim();
    const idea = raw || "3D baby elephant, baby lion, baby bunny and robot dancing in colorful jungle";
    const style = styleEl ? styleEl.value : "3D Cartoon";
    const chosenRatio = ratioEl ? ratioEl.value : "16:9";
    applyCanvasRatio(chosenRatio);

    const totalSec = resolveDurationSec(idea);
    const seed = Math.floor(Math.random() * 90000) + 10000;
    const theme = getLocationTheme(idea, style);
    const dancers = buildDancers(idea, seed, stageCanvas.width);

    if (animTimer) clearInterval(animTimer);

    genBtn.disabled = true;
    videoWrap.style.display = "block";
    player.style.display = "none";
    stageCanvas.style.display = "block";
    downloadLink.style.display = "none";
    mainStatus.textContent = "Creating your video... 0%";
    subStatus.textContent = totalSec + "s (" + chosenRatio + ") video render ho rahi hai...";

    const ctx = stageCanvas.getContext("2d");
    const tracks = [];

    const fps = totalSec >= 120 ? 12 : 18;
    const tickMs = totalSec >= 120 ? 120 : 80;

    try {
      if (typeof stageCanvas.captureStream === "function") {
        const vs = stageCanvas.captureStream(fps);
        if (vs) tracks.push(...vs.getVideoTracks());
      }
    } catch (e) {}

    let stopAudio = function () {};
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const audioCtx = new AudioCtx();
        if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
        const dest = audioCtx.createMediaStreamDestination();
        tracks.push(...dest.stream.getAudioTracks());
        stopAudio = startMusic(audioCtx, dest);
      }
    } catch (e) {}

    let recorder = null;
    const chunks = [];
    let finished = false;

    function complete() {
      if (finished) return;
      finished = true;
      if (animTimer) clearInterval(animTimer);
      stopAudio();

      if (chunks.length > 0) {
        const blob = new Blob(chunks, { type: "video/webm" });
        const url = URL.createObjectURL(blob);
        player.src = url;
        player.style.display = "block";
        stageCanvas.style.display = "none";
        downloadLink.href = url;
        downloadLink.download = "toontagram-" + chosenRatio.replace(":", "x") + ".webm";
        downloadLink.textContent = "⬇️ Download Video (" + chosenRatio + ")";
      } else {
        downloadLink.href = stageCanvas.toDataURL("image/png");
        downloadLink.download = "toontagram-scene.png";
        downloadLink.textContent = "⬇️ Download Scene";
      }
      downloadLink.style.display = "inline-block";
      mainStatus.textContent = "Video ready";
      subStatus.textContent = totalSec + "s (" + chosenRatio + ") video complete!";
      genBtn.disabled = false;
    }

    try {
      if (tracks.length > 0 && typeof MediaRecorder !== "undefined") {
        recorder = new MediaRecorder(new MediaStream(tracks));
        recorder.ondataavailable = e => { if (e.data && e.data.size > 0) chunks.push(e.data); };
        recorder.onstop = complete;
        recorder.start(1000);
      }
    } catch (e) {
      recorder = null;
    }

    const start = Date.now();
    const end = start + totalSec * 1000;

    function tick() {
      const now = Date.now();
      const t = Math.max(0, (now - start) / 1000);
      const pct = Math.min(100, Math.round((t / totalSec) * 100));

      const groundY = drawColorfulLocation(ctx, stageCanvas.width, stageCanvas.height, theme, t);
      dancers.forEach((d, i) => drawDancer(ctx, d, i, t, groundY, stageCanvas.width));

      const bannerH = Math.max(48, Math.round(stageCanvas.height * 0.08));
      ctx.fillStyle = "rgba(9,11,24,0.85)";
      ctx.fillRect(0, stageCanvas.height - bannerH, stageCanvas.width, bannerH);
      ctx.textAlign = "center";
      ctx.fillStyle = "#fde047";
      const fontSize = Math.max(14, Math.min(24, Math.round(stageCanvas.width * 0.022)));
      ctx.font = "bold " + fontSize + "px Arial";
      ctx.fillText(idea.slice(0, 72), stageCanvas.width / 2, stageCanvas.height - bannerH * 0.35);

      mainStatus.textContent = "Creating your video... " + pct + "%";
      subStatus.textContent = Math.min(totalSec, Math.ceil(t)) + "s / " + totalSec + "s (" + chosenRatio + ")";

      if (now >= end) {
        clearInterval(animTimer);
        if (recorder && recorder.state !== "inactive") {
          try { recorder.stop(); } catch (e) { complete(); }
          setTimeout(complete, 1000);
        } else {
          complete();
        }
      }
    }

    tick();
    animTimer = setInterval(tick, tickMs);
  });
});
      
                                           }
                                                                                          
                                          }
        
