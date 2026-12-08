document.addEventListener("DOMContentLoaded", function () {
  const dpInput = document.getElementById("dpInput");
  const headerDp = document.getElementById("headerDp");
  const studioDp = document.getElementById("studioDp");
  const promptEl = document.getElementById("prompt");
  const styleEl = document.getElementById("style");
  const durationEl = document.getElementById("duration");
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

  let animTimer = null;

  function shadeSphere(ctx, x, y, r, hi, mid, lo) {
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.08, x, y, r);
    g.addColorStop(0, hi);
    g.addColorStop(0.55, mid);
    g.addColorStop(1, lo);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function getTheme(text, style) {
    const q = (text + " " + style).toLowerCase();
    if (q.includes("space") || q.includes("moon") || q.includes("star")) return "space";
    if (q.includes("ocean") || q.includes("sea") || q.includes("water")) return "ocean";
    if (q.includes("snow") || q.includes("ice") || q.includes("winter")) return "snow";
    return "jungle";
  }

  function buildDancers(text, seed) {
    const q = text.toLowerCase();
    const all = ["lion", "panda", "bunny", "robot", "dragon"];
    const picked = [];
    if (q.includes("lion") || q.includes("sher")) picked.push("lion");
    if (q.includes("panda")) picked.push("panda");
    if (q.includes("bunny") || q.includes("rabbit")) picked.push("bunny");
    if (q.includes("robot") || q.includes("bot")) picked.push("robot");
    if (q.includes("dragon")) picked.push("dragon");

    const cast = picked.length > 0
      ? [...picked, ...all.filter(k => !picked.includes(k))].slice(0, 4)
      : [0, 1, 2, 3].map(i => all[(seed + i) % all.length]);

    const palettes = [
      { hi: "#fef08a", mid: "#f59e0b", lo: "#9a3412", outfit: "#ef4444" },
      { hi: "#ffffff", mid: "#cbd5e1", lo: "#1e293b", outfit: "#3b82f6" },
      { hi: "#fbcfe8", mid: "#f472b6", lo: "#9d174d", outfit: "#10b981" },
      { hi: "#bae6fd", mid: "#38bdf8", lo: "#0369a1", outfit: "#8b5cf6" },
      { hi: "#bbf7d0", mid: "#22c55e", lo: "#14532d", outfit: "#f97316" }
    ];

    return cast.map((kind, i) => {
      const p = palettes[(seed + i) % palettes.length];
      return { kind, baseX: 120 + i * 133, hi: p.hi, mid: p.mid, lo: p.lo, outfit: p.outfit };
    });
  }

  function drawBackground(ctx, w, h, theme, t) {
    if (theme === "space") {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#05081e");
      g.addColorStop(0.6, "#2e1065");
      g.addColorStop(1, "#1e1b4b");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 22; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#fde047" : "#38bdf8";
        ctx.beginPath();
        ctx.arc((i * 59) % w, (i * 37) % 240, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#31105f";
      ctx.fillRect(0, 265, w, 95);
    } else if (theme === "ocean") {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#0284c7");
      g.addColorStop(0.65, "#0d9488");
      g.addColorStop(1, "#115e59");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#134e4a";
      ctx.fillRect(0, 265, w, 95);
    } else if (theme === "snow") {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#1d4ed8");
      g.addColorStop(0.6, "#7dd3fc");
      g.addColorStop(1, "#e0f2fe");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#f1f5f9";
      ctx.fillRect(0, 265, w, 95);
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#047857");
      g.addColorStop(0.55, "#10b981");
      g.addColorStop(1, "#064e3b");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      const sway = Math.sin(t * 2.5) * 6;
      ctx.fillStyle = "#15803d";
      [70, 230, 410, 570].forEach(tx => {
        ctx.beginPath();
        ctx.arc(tx + sway, 240, 38, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = "#14532d";
      ctx.fillRect(0, 265, w, 95);
    }
  }

  function drawDancer(ctx, d, idx, t) {
    const beat = Math.abs(Math.sin(t * 6.5 + idx * 1.1));
    const jumpY = beat * 20;
    const sideX = Math.sin(t * 3.6 + idx * 1.2) * 16;
    const tilt = Math.sin(t * 6.5 + idx * 1.1) * 0.14;
    const x = d.baseX + sideX;
    const groundY = 268;

    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(x, groundY + 8, 30 - beat * 7, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(x, groundY - jumpY);
    ctx.rotate(tilt);

    const kick = Math.sin(t * 6.5 + idx) * 10;
    ctx.strokeStyle = d.lo;
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-10, 14);
    ctx.lineTo(-14 + kick, 34);
    ctx.moveTo(10, 14);
    ctx.lineTo(14 - kick, 34);
    ctx.stroke();

    const armY = -24 + Math.cos(t * 7.5 + idx) * 14;
    ctx.strokeStyle = d.outfit;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-19, -4);
    ctx.lineTo(-36, armY);
    ctx.moveTo(19, -4);
    ctx.lineTo(36, -48 - armY);
    ctx.stroke();

    shadeSphere(ctx, 0, 3, 21, "#ffffff", d.outfit, d.lo);

    const headY = -33;
    if (d.kind === "lion") {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ctx.fillStyle = "#c2410c";
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 25, headY + Math.sin(a) * 25, 8.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (d.kind === "bunny") {
      ctx.fillStyle = d.mid;
      ctx.beginPath();
      ctx.ellipse(-9, headY - 30, 6, 18, -0.1, 0, Math.PI * 2);
      ctx.ellipse(9, headY - 30, 6, 18, 0.1, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.kind === "robot") {
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, headY - 21);
      ctx.lineTo(0, headY - 34);
      ctx.stroke();
      ctx.fillStyle = "#f43f5e";
      ctx.beginPath();
      ctx.arc(0, headY - 36, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.kind === "dragon") {
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.moveTo(-10, headY - 19);
      ctx.lineTo(-4, headY - 33);
      ctx.lineTo(2, headY - 19);
      ctx.fill();
    } else {
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(-17, headY - 16, 8, 0, Math.PI * 2);
      ctx.arc(17, headY - 16, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    shadeSphere(ctx, 0, headY, 21, d.hi, d.mid, d.lo);

    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(-7.5, headY - 2, 3.2, 0, Math.PI * 2);
    ctx.arc(7.5, headY - 2, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, headY + 5, 6.5, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();

    ctx.restore();
  }

  function startMusic(audioCtx, dest) {
    const notes = [523.25, 659.25, 783.99, 1046.5, 880.0, 783.99, 659.25, 783.99];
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
    const idea = raw || "3D baby lion, panda, bunny and robot dancing";
    const style = styleEl ? styleEl.value : "3D Cartoon";
    const totalSec = parseInt(durationEl ? durationEl.value : "10", 10) || 10;
    const seed = Math.floor(Math.random() * 90000) + 10000;
    const theme = getTheme(idea, style);
    const dancers = buildDancers(idea, seed);

    if (animTimer) clearInterval(animTimer);

    genBtn.disabled = true;
    videoWrap.style.display = "block";
    player.style.display = "none";
    stageCanvas.style.display = "block";
    downloadLink.style.display = "none";
    mainStatus.textContent = "Creating your video... 0%";
    subStatus.textContent = "Dance stage chal rahi hai...";

    const ctx = stageCanvas.getContext("2d");
    const tracks = [];

    try {
      if (typeof stageCanvas.captureStream === "function") {
        const vs = stageCanvas.captureStream(18);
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
        downloadLink.download = "toontagram-video.webm";
        downloadLink.textContent = "⬇️ Download Video";
      } else {
        downloadLink.href = stageCanvas.toDataURL("image/png");
        downloadLink.download = "toontagram-scene.png";
        downloadLink.textContent = "⬇️ Download Scene";
      }
      downloadLink.style.display = "inline-block";
      mainStatus.textContent = "Video ready";
      subStatus.textContent = totalSec + "s video complete!";
      genBtn.disabled = false;
    }

    try {
      if (tracks.length > 0 && typeof MediaRecorder !== "undefined") {
        recorder = new MediaRecorder(new MediaStream(tracks));
        recorder.ondataavailable = e => { if (e.data && e.data.size > 0) chunks.push(e.data); };
        recorder.onstop = complete;
        recorder.start(250);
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

      drawBackground(ctx, stageCanvas.width, stageCanvas.height, theme, t);
      dancers.forEach((d, i) => drawDancer(ctx, d, i, t));

      ctx.fillStyle = "rgba(9,11,24,0.85)";
      ctx.fillRect(0, 305, stageCanvas.width, 55);
      ctx.textAlign = "center";
      ctx.fillStyle = "#fde047";
      ctx.font = "bold 15px Arial";
      ctx.fillText(idea.slice(0, 56), stageCanvas.width / 2, 338);

      mainStatus.textContent = "Creating your video... " + pct + "%";
      subStatus.textContent = Math.min(totalSec, Math.ceil(t)) + "s / " + totalSec + "s";

      if (now >= end) {
        clearInterval(animTimer);
        if (recorder && recorder.state !== "inactive") {
          try { recorder.stop(); } catch (e) { complete(); }
          setTimeout(complete, 900);
        } else {
          complete();
        }
      }
    }

    tick();
    animTimer = setInterval(tick, 80);
  });
});
                          
