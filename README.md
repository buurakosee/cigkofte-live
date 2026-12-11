<h1 align="center">🌶️ Çiğköfte Ustası — TikTok Live Interactive Game</h1>

<p align="center">
  <b>Interactive OBS Browser Source game powered by TikTok Live likes, comments, gifts, and follows</b><br/>
  <sub>Built with Node.js, WebSockets, <code>tiktok-live-connector</code>, and a built-in test simulator</sub>
</p>

<p align="center">
  <a href="README.md">🇬🇧 English</a> · <a href="README.tr.md">🇹🇷 Türkçe</a>
</p>

<p align="center">
  <img src="assets/screenshot.png" alt="Çiğköfte Ustası Live Game Preview" width="880" />
</p>

---

## ✨ Features

- **Real-Time 3D Kitchen (Three.js):** Metallic hammered copper tray, wooden countertop, dynamic spice lighting, 3D particles, and articulated 3D female/male chefs with animated kneading arms and a live 3D waiting queue.
- **Turkish Voice Lines & Custom Voice Recorder:** Built-in Turkish voice lines (*"Acı istiyon mu abi? Bol isotlu geliyor!"*, *"Limon da sıkayım mı?"*, *"Çiğköften hazır abim!"*) plus a built-in microphone recorder so streamers can record their own funny voice clips right in the browser.
- **Real-Time TikTok Live Integration:** Connects to any public live stream via `@username` using `tiktok-live-connector` (no login or password needed).
  - **❤️ Likes:** Knead progress & heart sparks
  - **💬 Chat Commands:** `!isot` (raises Spice %), `!limon` (speed boost), `!lavaş` / `!nar` (combo multiplier up to `5x`)
  - **🎁 Gifts:** Big knead boost + spice surge + floating VIP effect
  - **🧑‍🍳 Follows:** New apprentice joins with bonus points
- **Portion & Level Progression:** Every `100%` completes a portion (🌯), celebrates the last-hit Master Chef, and levels up (`Çırak Tepsisi` → `Acılı Urfa Tepsisi` → `Zırh Kıyması Ustası`...).
- **Transparent OBS Mode (`/?mode=obs`):** Hides controls and makes the background transparent for OBS Browser Source.
- **Built-in Simulator & Auto Demo:** Test every interaction offline with 1 click before going live.

## 🚀 Quick Start (Node.js 20+)

```bash
git clone https://github.com/buurakosee/cigkofte-live.git
cd cigkofte-live
npm install
npm start
```

- **Control & Simulator Panel:** `http://localhost:3456/`
- **OBS Browser Source (Transparent):** `http://localhost:3456/?mode=obs`

## 🧪 Tests
```bash
npm test
```

## 👤 Author
**[Burak Köse](https://koseburak.com)** · [@buurakosee](https://github.com/buurakosee)

## 📄 License
[MIT](LICENSE)
