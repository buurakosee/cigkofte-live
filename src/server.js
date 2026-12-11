import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";
import { WebcastPushConnection } from "tiktok-live-connector";
import { CigkofteGame } from "./game.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, "../public");
const THREE_DIR = path.resolve(__dirname, "../node_modules/three/build");

export function createCigkofteServer(port = Number(process.env.PORT) || 3456) {
  const game = new CigkofteGame();
  let tiktokConn = null;
  let connection = { status: "disconnected", username: "", error: "" };
  let demoTimer = null;

  const server = http.createServer((req, res) => {
    const urlPath = (req.url || "/").split("?")[0];
    let target;
    if (urlPath.startsWith("/vendor/")) {
      const rel = urlPath.slice("/vendor/".length).replace(/^\/+/, "");
      target = path.resolve(THREE_DIR, rel);
      if (!target.startsWith(THREE_DIR) || !fs.existsSync(target) || fs.statSync(target).isDirectory()) {
        res.writeHead(404);
        return res.end("Not found");
      }
    } else {
      const file = urlPath === "/overlay" || urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
      target = path.resolve(PUBLIC_DIR, file);
      if (!target.startsWith(PUBLIC_DIR) || !fs.existsSync(target) || fs.statSync(target).isDirectory()) {
        res.writeHead(404);
        return res.end("Not found");
      }
    }
    const ext = path.extname(target);
    const mime = ext === ".html" ? "text/html; charset=utf-8"
      : ext === ".js" ? "application/javascript; charset=utf-8"
      : ext === ".css" ? "text/css; charset=utf-8"
      : ext === ".svg" ? "image/svg+xml" : "application/octet-stream";
    res.writeHead(200, { "Content-Type": mime });
    fs.createReadStream(target).pipe(res);
  });

  const wss = new WebSocketServer({ server });

  function broadcast(type, payload) {
    const msg = JSON.stringify({ type, ...payload, connection });
    for (const client of wss.clients) {
      if (client.readyState === 1) client.send(msg);
    }
  }

  function disconnectTikTok() {
    if (tiktokConn) {
      try { tiktokConn.disconnect(); } catch { /* ignore */ }
      tiktokConn = null;
    }
    connection = { status: "disconnected", username: "", error: "" };
    broadcast("state", { state: game.snapshot() });
  }

  async function connectTikTok(rawUsername) {
    const username = String(rawUsername || "").trim().replace(/^@+/, "");
    if (!username) throw new Error("TikTok kullanıcı adı girin.");
    disconnectTikTok();
    connection = { status: "connecting", username, error: "" };
    broadcast("state", { state: game.snapshot() });

    const conn = new WebcastPushConnection(username, { enableExtendedGiftInfo: true });
    tiktokConn = conn;

    conn.on("like", (d) => broadcast("event", game.handleLike(d.uniqueId || d.nickname, d.likeCount || 1)));
    conn.on("chat", (d) => broadcast("event", game.handleChat(d.uniqueId || d.nickname, d.comment)));
    conn.on("gift", (d) => {
      if (d.giftType === 1 && !d.repeatEnd) return; // Combo hediyenin bitişini bekle
      broadcast("event", game.handleGift(d.uniqueId || d.nickname, d.giftName || "Hediye", d.diamondCount || 1, d.repeatCount || 1));
    });
    conn.on("follow", (d) => broadcast("event", game.handleFollow(d.uniqueId || d.nickname)));
    conn.on("streamEnd", () => {
      connection = { status: "disconnected", username, error: "Canlı yayın sona erdi." };
      broadcast("state", { state: game.snapshot() });
    });
    conn.on("disconnected", () => {
      if (tiktokConn === conn) {
        connection = { status: "disconnected", username, error: "" };
        broadcast("state", { state: game.snapshot() });
      }
    });

    try {
      await conn.connect();
      connection = { status: "connected", username, error: "" };
      broadcast("state", { state: game.snapshot() });
    } catch (err) {
      connection = { status: "error", username, error: err.message || "Yayına bağlanılamadı (yayın kapalı olabilir)." };
      tiktokConn = null;
      broadcast("state", { state: game.snapshot() });
    }
  }

  function stopDemo() {
    if (demoTimer) { clearInterval(demoTimer); demoTimer = null; }
  }

  function startDemo() {
    stopDemo();
    const users = ["AhmetUsta", "Zeynep34", "MertCan", "Ece_Live", "UrfaKral"];
    const cmds = ["!isot", "!limon", "!lavaş", "Eline sağlık usta!", "!isot", "Acısı bol olsun!"];
    let tick = 0;
    demoTimer = setInterval(() => {
      const u = users[tick % users.length];
      const r = tick % 5;
      if (r === 0 || r === 2) broadcast("event", game.handleLike(u, 4));
      else if (r === 1) broadcast("event", game.handleChat(u, cmds[tick % cmds.length]));
      else if (r === 3) broadcast("event", game.handleFollow(u));
      else broadcast("event", game.handleGift(u, "Gül", 1, 2));
      tick++;
    }, 1100);
  }

  wss.on("connection", (ws) => {
    ws.send(JSON.stringify({ type: "state", state: game.snapshot(), demoActive: Boolean(demoTimer), connection }));
    ws.on("message", async (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.action === "connect") await connectTikTok(msg.username);
        else if (msg.action === "disconnect") disconnectTikTok();
        else if (msg.action === "reset") { game.reset(); broadcast("state", { state: game.snapshot() }); }
        else if (msg.action === "demo_toggle") {
          demoTimer ? stopDemo() : startDemo();
          broadcast("state", { state: game.snapshot(), demoActive: Boolean(demoTimer) });
        } else if (msg.action === "sim_like") broadcast("event", game.handleLike(msg.user || "Denemeİzleyici", msg.count || 5, msg.gender || null));
        else if (msg.action === "sim_chat") broadcast("event", game.handleChat(msg.user || "Denemeİzleyici", msg.text || "!isot", Date.now(), msg.gender || null));
        else if (msg.action === "sim_gift") broadcast("event", game.handleGift(msg.user || "VIP_İzleyici", msg.giftName || "Çiğköfte Tepsisi", msg.diamonds || 5, 1, msg.gender || null));
        else if (msg.action === "sim_follow") broadcast("event", game.handleFollow(msg.user || "YeniÇırak", msg.gender || null));
      } catch (err) {
        ws.send(JSON.stringify({ type: "error", error: err.message }));
      }
    });
  });

  return {
    server,
    wss,
    game,
    start: () => new Promise((resolve) => server.listen(port, () => resolve(server.address().port))),
    stop: () => {
      stopDemo();
      disconnectTikTok();
      wss.close();
      return new Promise((resolve) => server.close(resolve));
    },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const app = createCigkofteServer();
  app.start().then((p) => {
    console.log(`🌶️  Çiğköfte Ustası hazır!`);
    console.log(`🎛️  Kontrol & Simülatör: http://localhost:${p}/`);
    console.log(`📺  OBS Tarayıcı Kaynağı: http://localhost:${p}/?mode=obs`);
  });
}
