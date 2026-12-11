(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const isObs = new URLSearchParams(location.search).get("mode") === "obs" || location.pathname === "/overlay";
  if (isObs) document.body.classList.add("obs");

  let soundOn = false;
  let ws;
  let bannerTimer = null;

  function playBeep(freq, dur = 0.1) {
    if (!soundOn) return;
    try {
      const ctx = new AudioContext();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = freq; o.type = "triangle";
      g.gain.setValueAtTime(0.08, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      o.connect(g).connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + dur + 0.02);
    } catch { /* ignore */ }
  }

  function spawnFx(emoji, label, big = false) {
    const el = document.createElement("div");
    el.className = "fx-pop";
    el.style.left = `${22 + Math.random() * 56}%`;
    el.style.top = `${35 + Math.random() * 35}%`;
    if (big) el.style.fontSize = "19px";
    el.textContent = `${emoji} ${label}`;
    $("fx-layer").appendChild(el);
    setTimeout(() => el.remove(), 1350);

    const wrap = $("tray-wrap");
    wrap.classList.remove("shake", "big-shake");
    void wrap.offsetWidth;
    wrap.classList.add(big ? "big-shake" : "shake");
  }

  function showPortionBanner(chef, count) {
    const b = $("portion-banner");
    b.hidden = false;
    b.innerHTML = `<div>🌯 <b>${count}. PORSİYON HAZIR!</b><br><span style="font-size:14px;color:#fff">Son dokunuş: ${esc(chef)} 👨‍🍳</span></div>`;
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => (b.hidden = true), 2600);
    playBeep(660, 0.25);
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

    // Harç yoğruldukça görsel olarak hafif büyür
    const scale = 0.82 + (s.pct / 100) * 0.26;
    $("kofte-mound").style.transform = `scale(${scale.toFixed(2)})`;

    $("top-chefs").innerHTML = s.topChefs.length
      ? s.topChefs.map((c, i) => `<li><span>${i + 1}. ${esc(c.name)}</span><b>${c.points} p</b></li>`).join("")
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
          follow: ["🧑‍🍳", `${msg.user} katıldı!`],
          chat: ["💬", msg.user],
        };
        const [em, lbl] = fxMap[msg.effect] || ["✨", msg.user];
        spawnFx(em, lbl, msg.effect === "gift");
        playBeep(msg.effect === "gift" ? 520 : 320, 0.09);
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
    $("btn-sound").textContent = soundOn ? "🔊 Ses Açık" : "🔇 Ses Kapalı";
  });

  document.querySelectorAll("[data-sim]").forEach((b) => {
    b.addEventListener("click", () => {
      const k = b.dataset.sim;
      if (k === "like") send({ action: "sim_like", user: "AhmetUsta", count: 5 });
      if (k === "isot") send({ action: "sim_chat", user: "UrfaKral", text: "!isot" });
      if (k === "limon") send({ action: "sim_chat", user: "Zeynep34", text: "!limon" });
      if (k === "lavas") send({ action: "sim_chat", user: "MertCan", text: "!lavaş" });
      if (k === "gift") send({ action: "sim_gift", user: "VIP_Destek", giftName: "Çiğköfte Tepsisi", diamonds: 5 });
      if (k === "follow") send({ action: "sim_follow", user: "YeniÇırak" });
    });
  });

  connectWs();
})();
