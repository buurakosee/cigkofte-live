// Türkçe sesli replikler ("Acı istiyon mu abi?"), özel ses kaydı ve WebAudio efektleri

const LINES = {
  spice: ["Acı istiyon mu abi? Bol isotlu geliyor!", "Yanacaksın abim, acıyı bastım!"],
  lemon: ["Limon da sıkayım mı? Taze geldi!", "Ekşisi bol olsun!"],
  wrap: ["Çift lavaş, bol nar ekşisi!", "Sarıyorum abim, hazır ol!"],
  gift: ["Eyvallah kral! VIP tepsi açıldı!", "Büyük ustanın hediyesi geldi!"],
  follow: ["Hoş geldin çırak, geç sıraya!"],
  portion: ["Çiğköften hazır abim, afiyet olsun!", "Dürümün çıktı usta, sıradaki gelsin!"],
  knead: ["Tam kıvamında!", "El emeği göz nuru!"],
};

const STORAGE_KEY = "cigkofte:custom_voice:v1";

export class VoiceEngine {
  constructor() {
    this.soundOn = false;
    this.voiceOn = true;
    this.audioCtx = null;
    this.kneadCounter = 0;
    this.lastSpokenAt = 0;
    this.customClips = this._loadClips();
    this.mediaRec = null;
  }

  _loadClips() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); }
    catch { return {}; }
  }

  _saveClips() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.customClips)); }
    catch { /* storage full */ }
  }

  getAudio() {
    if (!this.audioCtx) this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.audioCtx.state === "suspended") this.audioCtx.resume().catch(() => {});
    return this.audioCtx;
  }

  setEnabled(on) {
    this.soundOn = Boolean(on);
    if (this.soundOn) this.getAudio();
    else if (window.speechSynthesis) window.speechSynthesis.cancel();
  }

  hasCustomClip(slot) {
    return Boolean(this.customClips[slot]);
  }

  clearCustomClips() {
    this.customClips = {};
    this._saveClips();
  }

  async toggleRecord(slot) {
    if (this.mediaRec && this.mediaRec.state === "recording") {
      this.mediaRec.stop();
      return { recording: false };
    }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const chunks = [];
    const rec = new MediaRecorder(stream);
    this.mediaRec = rec;
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    const done = new Promise((resolve) => {
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const reader = new FileReader();
        reader.onloadend = () => {
          this.customClips[slot] = reader.result;
          this._saveClips();
          resolve({ recording: false, saved: true });
        };
        reader.readAsDataURL(new Blob(chunks, { type: rec.mimeType || "audio/webm" }));
      };
    });
    rec.start();
    // Maksimum 4 saniyelik kısa replik kaydı
    setTimeout(() => { if (rec.state === "recording") rec.stop(); }, 4000);
    return { recording: true, done };
  }

  speak(slot, force = false) {
    if (!this.soundOn || !this.voiceOn) return;
    const now = Date.now();
    if (!force && now - this.lastSpokenAt < 2200) return;

    // Yayıncı kendi sesini kaydettiyse önce onu çal!
    if (this.customClips[slot]) {
      this.lastSpokenAt = now;
      const a = new Audio(this.customClips[slot]);
      a.volume = 0.95;
      a.play().catch(() => {});
      return;
    }

    const pool = LINES[slot];
    if (!pool || !("speechSynthesis" in window)) return;
    const text = pool[Math.floor(Math.random() * pool.length)];
    this.lastSpokenAt = now;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "tr-TR";
      u.rate = 1.06;
      u.pitch = 0.96;
      const trVoice = window.speechSynthesis.getVoices().find((v) => v.lang && v.lang.toLowerCase().startsWith("tr"));
      if (trVoice) u.voice = trVoice;
      window.speechSynthesis.speak(u);
    } catch { /* ignore */ }
  }

  play(effect, portionsMade = 0) {
    if (!this.soundOn) return;
    try {
      const ctx = this.getAudio();
      const t = ctx.currentTime;

      if (effect === "knead" || effect === "chat" || effect === "gender_f" || effect === "gender_m") {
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
        this.kneadCounter++;
        if (this.kneadCounter % 5 === 0) this.speak("knead");
      } else if (effect === "spice") {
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
        this.speak("spice", true);
      } else if (effect === "lemon") {
        const osc = ctx.createOscillator(), g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(520, t);
        osc.frequency.exponentialRampToValueAtTime(1180, t + 0.12);
        g.gain.setValueAtTime(0.12, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        osc.connect(g).connect(ctx.destination);
        osc.start(t); osc.stop(t + 0.15);
        this.speak("lemon", true);
      } else if (effect === "gift" || effect === "follow" || effect === "wrap") {
        const notes = effect === "gift" ? [523, 659, 784, 1046] : [440, 554, 659];
        notes.forEach((f, i) => {
          const osc = ctx.createOscillator(), g = ctx.createGain();
          osc.type = "triangle"; osc.frequency.value = f;
          g.gain.setValueAtTime(0.11, t + i * 0.06);
          g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.06 + 0.18);
          osc.connect(g).connect(ctx.destination);
          osc.start(t + i * 0.06); osc.stop(t + i * 0.06 + 0.2);
        });
        this.speak(effect, effect === "gift");
      }

      if (portionsMade > 0) {
        [784, 987, 1175].forEach((f, i) => {
          const osc = ctx.createOscillator(), g = ctx.createGain();
          osc.type = "sine"; osc.frequency.value = f;
          g.gain.setValueAtTime(0.14, t + i * 0.07);
          g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.45);
          osc.connect(g).connect(ctx.destination);
          osc.start(t + i * 0.07); osc.stop(t + i * 0.07 + 0.46);
        });
        this.speak("portion", true);
      }
    } catch { /* ignore */ }
  }
}
