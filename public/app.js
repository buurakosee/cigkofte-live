(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const isObs = new URLSearchParams(location.search).get("mode") === "obs" || location.pathname === "/overlay";
  if (isObs) document.body.classList.add("obs");

  let soundOn = false;
  let audioCtx = null;
  let ws;
  let bannerTimer = null;

  function getAudio() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  // WebAudio prosedürel ses efektleri (harici dosya gerektirmez)
  function playSfx(effect) {
    if (!soundOn) return;
    try {
      const ctx = getAudio();
      const t = ctx.currentTime;

      if (effect === "knead" || effect === "chat" || effect === "gender_f" || effect === "gender_m") {
        // Ritmik çiğköfte yoğurma / şaplak sesi
        [0, 0.14].forEach((d) => {
          const osc = ctx.createOscillator(), g = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(160, t + d);
          osc.frequency.exponentialRampToValueAtTime(55, t + d + 0.09);
          g.gain.setValueAtTime(0.18, t + d);
          g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.1);
          osc.connect(g).connect(ctx.destination);
          osc.start(t + d); osc.stop(t + d + 0.11);
        });
      } else if (effect === "spice") {
        // İsot cızırtısı (filtreli beyaz gürültü)
        const buf = ctx.createBuffer(1, ctx.sampleRate * 0.25, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource(); src.buffer = buf;
        const filt = ctx.createBiquadFilter(); filt.type = "bandpass"; filt.frequency.value = 3200;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.15, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
        src.connect(filt).connect(g).connect(ctx.destination);
        src.start(t);
      } else if (effect === "lemon") {
        // Limon sıçrama sesi
        const osc = ctx.createOscillator(), g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(520, t);
        osc.frequency.exponentialRampToValueAtTime(1180, t + 0.12);
        g.gain.setValueAtTime(0.12, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        osc.connect(g).connect(ctx.destination);
        osc.start(t); osc.stop(t + 0.15);
      } else if (effect === "gift" || effect === "follow" || effect === "wrap") {
        // Parlak arpej melodisi
        const notes = effect === "gift" ? [523, 659, 784, 1046] : [440, 554, 659];
        notes.forEach((f, i) => {
          const osc = ctx.createOscillator(), g = ctx.createGain();
          osc.type = "triangle"; osc.frequency.value = f;
          g.gain.setValueAtTime(0.11, t + i * 0.06);
          g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.06 + 0.18);
          osc.connect(g).connect(ctx.destination);
          osc.start(t + i * 0.06); osc.stop(t + i * 0.06 + 0.2);
        });
      } else if (effect === "portion") {
        // Porsiyon hazır restoran zili + akor
        [784, 987, 1175].forEach((f, i) => {
          const osc = ctx.createOscillator(), g = ctx.createGain();
          osc.type = "sine"; osc.frequency.value = f;
          g.gain.setValueAtTime(0.14, t + i * 0.07);
          g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.45);
          osc.connect(g).connect(ctx.destination);
          osc.start(t + i * 0.07); osc.stop(t + i * 0.07 + 0.46);
        });
      }
    } catch { /* ignore */ }
  }

  // 2D Kadın / Erkek Çiğköfte Ustası SVG çizici (tepsi başında el hareketli veya kuyrukta)
  function characterSvg(gender, withArms = true) {
    const isF = gender === "f";
    const apron = isF ? "#e11d48" : "#2563eb";
    const shirt = isF ? "#fda4af" : "#93c5fd";
    const skin = "#f5cba7";

    const hairBack = isF
      ? `<path d="M47 26 Q42 56 50 62 L96 62 Q104 56 99 26 Z" fill="#3e2723"/>`
      : "";
    const hairFront = isF
      ? `<path d="M51 28 Q73 8 95 28 Q84 19 73 22 Q62 19 51 28 Z" fill="#3e2723"/>
         <rect x="52" y="18" width="42" height="7" rx="3.5" fill="#e11d48"/>`
      : `<path d="M52 27 Q73 10 94 27 Q85 20 73 20 Q61 20 52 27 Z" fill="#1f2937"/>
         <path d="M54 19 Q73 6 92 19 Z" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>
         <path d="M65 40 Q73 37 81 40" stroke="#1f2937" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;

    const eyesAndSmile = `
      <circle cx="66" cy="32" r="2.3" fill="#111827"/>
      <circle cx="80" cy="32" r="2.3" fill="#111827"/>
      <path d="M67 43 Q73 48 79 43" stroke="#991b1b" stroke-width="2" fill="none" stroke-linecap="round"/>`;

    const arms = withArms ? `
      <g class="arm-left">
        <path d="M50 62 Q34 78 52 98" stroke="${skin}" stroke-width="11" stroke-linecap="round" fill="none"/>
        <circle cx="54" cy="100" r="8" fill="${skin}" stroke="#d97706" stroke-width="1.2"/>
      </g>
      <g class="arm-right">
        <path d="M96 62 Q112 78 94 98" stroke="${skin}" stroke-width="11" stroke-linecap="round" fill="none"/>
        <circle cx="92" cy="100" r="8" fill="${skin}" stroke="#d97706" stroke-width="1.2"/>
      </g>` : "";

    return `<svg class="${withArms ? "kneader-svg" : ""}" viewBox="0 0 146 118">
      ${hairBack}
      <path d="M46 92 L51 56 Q73 50 95 56 L100 92 Z" fill="${shirt}"/>
      <path d="M56 58 L90 58 L94 96 L52 96 Z" fill="${apron}" stroke="#ffffff" stroke-width="1.5"/>
      <g class="kneader-head">
        <circle cx="73" cy="33" r="20" fill="${skin}" stroke="#e0ac69" stroke-width="1.5"/>
        ${eyesAndSmile}
        ${hairFront}
      </g>
      ${arms}
    </svg>`;
  }

  function triggerKneadAnim(big = false) {
    const wrap = $("tray-wrap");
    wrap.classList.remove("kneading", "shake", "big-shake");
    void wrap.offsetWidth;
    wrap.classList.add("kneading", big ? "big-shake" : "shake");
  }

  function spawnFx(emoji, label, big = false) {
    const el = document.createElement("div");
    el.className = "fx-pop";
    el.style.left = `${22 + Math.random() * 56}%`;
    el.style.top = `${42 + Math.random() * 32}%`;
    if (big) el.style.fontSize = "19px";
    el.textContent = `${emoji} ${label}`;
    $("fx-layer").appendChild(el);
    setTimeout(() => el.remove(), 1350);
    triggerKneadAnim(big);
  }

  function showPortionBanner(chef, count) {
    const b = $("portion-banner");
    b.hidden = false;
    b.innerHTML = `<div>🌯 <b>${count}. PORSİYON HAZIR!</b><br><span style="font-size:14px;color:#fff">Usta: ${esc(chef)} 👨‍🍳</span></div>`;
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => (b.hidden = true), 2600);
    playSfx("portion");
  }

  function renderState(s, conn, demoActive) {
    if (!s) return;
    $("lvl-name").textContent = `Seviye ${s.level} · ${s.levelName}`;
    $("portions").textContent = s.portions;
    $("combo").textContent = `${s.combo}x`;

    $("knead-txt").textContent = `${s.progress} / ${s.goal} (%${s.pct})`;
    $("knead-bar").style.width = `${s.pct}%`;
    $("spice-txt").textContent = `%${s.spice}`;
    $("spice-bar").style.width = `${s.spice}%`;

    // Aktif yoğuran 2D karakter
    if (s.currentKneader) {
      const k = s.currentKneader;
      $("kneader-stage").innerHTML = `
        <div class="kneader-badge">${k.gender === "f" ? "👩" : "👨"} ${esc(k.name)} yoğuruyor!</div>
        ${characterSvg(k.gender, true)}`;
    } else {
      $("kneader-stage").innerHTML = `<div class="kneader-empty">Tepsi boş — sıraya girmek için beğeni/yorum at!</div>`;
    }

    // Sıradaki çıraklar kuyruğu
    $("queue-list").innerHTML = s.queue && s.queue.length
      ? s.queue.map((q) => `<div class="q-char">${characterSvg(q.gender, false)}<span>${esc(q.name)}</span></div>`).join("")
      : `<span style="font-size:11px;color:#94a3b8">Sırada kimse yok</span>`;

    $("top-chefs").innerHTML = s.topChefs.length
      ? s.topChefs.map((c, i) => `<li><span>${c.gender === "f" ? "👩" : "👨"} ${i + 1}. ${esc(c.name)}</span><b>${c.points} p</b></li>`).join("")
      : `<li style="color:#94a3b8">Henüz etkileşim yok</li>`;

    $("feed").innerHTML = s.feed.length
      ? s.feed.map((f) => `<li><span>${f.emoji}</span><span class="u">${esc(f.user)}</span><span>${esc(f.text)}</span></li>`).join("")
      : `<li style="color:#94a3b8">Canlı yayın veya simülatör bekleniyor...</li>`;

    if (conn) {
      const pill = $("conn-pill");
      const map = {
        connected: ["on", `Canlı: @${conn.username}`],
        connecting: ["wait", `Bağlanıyor (@${conn.username})...`],
        error: ["err", "Hata"],
        disconnected: ["off", "Bağlı değil"],
      };
      const [cls, txt] = map[conn.status] || map.disconnected;
      pill.className = `badge ${cls}`;
      pill.textContent = txt;
      $("btn-disc").hidden = conn.status !== "connected" && conn.status !== "connecting";
      if (conn.error) $("dock-msg").textContent = conn.error;
    }

    if (demoActive !== undefined) {
      $("btn-demo").textContent = demoActive ? "⏹ Demoyu Durdur" : "🤖 Otomatik Demo";
    }
  }

  function connectWs() {
    const proto = location.protocol === "https:" ? "wss:" : "ws:";
    ws = new WebSocket(`${proto}//${location.host}`);
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.type === "state") renderState(msg.state, msg.connection, msg.demoActive);
      if (msg.type === "event") {
        renderState(msg.state, msg.connection);
        const fxMap = {
          knead: ["❤️", `${msg.user}`],
          spice: ["🌶️", `${msg.user} +İsot`],
          lemon: ["🍋", `${msg.user} +Limon`],
          wrap: ["🌯", `${msg.user} Combo!`],
          gift: ["🎁", `${msg.user}: ${msg.giftName}`],
          follow: ["🧑‍🍳", `${msg.user} sırada!`],
          gender_f: ["👩", `${msg.user} sıraya girdi!`],
          gender_m: ["👨", `${msg.user} sıraya girdi!`],
          chat: ["💬", msg.user],
        };
        const [em, lbl] = fxMap[msg.effect] || ["✨", msg.user];
        spawnFx(em, lbl, msg.effect === "gift");
        playSfx(msg.effect);
        if (msg.portionsMade > 0) showPortionBanner(msg.user, msg.state.portions);
      }
      if (msg.type === "error") $("dock-msg").textContent = msg.error;
    };
    ws.onclose = () => setTimeout(connectWs, 1500);
  }

  const send = (obj) => ws && ws.readyState === 1 && ws.send(JSON.stringify(obj));

  $("conn-form").addEventListener("submit", (e) => {
    e.preventDefault();
    $("dock-msg").textContent = "";
    send({ action: "connect", username: $("tt-user").value });
  });
  $("btn-disc").addEventListener("click", () => send({ action: "disconnect" }));
  $("btn-reset").addEventListener("click", () => send({ action: "reset" }));
  $("btn-demo").addEventListener("click", () => send({ action: "demo_toggle" }));

  $("btn-obs").addEventListener("click", async () => {
    const url = `${location.origin}/?mode=obs`;
    await navigator.clipboard.writeText(url);
    $("dock-msg").textContent = `OBS Tarayıcı Kaynağı linki kopyalandı: ${url}`;
  });
  $("btn-sound").addEventListener("click", () => {
    soundOn = !soundOn;
    if (soundOn) { getAudio(); playSfx("lemon"); }
    $("btn-sound").textContent = soundOn ? "🔊 Ses Açık" : "🔇 Ses Kapalı (Aç)";
    $("btn-sound").classList.toggle("sound-on", soundOn);
  });

  document.querySelectorAll("[data-sim]").forEach((b) => {
    b.addEventListener("click", () => {
      const k = b.dataset.sim;
      if (k === "kadin") send({ action: "sim_chat", user: "Elif_34", text: "!kadın", gender: "f" });
      if (k === "erkek") send({ action: "sim_chat", user: "BurakUsta", text: "!erkek", gender: "m" });
      if (k === "like") send({ action: "sim_like", user: "Ayşe_34", count: 5 });
      if (k === "isot") send({ action: "sim_chat", user: "UrfaKral", text: "!isot" });
      if (k === "limon") send({ action: "sim_chat", user: "Zeynep34", text: "!limon" });
      if (k === "lavas") send({ action: "sim_chat", user: "MertCan", text: "!lavaş" });
      if (k === "gift") send({ action: "sim_gift", user: "VIP_Merve", giftName: "Çiğköfte Tepsisi", diamonds: 5, gender: "f" });
      if (k === "follow") send({ action: "sim_follow", user: "YeniÇırak" });
    });
  });

  connectWs();
})();
