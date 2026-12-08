document.addEventListener("DOMContentLoaded", function () {
  const $ = (id) => document.getElementById(id);
  const dpInput = $("dpInput"), headerDp = $("headerDp"), studioDp = $("studioDp");
  const promptEl = $("prompt"), styleEl = $("style"), durationEl = $("duration");
  const customMinEl = $("customMinutes"), ratioEl = $("aspectRatio"), genBtn = $("generate");
  const mainStatus = $("mainStatus"), subStatus = $("subStatus"), videoWrap = $("videoWrap");
  const player = $("player"), stageCanvas = $("stageCanvas"), downloadLink = $("downloadLink");

  const DP_KEY = "toontagram_custom_dp";
  const applyDp = (u) => {
    if (!u) return;
    if (headerDp) headerDp.src = u;
    if (studioDp) studioDp.src = u;
  };
  try { const s = localStorage.getItem(DP_KEY); if (s) applyDp(s); } catch (e) {}
  if (dpInput) {
    dpInput.addEventListener("change", () => {
      const f = dpInput.files && dpInput.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        applyDp(r.result);
        try { localStorage.setItem(DP_KEY, r.result); } catch (e) {}
        if (subStatus) subStatus.textContent = "DP set ho gayi hai.";
      };
      r.readAsDataURL(f);
    });
  }

  const RATIOS = {
    "16:9": [1280, 720],
    "9:16": [720, 1280],
    "1:1": [900, 900],
    "4:5": [880, 1100]
  };

  function setRatio(r) {
    if (!stageCanvas) return;
    const [w, h] = RATIOS[r] || RATIOS["16:9"];
    stageCanvas.width = w;
    stageCanvas.height = h;
  }

  function resolveSec(txt) {
    if (customMinEl && customMinEl.value.trim() !== "") {
      const m = parseFloat(customMinEl.value);
      if (!isNaN(m) && m > 0) return Math.min(3600, Math.max(5, Math.round(m * 60)));
    }
    const mm = txt.match(/(\d+(?:\.\d+)?)\s*(?:min|mins|minute|minutes|मिनट)/i);
    if (mm) return Math.min(3600, Math.max(5, Math.round(parseFloat(mm[1]) * 60)));
    const sm = txt.match(/(\d+)\s*(?:sec|secs|second|seconds|सेकंड)/i);
    if (sm) return Math.min(3600, Math.max(5, parseInt(sm[1], 10)));
    return parseInt(durationEl ? durationEl.value : "10", 10) || 10;
  }

  function cleanBannerText(raw) {
    const firstPart = (raw || "").split(/negative prompt|scary|realistic blood/i)[0].trim();
    return (firstPart || "3D Animal & Character Dance Party").slice(0, 70);
  }

  const CHARS = [
    ["elephant", ["elephant", "haathi", "hathi"], "#f8fafc", "#94a3b8", "#334155", "#06b6d4", "stomp"],
    ["lion",     ["lion", "sher", "simba"],          "#fef9c3", "#f59e0b", "#9a3412", "#ef4444", "bhangra"],
    ["dino",     ["dino", "dinosaur", "dragon"],     "#d1fae5", "#10b981", "#064e3b", "#f43f5e", "stomp"],
    ["bunny",    ["bunny", "rabbit", "khargosh"],    "#fce7f3", "#f472b6", "#9d174d", "#14b8a6", "hop"],
    ["frog",     ["frog", "mendak"],                 "#dcfce7", "#22c55e", "#14532d", "#f97316", "hop"],
    ["monkey",   ["monkey", "bandar"],               "#ffedd5", "#b45309", "#451a03", "#eab308", "spin"],
    ["bear",     ["bear", "bhalu", "teddy"],         "#fef3c7", "#92400e", "#451a03", "#10b981", "groove"],
    ["cat",      ["cat", "kitty", "billi"],            "#fff7ed", "#fb923c", "#9a3412", "#ec4899", "twist"],
    ["unicorn",  ["unicorn", "horse", "ghoda"],      "#fae8ff", "#e879f9", "#701a75", "#38bdf8", "prance"],
    ["owl",      ["owl", "bird", "parrot"],          "#fef9c3", "#d97706", "#78350f", "#8b5cf6", "flap"],
    ["robot",    ["robot", "bot", "cyborg"],         "#e0f2fe", "#38bdf8", "#0369a1", "#a855f7", "robotic"],
    ["panda",    ["panda"],                          "#ffffff", "#cbd5e1", "#1e293b", "#3b82f6", "groove"]
  ];

  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return Math.abs(h);
  }

  function getTheme(q) {
    if (/space|moon|star|galaxy|rocket/.test(q)) return "space";
    if (/ocean|sea|underwater|coral|fish/.test(q)) return "ocean";
    if (/snow|ice|winter|barf/.test(q)) return "snow";
    if (/candy|rainbow|magic|fairy|rang/.test(q)) return "rainbow";
    if (/neon|cyber|city|party|disco/.test(q)) return "neon";
    if (/sunset|desert|beach|island/.test(q)) return "sunset";
    return "jungle";
  }

  function buildCast(text, seed, cw) {
    const q = text.toLowerCase();
    const isBaby = /baby|cute|chhota|bachcha/.test(q);
    const matched = CHARS.filter((c) => c[1].some((k) => q.includes(k)));
    const off = (hashStr(q || String(seed)) + seed) % CHARS.length;
    const rot = CHARS.map((_, i) => CHARS[(off + i) % CHARS.length]);
    const list = [...matched, ...rot.filter((c) => !matched.includes(c))].slice(0, 4);
    const pad = Math.max(95, cw * 0.14);
    const span = Math.max(200, cw - pad * 2);
    return list.map((c, i) => ({
      kind: c[0], hi: c[2], mid: c[3], lo: c[4], outfit: c[5], move: c[6],
      isBaby,
      baseX: list.length > 1 ? pad + (i * span) / (list.length - 1) : cw / 2
    }));
  }

  function sphere(ctx, x, y, r, hi, mid, lo) {
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.08, x, y, r);
    g.addColorStop(0, hi); g.addColorStop(0.55, mid); g.addColorStop(1, lo);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }

  function drawCloud(ctx, x, y, s) {
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.beginPath();
    ctx.arc(x, y, 16 * s, 0, Math.PI * 2);
    ctx.arc(x + 15 * s, y - 5 * s, 19 * s, 0, Math.PI * 2);
    ctx.arc(x + 32 * s, y, 15 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawTree(ctx, x, gy, s, t, idx) {
    const sway = Math.sin(t * 2.2 + idx) * 5 * s;
    ctx.fillStyle = "#78350f";
    ctx.fillRect(x - 6 * s, gy - 44 * s, 12 * s, 44 * s);
    sphere(ctx, x + sway, gy - 62 * s, 26 * s, "#bbf7d0", "#22c55e", "#15803d");
    sphere(ctx, x - 16 * s + sway * 0.8, gy - 50 * s, 18 * s, "#dcfce7", "#4ade80", "#166534");
    sphere(ctx, x + 16 * s + sway * 0.8, gy - 50 * s, 18 * s, "#dcfce7", "#10b981", "#166534");
  }

  function drawBg(ctx, w, h, theme, t) {
    const gy = Math.round(h * 0.72);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    const palettes = {
      space:   ["#090d2e", "#3b0764", "#1e1b4b", "#2e1065"],
      ocean:   ["#06b6d4", "#0284c7", "#0369a1", "#0f766e"],
      snow:    ["#38bdf8", "#bae6fd", "#e0f2fe", "#cbd5e1"],
      rainbow: ["#f472b6", "#c084fc", "#38bdf8", "#5b21b6"],
      neon:    ["#09090b", "#1e1b4b", "#312e81", "#172554"],
      sunset:  ["#fb7185", "#fb923c", "#fde047", "#7c2d12"],
      jungle:  ["#38bdf8", "#86efac", "#4ade80", "#15803d"]
    }[theme] || ["#38bdf8", "#86efac", "#4ade80", "#15803d"];

    g.addColorStop(0, palettes[0]); g.addColorStop(0.58, palettes[1]); g.addColorStop(1, palettes[2]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

    const sc = Math.max(0.85, Math.min(1.5, w / 800));

    if (theme === "space") {
      sphere(ctx, w * 0.82, h * 0.2, 48 * sc, "#fef08a", "#f472b6", "#6b21a8");
      for (let i = 0; i < 32; i++) {
        ctx.fillStyle = i % 2 ? "#fde047" : "#67e8f9";
        ctx.beginPath(); ctx.arc((i * 103 + Math.sin(t * 2 + i) * 6) % w, (i * 47) % gy, (i % 2) + 2, 0, Math.PI * 2); ctx.fill();
      }
    } else if (theme === "rainbow") {
      ["#ef4444", "#f97316", "#facc15", "#22c55e", "#3b82f6", "#a855f7"].forEach((col, i) => {
        ctx.strokeStyle = col; ctx.lineWidth = 6 * sc;
        ctx.beginPath(); ctx.arc(w * 0.5, gy, Math.min(w, h) * (0.22 + i * 0.026), Math.PI, 0); ctx.stroke();
      });
      drawCloud(ctx, w * 0.16, h * 0.2, sc);
      drawCloud(ctx, w * 0.76, h * 0.18, sc);
    } else if (theme === "snow") {
      sphere(ctx, w * 0.85, h * 0.18, 36 * sc, "#ffffff", "#e0f2fe", "#7dd3fc");
      for (let i = 0; i < 26; i++) {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc((i * 79 + Math.cos(t + i) * 8) % w, (t * 45 + i * 41) % gy, 3.5 * sc, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      sphere(ctx, w * 0.15, h * 0.18, 38 * sc, "#fef9c3", "#facc15", "#f59e0b");
      drawCloud(ctx, w * 0.35, h * 0.16, sc);
      drawCloud(ctx, w * 0.72, h * 0.21, sc * 0.9);
      for (let i = 0; i < 4; i++) {
        const tx = ((i + 0.5) / 4) * w;
        drawTree(ctx, tx, gy, sc, t, i);
      }
    }

    ctx.fillStyle = palettes[3];
    ctx.fillRect(0, gy, w, h - gy);
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.fillRect(0, gy, w, 4);
    return gy;
  }

  function motionOf(d, i, t) {
    const s1 = Math.sin(t * 6.5 + i * 1.1), a1 = Math.abs(s1);
    if (d.move === "hop") return { jy: Math.pow(Math.abs(Math.sin(t * 7.5 + i * 1.3)), 1.4) * 34, sx: Math.cos(t * 4.5 + i) * 16, tilt: Math.sin(t * 7.5 + i) * 0.16, rx: 1.07, ry: 0.95 };
    if (d.move === "stomp") return { jy: Math.abs(Math.sin(t * 4.2 + i * 0.8)) * 12, sx: Math.sin(t * 2.5 + i) * 12, tilt: Math.sin(t * 4.2 + i) * 0.2, rx: 1.12, ry: 0.93 };
    if (d.move === "spin") return { jy: Math.abs(Math.sin(t * 8 + i)) * 24, sx: Math.sin(t * 5.2 + i * 1.4) * 22, tilt: Math.sin(t * 9 + i) * 0.3, rx: 0.96 + Math.abs(Math.cos(t * 6 + i)) * 0.1, ry: 1.04 };
    if (d.move === "robotic") {
      const st = Math.round(Math.abs(Math.sin(t * 4.8 + i)) * 2), dr = Math.round(Math.sin(t * 4.8 + i));
      return { jy: st * 10, sx: dr * 14, tilt: dr * 0.14, rx: 1.04, ry: 0.96 };
    }
    return { jy: a1 * 20, sx: Math.sin(t * 3.8 + i * 1.2) * 16, tilt: s1 * 0.15, rx: 1.06, ry: 0.98 };
  }

  function drawChar(ctx, d, i, t, gy, cw) {
    const sc = Math.max(0.9, Math.min(1.6, cw / 640));
    const m = motionOf(d, i, t);
    const x = d.baseX + m.sx * sc;
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath(); ctx.ellipse(x, gy + 9 * sc, Math.max(14, (30 - m.jy * 0.2) * sc), 8 * sc, 0, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.translate(x, gy - m.jy * sc);
    ctx.rotate(m.tilt);
    ctx.scale(m.rx, m.ry);

    const leg = (d.move === "robotic" ? Math.round(Math.sin(t * 4.8 + i)) * 11 : Math.sin(t * 6.8 + i) * 12) * sc;
    const arm = (d.move === "flap" ? Math.sin(t * 10 + i) * 22 : d.move === "robotic" ? Math.round(Math.cos(t * 4.8 + i)) * 16 : Math.cos(t * 7.5 + i) * 15) * sc;

    // Tail / Spikes behind body
    if (d.kind === "dino") {
      ctx.fillStyle = "#ef4444";
      [-8, -18, -28].forEach((py, k) => {
        ctx.beginPath();
        ctx.moveTo(-18 * sc, (py - 4) * sc);
        ctx.lineTo(-29 * sc, py * sc);
        ctx.lineTo(-18 * sc, (py + 4) * sc);
        ctx.fill();
      });
      ctx.strokeStyle = d.mid; ctx.lineWidth = 8 * sc; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-16 * sc, 10 * sc); ctx.quadraticCurveTo(-36 * sc, (14 + Math.sin(t * 6 + i) * 8) * sc, -44 * sc, 4 * sc); ctx.stroke();
    } else if (d.kind === "lion" || d.kind === "cat" || d.kind === "monkey") {
      ctx.strokeStyle = d.mid; ctx.lineWidth = 5 * sc; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-16 * sc, 10 * sc); ctx.quadraticCurveTo(-34 * sc, (2 + Math.sin(t * 8 + i) * 12) * sc, -30 * sc, -14 * sc); ctx.stroke();
    } else if (d.kind === "bunny") {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(-20 * sc, 10 * sc, 7 * sc, 0, Math.PI * 2); ctx.fill();
    }

    // Legs
    ctx.strokeStyle = d.lo; ctx.lineWidth = (/elephant|bear|dino/.test(d.kind) ? 12 : 8) * sc; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-10 * sc, 14 * sc); ctx.lineTo(-14 * sc + leg, 34 * sc); ctx.moveTo(10 * sc, 14 * sc); ctx.lineTo(14 * sc - leg, 34 * sc); ctx.stroke();

    // Arms
    ctx.strokeStyle = d.outfit; ctx.lineWidth = (d.kind === "robot" ? 9 : 7) * sc;
    ctx.beginPath(); ctx.moveTo(-18 * sc, -4 * sc); ctx.lineTo(-34 * sc, -20 * sc + arm); ctx.moveTo(18 * sc, -4 * sc); ctx.lineTo(34 * sc, -20 * sc - arm); ctx.stroke();

    // Distinct Body Shapes
    if (d.kind === "robot") {
      ctx.fillStyle = d.outfit; ctx.strokeStyle = "#e0f2fe"; ctx.lineWidth = 2.5 * sc;
      ctx.beginPath(); ctx.roundRect(-21 * sc, -16 * sc, 42 * sc, 34 * sc, 6 * sc); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fde047"; ctx.fillRect(-10 * sc, -8 * sc, 20 * sc, 8 * sc);
    } else if (d.kind === "elephant") {
      sphere(ctx, 0, 5 * sc, 26 * sc, "#f8fafc", d.mid, d.lo);
      ctx.fillStyle = d.outfit; ctx.fillRect(-20 * sc, -4 * sc, 40 * sc, 13 * sc);
    } else if (d.kind === "frog") {
      sphere(ctx, 0, 8 * sc, 23 * sc, "#dcfce7", d.mid, d.lo);
    } else if (d.kind === "dino") {
      sphere(ctx, 0, 5 * sc, 22 * sc, "#d1fae5", d.mid, d.lo);
      ctx.fillStyle = "#fef08a";
      ctx.beginPath(); ctx.ellipse(4 * sc, 6 * sc, 11 * sc, 14 * sc, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      sphere(ctx, 0, 4 * sc, 20 * sc, "#ffffff", d.outfit, d.lo);
    }

    // Distinct Head & Ears/Horns
    const hy = (d.kind === "frog" ? -24 : -34) * sc, hr = (d.isBaby ? 23 : 20) * sc;
    if (d.kind === "lion") {
      for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; ctx.fillStyle = "#c2410c"; ctx.beginPath(); ctx.arc(Math.cos(a) * 25 * sc, hy + Math.sin(a) * 25 * sc, 8 * sc, 0, Math.PI * 2); ctx.fill(); }
    } else if (d.kind === "elephant") {
      ctx.fillStyle = d.mid; ctx.beginPath(); ctx.ellipse(-25 * sc, hy, 13 * sc, 19 * sc, -0.25, 0, Math.PI * 2); ctx.ellipse(25 * sc, hy, 13 * sc, 19 * sc, 0.25, 0, Math.PI * 2); ctx.fill();
    } else if (d.kind === "bunny") {
      ctx.fillStyle = d.mid; ctx.beginPath(); ctx.ellipse(-9 * sc, hy - 30 * sc, 6.5 * sc, 18 * sc, -0.1, 0, Math.PI * 2); ctx.ellipse(9 * sc, hy - 30 * sc, 6.5 * sc, 18 * sc, 0.1, 0, Math.PI * 2); ctx.fill();
    } else if (d.kind === "robot") {
      ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 3 * sc; ctx.beginPath(); ctx.moveTo(0, hy - 18 * sc); ctx.lineTo(0, hy - 32 * sc); ctx.stroke();
      ctx.fillStyle = "#f43f5e"; ctx.beginPath(); ctx.arc(0, hy - 34 * sc, 5.5 * sc, 0, Math.PI * 2); ctx.fill();
    } else if (d.kind === "unicorn") {
      ctx.fillStyle = "#facc15"; ctx.beginPath(); ctx.moveTo(-5 * sc, hy - 18 * sc); ctx.lineTo(0, hy - 38 * sc); ctx.lineTo(5 * sc, hy - 18 * sc); ctx.fill();
    } else if (d.kind === "cat" || d.kind === "owl") {
      ctx.fillStyle = d.mid;
      ctx.beginPath();
      ctx.moveTo(-17 * sc, hy - 10 * sc); ctx.lineTo(-11 * sc, hy - 26 * sc); ctx.lineTo(-4 * sc, hy - 15 * sc);
      ctx.moveTo(17 * sc, hy - 10 * sc); ctx.lineTo(11 * sc, hy - 26 * sc); ctx.lineTo(4 * sc, hy - 15 * sc);
      ctx.fill();
    } else {
      ctx.fillStyle = d.mid; ctx.beginPath(); ctx.arc(-17 * sc, hy - 15 * sc, 8 * sc, 0, Math.PI * 2); ctx.arc(17 * sc, hy - 15 * sc, 8 * sc, 0, Math.PI * 2); ctx.fill();
    }

    if (d.kind === "robot") {
      ctx.fillStyle = d.mid; ctx.strokeStyle = "#e0f2fe"; ctx.lineWidth = 2 * sc;
      ctx.beginPath(); ctx.roundRect(-19 * sc, hy - 17 * sc, 38 * sc, 32 * sc, 6 * sc); ctx.fill(); ctx.stroke();
    } else {
      sphere(ctx, 0, hy, hr, d.hi, d.mid, d.lo);
    }

    if (d.kind === "elephant") {
      ctx.strokeStyle = d.mid; ctx.lineWidth = 8 * sc;
      ctx.beginPath(); ctx.moveTo(0, hy + 4 * sc); ctx.quadraticCurveTo(8 * sc, hy + 20 * sc, (17 + Math.sin(t * 6 + i) * 6) * sc, hy + 14 * sc); ctx.stroke();
    }

    const er = (d.isBaby ? 4.3 : 3.4) * sc;
    ctx.fillStyle = d.kind === "robot" ? "#38bdf8" : "#0f172a";
    ctx.beginPath(); ctx.arc(-8 * sc, hy - 2 * sc, er, 0, Math.PI * 2); ctx.arc(8 * sc, hy - 2 * sc, er, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(-9 * sc, hy - 3.2 * sc, er * 0.35, 0, Math.PI * 2); ctx.arc(7 * sc, hy - 3.2 * sc, er * 0.35, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = d.kind === "robot" ? "#e0f2fe" : "#0f172a"; ctx.lineWidth = 2.4 * sc;
    ctx.beginPath(); ctx.arc(0, hy + 5 * sc, 6.5 * sc, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
    ctx.restore();
  }

  function startBeat(actx, dest) {
    const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 880.0, 783.99];
    let step = 0;
    const id = setInterval(() => {
      if (!actx || actx.state === "closed") return;
      try {
        const now = actx.currentTime, osc = actx.createOscillator(), gain = actx.createGain();
        osc.type = "triangle"; osc.frequency.setValueAtTime(notes[step++ % notes.length], now);
        gain.gain.setValueAtTime(0.001, now); gain.gain.linearRampToValueAtTime(0.11, now + 0.03); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.connect(gain); gain.connect(dest); osc.start(now); osc.stop(now + 0.31);
      } catch (e) {}
    }, 340);
    return () => { clearInterval(id); try { actx.close(); } catch (e) {} };
  }

  let timer = null;
  if (!genBtn) return;

  genBtn.addEventListener("click", () => {
    const rawIdea = ((promptEl && promptEl.value) || "").trim();
    const idea = cleanBannerText(rawIdea);
    const ratio = (ratioEl && ratioEl.value) || "16:9";
    setRatio(ratio);

    const totalSec = resolveSec(idea);
    const seed = Math.floor(Math.random() * 90000) + 10000;
    const theme = getTheme((idea + " " + ((styleEl && styleEl.value) || "")).toLowerCase());
    const cast = buildCast(idea, seed, stageCanvas.width);

    if (timer) clearInterval(timer);
    genBtn.disabled = true;
    videoWrap.style.display = "block";
    player.style.display = "none";
    stageCanvas.style.display = "block";
    downloadLink.style.display = "none";
    mainStatus.textContent = "Creating your video... 0%";
    subStatus.textContent = totalSec + "s (" + ratio + ") video render ho rahi hai...";

    const ctx = stageCanvas.getContext("2d");
    const tracks = [];
    const fps = totalSec >= 120 ? 10 : 18;
    const stepMs = totalSec >= 120 ? 150 : 80;

    try { if (stageCanvas.captureStream) tracks.push(...stageCanvas.captureStream(fps).getVideoTracks()); } catch (e) {}

    let stopBeat = () => {};
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        const actx = new AC();
        if (actx.state === "suspended") actx.resume().catch(() => {});
        const dest = actx.createMediaStreamDestination();
        tracks.push(...dest.stream.getAudioTracks());
        stopBeat = startBeat(actx, dest);
      }
    } catch (e) {}

    const chunks = [];
    let recorder = null, done = false;

    function finish() {
      if (done) return;
      done = true;
      if (timer) clearInterval(timer);
      stopBeat();
      if (chunks.length) {
        const url = URL.createObjectURL(new Blob(chunks, { type: "video/webm" }));
        player.src = url; player.style.display = "block"; stageCanvas.style.display = "none";
        downloadLink.href = url; downloadLink.download = "toontagram-" + ratio.replace(":", "x") + ".webm";
        downloadLink.textContent = "⬇️ Download Video (" + ratio + ")";
      } else {
        downloadLink.href = stageCanvas.toDataURL("image/png");
        downloadLink.download = "toontagram-scene.png";
        downloadLink.textContent = "⬇️ Download Scene";
      }
      downloadLink.style.display = "inline-block";
      mainStatus.textContent = "Video ready";
      subStatus.textContent = totalSec + "s (" + ratio + ") video complete!";
      genBtn.disabled = false;
    }

    try {
      if (tracks.length && typeof MediaRecorder !== "undefined") {
        recorder = new MediaRecorder(new MediaStream(tracks));
        recorder.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
        recorder.onstop = finish;
        recorder.start(1000);
      }
    } catch (e) { recorder = null; }

    const start = Date.now(), end = start + totalSec * 1000;
    function frame() {
      const now = Date.now(), t = Math.max(0, (now - start) / 1000);
      const pct = Math.min(100, Math.round((t / totalSec) * 100));
      const gy = drawBg(ctx, stageCanvas.width, stageCanvas.height, theme, t);
      cast.forEach((d, idx) => drawChar(ctx, d, idx, t, gy, stageCanvas.width));

      const bh = Math.max(48, Math.round(stageCanvas.height * 0.08));
      ctx.fillStyle = "rgba(9,11,24,0.85)";
      ctx.fillRect(0, stageCanvas.height - bh, stageCanvas.width, bh);
      ctx.textAlign = "center"; ctx.fillStyle = "#fde047";
      ctx.font = "bold " + Math.max(14, Math.min(24, Math.round(stageCanvas.width * 0.022))) + "px Arial";
      ctx.fillText(idea, stageCanvas.width / 2, stageCanvas.height - bh * 0.35);

      mainStatus.textContent = "Creating your video... " + pct + "%";
      subStatus.textContent = Math.min(totalSec, Math.ceil(t)) + "s / " + totalSec + "s (" + ratio + ")";

      if (now >= end) {
        clearInterval(timer);
        if (recorder && recorder.state !== "inactive") {
          try { recorder.stop(); } catch (e) { finish(); }
          setTimeout(finish, 1000);
        } else finish();
      }
    }

    frame();
    timer = setInterval(frame, stepMs);
  });
});
