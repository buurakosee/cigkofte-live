import test from "node:test";
import assert from "node:assert/strict";
import WebSocket from "ws";
import { CigkofteGame, guessGender, parseChatCommand } from "../src/game.js";
import { createCigkofteServer } from "../src/server.js";

test("parseChatCommand and guessGender detect gender, spice, lemon, wrap, and chat", () => {
  assert.equal(parseChatCommand("!kadın"), "gender_f");
  assert.equal(parseChatCommand("!erkek"), "gender_m");
  assert.equal(parseChatCommand("!isot"), "spice");
  assert.equal(parseChatCommand("acı olsun"), "spice");
  assert.equal(parseChatCommand("!limon"), "lemon");
  assert.equal(parseChatCommand("lavaş ver"), "wrap");
  assert.equal(parseChatCommand("selamlar"), "chat");

  assert.equal(guessGender("Zeynep_34"), "f");
  assert.equal(guessGender("AhmetUsta"), "m");
});

test("CigkofteGame manages 2D character queue, gender override, portions, and topChefs", () => {
  const g = new CigkofteGame();
  g.handleChat("Kullanici1", "!kadın");
  assert.equal(g.currentKneader.name, "Kullanici1");
  assert.equal(g.currentKneader.gender, "f");

  g.handleLike("Ahmet", 10);
  g.handleChat("Zeynep", "!isot");
  const snap = g.snapshot();
  assert.ok(snap.currentKneader);
  assert.ok(snap.queue.length >= 1);

  const giftRes = g.handleGift("MehmetVIP", "Aslan", 10, 1);
  assert.equal(giftRes.portionsMade, 1);
  assert.equal(g.currentKneader.name, "MehmetVIP");
  assert.equal(g.portions, 1);
  assert.equal(g.snapshot().topChefs[0].name, "MehmetVIP");
});

test("WebSocket server serves HTML and broadcasts simulated events", async () => {
  const app = createCigkofteServer(0);
  const port = await app.start();
  try {
    const res = await fetch(`http://127.0.0.1:${port}/`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.match(html, /Çiğköfte Ustası/);

    const threeRes = await fetch(`http://127.0.0.1:${port}/vendor/three.module.js`);
    assert.equal(threeRes.status, 200);

    const ws = new WebSocket(`ws://127.0.0.1:${port}`);
    const events = [];
    await new Promise((resolve) => {
      ws.on("message", (buf) => {
        const msg = JSON.parse(buf.toString());
        events.push(msg);
        if (msg.type === "state" && events.length === 1) {
          ws.send(JSON.stringify({ action: "sim_gift", user: "TestUsta", giftName: "Gül", diamonds: 2, gender: "f" }));
        } else if (msg.type === "event") {
          resolve();
        }
      });
    });
    ws.close();
    const ev = events.find((e) => e.type === "event");
    assert.equal(ev.effect, "gift");
    assert.equal(ev.gender, "f");
    assert.equal(ev.state.currentKneader.name, "TestUsta");
  } finally {
    await app.stop();
  }
});
