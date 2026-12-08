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

  const CHARS = [
    ["baby_elephant", ["elephant", "haathi", "hathi"], "#f8fafc", "#94a3b8", "#334155", "#06b6d4", "stomp"],
    ["baby_lion",     ["lion", "sher", "simba"],          "#fef9c3", "#f59e0b", "#9a3412", "#ef4444", "bhangra"],
    ["baby_panda",    ["panda"],                          "#ffffff", "#cbd5e1", "#1e293b", "#3b82f6", "groove"],
    ["baby_bunny",    ["bunny", "rabbit", "khargosh"],    "#fce7f3", "#f472b6", "#9d174d", "#14b8a6", "hop"],
    ["baby_monkey",   ["monkey", "bandar"],               "#ffedd5", "#b45309", "#451a03", "#eab308", "spin"],
    ["baby_cat",      ["cat", "kitty", "billi"],            "#fff7ed", "#fb923c", "#9a3412", "#ec4899", "twist"],
    ["baby_bear",     ["bear", "bhalu", "teddy"],         "#fef3c7", "#92400e", "#451a03", "#10b981", "groove"],
    ["baby_frog",     ["frog", "mendak"],                 "#dcfce7", "#22c55e", "#14532d", "#f97316", "hop"],
    ["baby_dino",     ["dino", "dinosaur", "dragon"],     "#d1fae5", "#10b981", "#064e3b", "#f43f5e", "stomp"],
    ["unicorn",       ["unicorn", "horse", "ghoda"],      "#fae8ff", "#e879f9", "#701a75", "#38bdf8", "prance"],
    ["owl",           ["owl", "bird", "parrot"],          "#fef9c3", "#d97706", "#78350f", "#8b5cf6", "flap"],
    ["robot",         ["robot", "bot", "3d"],             "#e0f2fe", "#38bdf8", "#0369a1", "#a855f7", "robotic"]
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
    const pad = Math.max(90, cw * 0.14);
    const span = Math.max(200, cw - pad * 2);
    return list.map((c, i) => ({
      kind: c[0], hi: c[2], mid: c[3], lo: c[4], outfit: c[5], move: c[6],
      isBaby: isBaby || c[0].startsWith("baby_"),
      baseX: list.length > 1 ? pad + (i * span) / (list.length - 1) : cw / 2
    }));
  }

  function sphere(ctx, x, y, r, hi, mid, lo) {
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.08, x, y, r);
    g.addColorStop(0, hi); g.addColorStop(0.55, mid); g.addColorStop(1, lo);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }

  function drawBg(ctx, w, h, theme, t) {
    const gy = Math.round(h * 0.72);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    const palettes = {
      space:   ["#090d2e", "#4c1d95", "#1e1b4b", "#3b0764"],
      ocean:   ["#06b6d4", "#0284c7", "#0f766e", "#115e59"],
      snow:    ["#38bdf8", "#bae6fd", "#f0f9ff", "#e2e8f0"],
      rainbow: ["#f472b6", "#a855f7", "#38bdf8", "#6d28d9"],
      neon:    ["#09090b", "#1e1b4b", "#312e81", "#172554"],
      sunset:  ["#fb7185", "#fb923c", "#fde047", "#9a3412"],
      jungle:  ["#10b981", "#059669", "#064e3b", "#065f46"]
    }[theme] || ["#10b981", "#059669", "#064e3b", "#065f46"];

    g.addColorStop(0, palettes[0]); g.addColorStop(0.55, palettes[1]); g.addColorStop(1, palettes[2]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

    if (theme === "space") {
      sphere(ctx, w * 0.8, h * 0.22, Math.min(w, h) * 0.1, "#fef08a", "#ec4899", "#581c87");
      for (let i = 0; i < 30; i++) {
        ctx.fillStyle = i % 2 ? "#fde047" : "#38bdf8";
        ctx.beginPath(); ctx.arc((i * 97 + Math.sin(t * 2 + i) * 8) % w, (i * 53) % gy, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    } else if (theme === "rainbow") {
      ["#ef4444", "#f97316", "#eab308", "#22c55e", "#3b82f6", "#a855f7"].forEach((col, i) => {
        ctx.strokeStyle = col; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.arc(w * 0.5, gy, Math.min(w, h) * (0.24 + i * 0.03), Math.PI, 0); ctx.stroke();
      });
    } else if (theme === "snow") {
      for (let i = 0; i < 24; i++) {
        ctx.fillStyle = "#fff";
        ctx.beginPath(); ctx.arc((i * 71 + Math.cos(t + i) * 10) % w, (t * 48 + i * 47) % gy, 3.5, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      const sway = Math.sin(t * 2.5) * 10;
      const cols = ["#34d399", "#4ade80", "#a3e635", "#2dd4bf"];
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = cols[i % cols.length];
        ctx.beginPath(); ctx.arc(((i + 0.5) / 6) * w + sway, gy - 50, Math.max(34, Math.min(w, h) * 0.075), 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.fillStyle = palettes[3]; ctx.fillRect(0, gy, w, h - gy);
    return gy;
  }

  function motionOf(d, i, t) {
    const s1 = Math.sin(t * 6.5 + i * 1.1), a1 = Math.abs(s1);
    if (d.move === "hop") return { jy: Math.pow(Math.abs(Math.sin(t * 7.5 + i * 1.3)), 1.4) * 35, sx: Math.cos(t * 4.5 + i) * 18, tilt: Math.sin(t * 7.5 + i) * 0.18, rx: 1.08, ry: 0.94 };
    if (d.move === "stomp") return { jy: Math.abs(Math.sin(t * 4.2 + i * 0.8)) * 14, sx: Math.sin(t * 2.5 + i) * 14, tilt: Math.sin(t * 4.2 + i) * 0.24, rx: 1.14, ry: 0.92 };
    if (d.move === "spin") return { jy: Math.abs(Math.sin(t * 8 + i)) * 25, sx: Math.sin(t * 5.2 + i * 1.4) * 26, tilt: Math.sin(t * 9 + i) * 0.35, rx: 0.96 + Math.abs(Math.cos(t * 6 + i)) * 0.1, ry: 1.04 };
    if (d.move === "robotic") {
      const st = Math.round(Math.abs(Math.sin(t * 4.8 + i)) * 2), dr = Math.round(Math.sin(t * 4.8 + i));
      return { jy: st * 11, sx: dr * 16, tilt: dr * 0.16, rx: 1.04, ry: 0.96 };
    }
    return { jy: a1 * 22, sx: Math.sin(t * 3.8 + i * 1.2) * 18, tilt: s1 * 0.16, rx: 1.06, ry: 0.98 };
  }

  function drawChar(ctx, d, i, t, gy, cw) {
    const sc = Math.max(0.9, Math.min(1.65, cw / 640));
    const m = motionOf(d, i, t);
    const x = d.baseX + m.sx * sc;
    ctx.fillStyle = "rgba(0,0,0,0.32)";
    ctx.beginPath(); ctx.ellipse(x, gy + 10 * sc, Math.max(14, (32 - m.jy * 0.22) * sc), 9 * sc, 0, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.translate(x, gy - m.jy * sc);
    ctx.rotate(m.tilt);
    ctx.scale(m.rx, m.ry);

    const leg = (d.move === "robotic" ? Math.round(Math.sin(t * 4.8 + i)) * 12 : Math.sin(t * 6.8 + i) * 13) * sc;
    const arm = (d.move === "flap" ? Math.sin(t * 10 + i) * 24 : d.move === "robotic" ? Math.round(Math.cos(t * 4.8 + i)) * 18 : Math.cos(t * 7.5 + i) * 16) * sc;

    ctx.strokeStyle = d.lo; ctx.lineWidth = (/elephant|bear|dino/.test(d.kind) ? 12 : 8) * sc; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-10 * sc, 14 * sc); ctx.lineTo(-14 * sc + leg, 34 * sc); ctx.moveTo(10 * sc, 14 * sc); ctx.lineTo(14 * sc - leg, 34 * sc); ctx.stroke();

    ctx.strokeStyle = d.outfit; ctx.lineWidth = (d.kind === "robot" ? 9 : 7) * sc;
    ctx.beginPath(); ctx.moveTo(-18 * sc, -4 * sc); ctx.lineTo(-35 * sc, -22 * sc + arm); ctx.moveTo(18 * sc, -4 * sc); ctx.lineTo(35 * sc, -22 * sc - arm); ctx.stroke();

    if (d.kind === "robot") {
      ctx.fillStyle = d.outfit; ctx.strokeStyle = "#e0f2fe"; ctx.lineWidth = 2.5 * sc;
      ctx.beginPath(); ctx.roundRect(-21 * sc, -16 * sc, 42 * sc, 34 * sc, 6 * sc); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fde047"; ctx.fillRect(-10 * sc, -8 * sc, 20 * sc, 8 * sc);
    } else if (d.kind.includes("elephant")) {
      sphere(ctx, 0, 5 * sc, 26 * sc, "#f8fafc", d.mid, d.lo);
      ctx.fillStyle = d.outfit; ctx.fillRect(-20 * sc, -4 * sc, 40 * sc, 14 * sc);
    } else {
      sphere(ctx, 0, 4 * sc, 21 * sc, "#ffffff", d.outfit, d.lo);
    }

    const hy = (d.kind.includes("frog") ? -24 : -34) * sc, hr = (d.isBaby ? 24 : 21) * sc;
    if (d.kind.includes("lion")) {
      for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; ctx.fillStyle = "#c2410c"; ctx.beginPath(); ctx.arc(Math.cos(a) * 26 * sc, hy + Math.sin(a) * 26 * sc, 8.5 * sc, 0, Math.PI * 2); ctx.fill(); }
    } else if (d.kind.includes("elephant")) {
      ctx.fillStyle = d.mid; ctx.beginPath(); ctx.ellipse(-25 * sc, hy, 13 * sc, 19 * sc, -0.25, 0, Math.PI * 2); ctx.ellipse(25 * sc, hy, 13 * sc, 19 * sc, 0.25, 0, Math.PI * 2); ctx.fill();
    } else if (d.kind.includes("bunny")) {
      ctx.fillStyle = d.mid; ctx.beginPath(); ctx.ellipse(-9 * sc, hy - 30 * sc, 6.5 * sc, 18 * sc, -0.1, 0, Math.PI * 2); ctx.ellipse(9 * sc, hy - 30 * sc, 6.5 * sc, 18 * sc, 0.1, 0, Math.PI * 2); ctx.fill();
    } else if (d.kind === "robot") {
      ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 3 * sc; ctx.beginPath(); ctx.moveTo(0, hy - 18 * sc); ctx.lineTo(0, hy - 32 * sc); ctx.stroke();
      ctx.fillStyle = "#f43f5e"; ctx.beginPath(); ctx.arc(0, hy - 34 * sc, 5.5 * sc, 0, Math.PI * 2); ctx.fill();
    } else if (d.kind === "unicorn") {
      ctx.fillStyle = "#facc15"; ctx.beginPath(); ctx.moveTo(-5 * sc, hy - 18 * sc); ctx.lineTo(0, hy - 38 * sc); ctx.lineTo(5 * sc, hy - 18 * sc); ctx.fill();
    } else {
      ctx.fillStyle = d.mid; ctx.beginPath(); ctx.arc(-18 * sc, hy - 15 * sc, 8.5 * sc, 0, Math.PI * 2); ctx.arc(18 * sc, hy - 15 * sc, 8.5 * sc, 0, Math.PI * 2); ctx.fill();
    }

    if (d.kind === "robot") {
      ctx.fillStyle = d.mid; ctx.strokeStyle = "#e0f2fe"; ctx.lineWidth = 2 * sc;
      ctx.beginPath(); ctx.roundRect(-19 * sc, hy - 17 * sc, 38 * sc, 32 * sc, 6 * sc); ctx.fill(); ctx.stroke();
    } else {
      sphere(ctx, 0, hy, hr, d.hi, d.mid, d.lo);
    }

    if (d.kind.includes("elephant")) {
      ctx.strokeStyle = d.mid; ctx.lineWidth = 8 * sc;
      ctx.beginPath(); ctx.moveTo(0, hy + 4 * sc); ctx.quadraticCurveTo(8 * sc, hy + 20 * sc, (17 + Math.sin(t * 6 + i) * 6) * sc, hy + 14 * sc); ctx.stroke();
    }

    const er = (d.isBaby ? 4.4 : 3.4) * sc;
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
    const idea = ((promptEl && promptEl.value) || "").trim() || "3D baby elephant, baby lion, baby bunny and robot dancing in colorful jungle";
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
    const fps = totalSec >= 120 ? 12 : 18;
    const stepMs = totalSec >= 120 ? 120 : 80;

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
      ctx.fillText(idea.slice(0, 72), stageCanvas.width / 2, stageCanvas.height - bh * 0.35);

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
        
