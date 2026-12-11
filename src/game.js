// Çiğköfte Ustası — Canlı Yayın Oyun Motoru (saf JS, test edilebilir)

export const LEVEL_NAMES = [
  "Çırak Tepsisi",
  "Acılı Urfa Tepsisi",
  "Zırh Kıyması Ustası",
  "Gece Dürüm Efsanesi",
  "Altın İsot Şampiyonu",
];

const FEMALE_NAMES = [
  "ayşe", "ayse", "zeynep", "elif", "fatma", "merve", "ece", "esra", "büşra", "busra",
  "irem", "selin", "sena", "melis", "damla", "derya", "deniz", "ceren", "aslı", "asli",
  "gamze", "gizem", "hilal", "kübra", "kubra", "leyla", "naz", "özge", "ozge", "pinar",
  "pınar", "rabia", "sude", "tuğba", "tugba", "yağmur", "yagmur", "aleyna", "defne", "ada",
];
const MALE_NAMES = [
  "ahmet", "mehmet", "burak", "ali", "mustafa", "emre", "mert", "can", "kemal", "hakan",
  "murat", "yusuf", "ömer", "omer", "fatih", "enes", "furkan", "kerem", "kaan", "berk",
  "onur", "tarık", "tarik", "serkan", "volkan", "tolga", "umut", "barış", "baris", "araf",
  "ibrahim", "ismail", "hasan", "hüseyin", "huseyin", "sinan", "eray", "emir", "arda",
];

export function guessGender(username) {
  const clean = String(username || "").toLowerCase().replace(/[^a-zçğıöşü]/g, " ");
  for (const w of FEMALE_NAMES) {
    if (clean.includes(w)) return "f";
  }
  for (const w of MALE_NAMES) {
    if (clean.includes(w)) return "m";
  }
  // Deterministik dağılım (aynı kullanıcı hep aynı karakter kalsın)
  let sum = 0;
  for (const ch of String(username || "")) sum += ch.charCodeAt(0);
  return sum % 2 === 0 ? "f" : "m";
}

export function goalForLevel(level) {
  return 100 + (Math.max(1, level) - 1) * 50;
}

export function levelTitle(level) {
  return LEVEL_NAMES[Math.min(level - 1, LEVEL_NAMES.length - 1)];
}

export function parseChatCommand(text) {
  const s = String(text || "").trim().toLowerCase();
  if (/^!?(kadın|kadin|kız|kiz|bayan)(?:$|\s|[!.,?])/.test(s)) return "gender_f";
  if (/^!?(erkek|bay|usta)(?:$|\s|[!.,?])/.test(s)) return "gender_m";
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
    this.currentKneader = null; // { name, gender, action, ts }
    this.queue = []; // sıradaki karakterler [{ name, gender, action }]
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

  _addScore(user, pts, kind, forcedGender = null) {
    const key = String(user || "Misafir").trim() || "Misafir";
    const cur = this.scores.get(key) || {
      name: key,
      gender: forcedGender || guessGender(key),
      points: 0,
      gifts: 0,
      likes: 0,
      chats: 0,
    };
    if (forcedGender) cur.gender = forcedGender;
    cur.points += pts;
    if (kind === "gift") cur.gifts += 1;
    else if (kind === "like") cur.likes += 1;
    else if (kind === "chat") cur.chats += 1;
    this.scores.set(key, cur);
    return cur;
  }

  _enqueueCharacter(profile, action, priority = false) {
    const item = { name: profile.name, gender: profile.gender, action, ts: Date.now() };
    if (!this.currentKneader || priority) {
      if (this.currentKneader && this.currentKneader.name !== item.name) {
        this.queue = [this.currentKneader, ...this.queue.filter((q) => q.name !== item.name)].slice(0, 5);
      }
      this.currentKneader = item;
      return;
    }
    if (this.currentKneader.name === item.name) {
      this.currentKneader = item;
      return;
    }
    // Mevcut karakter kısa bir beklemeden sonra sıraya girsin; sıradaki öne geçsin
    const without = this.queue.filter((q) => q.name !== item.name);
    without.push(item);
    // Sıra 2+ olduysa önündekini tepsiye geçirip yeni geleni sıraya koy
    if (without.length >= 2) {
      const nextUp = without.shift();
      this.queue = [...without, this.currentKneader].slice(0, 5);
      this.currentKneader = nextUp;
    } else {
      this.queue = without.slice(0, 5);
    }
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

  handleLike(user, count = 1, forcedGender = null) {
    const n = Math.max(1, Math.min(50, Number(count) || 1));
    const prof = this._addScore(user, n * 5, "like", forcedGender);
    this._enqueueCharacter(prof, "knead");
    const made = this._applyProgress(prof.name, n * 2);
    this._pushFeed("like", prof.name, `+${n} beğeni yoğurdu`, "❤️");
    return { effect: "knead", user: prof.name, gender: prof.gender, portionsMade: made, state: this.snapshot() };
  }

  handleChat(user, comment, now = Date.now(), forcedGender = null) {
    const cmd = parseChatCommand(comment);
    this._bumpCombo(now);
    let pts = 10;
    let prog = 3;
    let emoji = "💬";
    let label = String(comment || "").slice(0, 42);
    let gOverride = forcedGender;

    if (cmd === "gender_f") {
      gOverride = "f";
      emoji = "👩";
      label = "Kadın usta olarak sıraya girdi!";
      prog = 5;
    } else if (cmd === "gender_m") {
      gOverride = "m";
      emoji = "👨";
      label = "Erkek usta olarak sıraya girdi!";
      prog = 5;
    } else if (cmd === "spice") {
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

    const prof = this._addScore(user, pts, "chat", gOverride);
    this._enqueueCharacter(prof, cmd);
    const made = this._applyProgress(prof.name, prog);
    this._pushFeed(cmd, prof.name, label, emoji);
    return { effect: cmd, user: prof.name, gender: prof.gender, portionsMade: made, state: this.snapshot() };
  }

  handleGift(user, giftName = "Hediye", diamondCount = 1, repeatCount = 1, forcedGender = null) {
    const totalDiamonds = Math.max(1, (Number(diamondCount) || 1) * (Number(repeatCount) || 1));
    const prof = this._addScore(user, totalDiamonds * 100, "gift", forcedGender);
    this._enqueueCharacter(prof, "gift", true);
    this.spice = Math.min(100, this.spice + Math.min(30, totalDiamonds * 3));
    const prog = Math.max(18, totalDiamonds * 14);
    const made = this._applyProgress(prof.name, prog);
    this._pushFeed("gift", prof.name, `${giftName} x${repeatCount} gönderdi!`, "🎁");
    return { effect: "gift", user: prof.name, gender: prof.gender, giftName, totalDiamonds, portionsMade: made, state: this.snapshot() };
  }

  handleFollow(user, forcedGender = null) {
    const prof = this._addScore(user, 60, "follow", forcedGender);
    this._enqueueCharacter(prof, "follow");
    const made = this._applyProgress(prof.name, 15);
    this._pushFeed("follow", prof.name, "Yeni çırak olarak sıraya girdi!", "🧑‍🍳");
    return { effect: "follow", user: prof.name, gender: prof.gender, portionsMade: made, state: this.snapshot() };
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
      currentKneader: this.currentKneader,
      queue: this.queue,
      topChefs,
      feed: this.feed,
    };
  }
}
