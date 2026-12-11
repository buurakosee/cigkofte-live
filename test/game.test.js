import test from "node:test";
import assert from "node:assert/strict";
import WebSocket from "ws";
import { CigkofteGame, parseChatCommand } from "../src/game.js";
import { createCigkofteServer } from "../src/server.js";

test("parseChatCommand detects spice, lemon, wrap, and plain chat", () => {
  assert.equal(parseChatCommand("!isot"), "spice");
  assert.equal(parseChatCommand("acı olsun"), "spice");
  assert.equal(parseChatCommand("!limon"), "lemon");
  assert.equal(parseChatCommand("lavaş ver"), "wrap");
  assert.equal(parseChatCommand("selamlar"), "chat");
});

test("CigkofteGame completes portions, levels up, and ranks topChefs", () => {
  const g = new CigkofteGame();
  g.handleLike("Ali", 10); // +20 progress, +50 pts
  assert.equal(g.progress, 20);

  g.handleChat("Veli", "!isot"); // +6 progress, +10 spice
  assert.equal(g.spice, 35);

  const giftRes = g.handleGift("Zeynep", "Aslan", 10, 1); // +140 progress -> completes 1 portion (goal 100), progress 66
  assert.equal(giftRes.portionsMade, 1);
  assert.equal(g.portions, 1);
  assert.equal(g.lastChef.name, "Zeynep");
  assert.equal(g.snapshot().topChefs[0].name, "Zeynep");
});

test("WebSocket server serves HTML and broadcasts simulated events", async () => {
  const app = createCigkofteServer(0);
  const port = await app.start();
  try {
    const res = await fetch(`http://127.0.0.1:${port}/`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.match(html, /Çiğköfte Ustası/);

    const ws = new WebSocket(`ws://127.0.0.1:${port}`);
    const events = [];
    await new Promise((resolve) => {
      ws.on("message", (buf) => {
        const msg = JSON.parse(buf.toString());
        events.push(msg);
        if (msg.type === "state" && events.length === 1) {
          ws.send(JSON.stringify({ action: "sim_gift", user: "TestUsta", giftName: "Gül", diamonds: 2 }));
        } else if (msg.type === "event") {
          resolve();
        }
      });
    });
    ws.close();
    const ev = events.find((e) => e.type === "event");
    assert.equal(ev.effect, "gift");
    assert.equal(ev.user, "TestUsta");
    assert.equal(ev.state.topChefs[0].name, "TestUsta");
  } finally {
    await app.stop();
  }
});
