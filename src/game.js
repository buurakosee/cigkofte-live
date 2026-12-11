// Çiğköfte Ustası — Canlı Yayın Oyun Motoru (saf JS, test edilebilir)

export const LEVEL_NAMES = [
  "Çırak Tepsisi",
  "Acılı Urfa Tepsisi",
  "Zırh Kıyması Ustası",
  "Gece Dürüm Efsanesi",
  "Altın İsot Şampiyonu",
];

export function goalForLevel(level) {
  return 100 + (Math.max(1, level) - 1) * 50;
}

export function levelTitle(level) {
  return LEVEL_NAMES[Math.min(level - 1, LEVEL_NAMES.length - 1)];
}

export function parseChatCommand(text) {
  const s = String(text || "").trim().toLowerCase();
  if (/^!?(isot|acı|aci)(?:$|\s|[!.,?])/.test(s)) return "spice";
  if (/^!?(limon)(?:$|\s|[!.,?])/.test(s)) return "lemon";
  if (/^!?(lavaş|lavas|nar|ekmek)(?:$|\s|[!.,?])/.test(s)) return "wrap";
  return "chat";
}

export class CigkofteGame {
  constructor() {
    this.reset();
  }

  reset() {
    this.level = 1;
    this.portions = 0;
    this.progress = 0;
    this.goal = goalForLevel(1);
    this.spice = 25;
    this.combo = 1;
    this.lastEventAt = 0;
    this.lastChef = null;
    this.scores = new Map();
    this.feed = [];
    this.seq = 0;
  }

  _bumpCombo(now = Date.now()) {
    if (this.lastEventAt && now - this.lastEventAt < 4000) {
      this.combo = Math.min(5, this.combo + 1);
    } else {
      this.combo = 1;
    }
    this.lastEventAt = now;
  }

  _addScore(user, pts, kind) {
    const key = String(user || "Misafir").trim() || "Misafir";
    const cur = this.scores.get(key) || { name: key, points: 0, gifts: 0, likes: 0, chats: 0 };
    cur.points += pts;
    if (kind === "gift") cur.gifts += 1;
    else if (kind === "like") cur.likes += 1;
    else if (kind === "chat") cur.chats += 1;
    this.scores.set(key, cur);
    return cur.name;
  }

  _pushFeed(kind, user, text, emoji) {
    this.seq += 1;
    this.feed.unshift({ id: this.seq, kind, user, text, emoji, ts: Date.now() });
    if (this.feed.length > 7) this.feed.length = 7;
  }

  _applyProgress(user, amount) {
    this.progress += amount;
    let portionsMade = 0;
    while (this.progress >= this.goal) {
      this.progress -= this.goal;
      this.portions += 1;
      portionsMade += 1;
      this.level = 1 + Math.floor(this.portions / 2);
      this.goal = goalForLevel(this.level);
      this.lastChef = { name: user, portion: this.portions };
      this.spice = Math.max(20, this.spice - 15);
    }
    return portionsMade;
  }

  handleLike(user, count = 1) {
    const n = Math.max(1, Math.min(50, Number(count) || 1));
    const name = this._addScore(user, n * 5, "like");
    const made = this._applyProgress(name, n * 2);
    this._pushFeed("like", name, `+${n} beğeni yoğurdu`, "❤️");
    return { effect: "knead", user: name, portionsMade: made, state: this.snapshot() };
  }

  handleChat(user, comment, now = Date.now()) {
    const cmd = parseChatCommand(comment);
    this._bumpCombo(now);
    let pts = 10;
    let prog = 3;
    let emoji = "💬";
    let label = String(comment || "").slice(0, 42);

    if (cmd === "spice") {
      this.spice = Math.min(100, this.spice + 10);
      pts = 20 * this.combo;
      prog = 6;
      emoji = "🌶️";
      label = "İsot ekledi! (+%10 Acı)";
    } else if (cmd === "lemon") {
      pts = 20 * this.combo;
      prog = 10;
      emoji = "🍋";
      label = "Limon sıktı! (+10 Yoğurma)";
    } else if (cmd === "wrap") {
      this.combo = Math.min(5, this.combo + 1);
      pts = 25 * this.combo;
      prog = 8;
      emoji = "🌯";
      label = `Lavaş & Nar Ekşisi! (${this.combo}x)`;
    }

    const name = this._addScore(user, pts, "chat");
    const made = this._applyProgress(name, prog);
    this._pushFeed(cmd, name, label, emoji);
    return { effect: cmd, user: name, portionsMade: made, state: this.snapshot() };
  }

  handleGift(user, giftName = "Hediye", diamondCount = 1, repeatCount = 1) {
    const totalDiamonds = Math.max(1, (Number(diamondCount) || 1) * (Number(repeatCount) || 1));
    const name = this._addScore(user, totalDiamonds * 100, "gift");
    this.spice = Math.min(100, this.spice + Math.min(30, totalDiamonds * 3));
    const prog = Math.max(18, totalDiamonds * 14);
    const made = this._applyProgress(name, prog);
    this._pushFeed("gift", name, `${giftName} x${repeatCount} gönderdi!`, "🎁");
    return { effect: "gift", user: name, giftName, totalDiamonds, portionsMade: made, state: this.snapshot() };
  }

  handleFollow(user) {
    const name = this._addScore(user, 60, "follow");
    const made = this._applyProgress(name, 15);
    this._pushFeed("follow", name, "Yeni çırak olarak katıldı!", "🧑‍🍳");
    return { effect: "follow", user: name, portionsMade: made, state: this.snapshot() };
  }

  snapshot() {
    const topChefs = [...this.scores.values()]
      .sort((a, b) => b.points - a.points)
      .slice(0, 5);
    return {
      level: this.level,
      levelName: levelTitle(this.level),
      portions: this.portions,
      progress: this.progress,
      goal: this.goal,
      pct: Math.min(100, Math.round((this.progress / this.goal) * 100)),
      spice: this.spice,
      combo: this.combo,
      lastChef: this.lastChef,
      topChefs,
      feed: this.feed,
    };
  }
}
