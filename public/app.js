import { initScene3D } from "./scene3d.js";
import { VoiceEngine } from "./voice.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const isObs = new URLSearchParams(location.search).get("mode") === "obs" || location.pathname === "/overlay";
if (isObs) document.body.classList.add("obs");

const voice = new VoiceEngine();
let scene3d = null;
try {
  scene3d = initScene3D($("scene3d"));
} catch {
  $("dock-msg").textContent = "WebGL 3D desteklenmiyor.";
}

let ws;
let bannerTimer = null;

function spawnFx(emoji, label, big = false) {
  const el = document.createElement("div");
  el.className = "fx-pop";
  el.style.left = `${22 + Math.random() * 56}%`;
  el.style.top = `${36 + Math.random() * 34}%`;
  if (big) el.style.fontSize = "19px";
  el.textContent = `${emoji} ${label}`;
  $("fx-layer").appendChild(el);
  setTimeout(() => el.remove(), 1400);
}

function showPortionBanner(chef, count) {
  const b = $("portion-banner");
  b.hidden = false;
  b.innerHTML = `<div>🌯 <b>${count}. PORSİYON HAZIR!</b><br><span style="font-size:14px;color:#fff">Usta: ${esc(chef)} 👨‍🍳</span></div>`;
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => (b.hidden = true), 2600);
}

function refreshRecButtons() {
  document.querySelectorAll(".rec-btn").forEach((b) => {
    const saved = voice.hasCustomClip(b.dataset.rec);
    b.classList.toggle("rec-saved", saved);
    if (saved && !b.textContent.startsWith("✅")) b.textContent = "✅ " + b.textContent.replace(/^🔴\s*/, "");
  });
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

  if (scene3d) scene3d.setState(s);

  if (s.currentKneader) {
    const k = s.currentKneader;
    $("kneader-badge").textContent = `${k.gender === "f" ? "👩" : "👨"} ${k.name} 3D tepside yoğuruyor!`;
  } else {
    $("kneader-badge").textContent = "Tepsi boş — sıraya gir!";
  }

  const qNames = (s.queue || []).map((q) => `${q.gender === "f" ? "👩" : "👨"} ${q.name}`).join(", ");
  $("queue-badge").textContent = s.queue?.length ? `⏳ Sıra (${s.queue.length}): ${qNames}` : "⏳ Sıra boş";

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
        spice: ["🌶️", `Acı istiyon mu abi? (${msg.user})`],
        lemon: ["🍋", `Limon sıkayım mı? (${msg.user})`],
        wrap: ["🌯", `${msg.user} Lavaş Combo!`],
        gift: ["🎁", `${msg.user}: ${msg.giftName}`],
        follow: ["🧑‍🍳", `${msg.user} sıraya girdi!`],
        gender_f: ["👩", `${msg.user} sıraya girdi!`],
        gender_m: ["👨", `${msg.user} sıraya girdi!`],
        chat: ["💬", msg.user],
      };
      const [em, lbl] = fxMap[msg.effect] || ["✨", msg.user];
      spawnFx(em, lbl, msg.effect === "gift" || msg.effect === "spice");
      if (scene3d) scene3d.triggerEffect(msg.effect);
      voice.play(msg.effect, msg.portionsMade);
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
  voice.setEnabled(!voice.soundOn);
  $("btn-sound").textContent = voice.soundOn ? "🔊 Ses & Replik Açık" : "🔇 Ses & Replik Aç";
  $("btn-sound").classList.toggle("sound-on", voice.soundOn);
  if (voice.soundOn) voice.speak("spice", true);
});

$("btn-voice-drawer").addEventListener("click", () => {
  $("voice-drawer").hidden = !$("voice-drawer").hidden;
  refreshRecButtons();
});

$("btn-rec-clear").addEventListener("click", () => {
  voice.clearCustomClips();
  document.querySelectorAll(".rec-btn").forEach((b) => {
    b.classList.remove("rec-saved");
    b.textContent = "🔴 " + b.textContent.replace(/^[✅🔴]\s*/, "");
  });
  $("dock-msg").textContent = "Özel ses kayıtları temizlendi.";
});

document.querySelectorAll(".rec-btn").forEach((btn) => {
  btn.addEventListener("click", async () => {
    try {
      const res = await voice.toggleRecord(btn.dataset.rec);
      if (res.recording) {
        btn.classList.add("recording");
        $("dock-msg").textContent = "🎙️ Kayıt alınıyor (maks. 4 sn)... bitirmek için tekrar tıklayın.";
        await res.done;
        btn.classList.remove("recording");
        refreshRecButtons();
        $("dock-msg").textContent = "✅ Ses kaydedildi! Ses açıkken otomatik çalacak.";
      }
    } catch (err) {
      btn.classList.remove("recording");
      $("dock-msg").textContent = "Mikrofon izni alınamadı: " + err.message;
    }
  });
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

refreshRecButtons();
connectWs();
