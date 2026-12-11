<h1 align="center">🌶️ Çiğköfte Ustası — TikTok Canlı Yayın Oyunu</h1>

<p align="center">
  <b>TikTok canlı yayın beğenileri, yorumları, hediyeleri ve takiplerle oynanan interaktif OBS oyun eklentisi</b><br/>
  <sub>Node.js, WebSocket, <code>tiktok-live-connector</code> ve yerleşik test simülatörü ile</sub>
</p>

<p align="center">
  <a href="README.md">🇬🇧 English</a> · <a href="README.tr.md">🇹🇷 Türkçe</a>
</p>

<p align="center">
  <img src="assets/screenshot.png" alt="Çiğköfte Ustası Önizleme" width="880" />
</p>

---

## ✨ Özellikler

- **Gerçek Zamanlı 3D Mutfak (Three.js):** Metalik parlayan 3D bakır tepsi, ahşap tezgah, acı arttıkça parlayan köz ışığı, 3D parçacıklar, hareketli kollu 3D kadın/erkek ustalar ve tepsi arkasında zıplayarak sıra bekleyen 3D çıraklar kuyruğu.
- **Türkçe Sesli Replikler & Kendi Sesini Kaydetme:** Otomatik Türkçe seslendirme (*"Acı istiyon mu abi? Bol isotlu geliyor!"*, *"Limon da sıkayım mı?"*, *"Çiğköften hazır abim!"*) + tarayıcı mikrofonundan kendi komik repliklerinizi kaydedip yayında çalma özelliği!
- **Gerçek TikTok Canlı Yayın Bağlantısı:** `@kullaniciadi` ile herkese açık canlı yayına şifresiz bağlanır (`tiktok-live-connector`).
  - **❤️ Beğeni:** Yoğurma ilerlemesi ve kalp kıvılcımları
  - **💬 Sohbet Komutları:** `!isot` (Acı % artırır), `!limon` (ekstra yoğurma), `!lavaş` / `!nar` (`5x`'e kadar combo çarpanı)
  - **🎁 Hediye:** Dev yoğurma gücü, acı patlaması ve VIP efekti
  - **🧑‍🍳 Takip:** Yeni çırak olarak bonus puanla katılır
- **Porsiyon & Seviye Sistemi:** Her `%100` tamamlandığında 1 Porsiyon Dürüm (🌯) hazır olur, son dokunuşu yapan izleyici ekranda **Usta Şef** ilan edilir ve seviye atlanır.
- **Şeffaf OBS Modu (`/?mode=obs`):** Kontrol çubuğunu gizler, arka planı şeffaf yaparak doğrudan OBS Tarayıcı Kaynağına eklenir.
- **Yerleşik Test & Otomatik Demo:** Yayına çıkmadan tüm butonları tek tıkla test edebilirsiniz.

## 🚀 Kurulum (Node.js 20+)

```bash
git clone https://github.com/buurakosee/cigkofte-live.git
cd cigkofte-live
npm install
npm start
```

- **Kontrol & Simülatör Paneli:** `http://localhost:3456/`
- **OBS Tarayıcı Kaynağı (Şeffaf):** `http://localhost:3456/?mode=obs`

## 🧪 Testler
```bash
npm test
```

## 👤 Geliştirici
**[Burak Köse](https://koseburak.com)** · [@buurakosee](https://github.com/buurakosee)

## 📄 Lisans
[MIT](LICENSE)
