# ASTIEDU Startap Ensiklopediyasi

**Andijon davlat texnika instituti (ASTIEDU)** Startap klubi talabalari va magistrantlari uchun **100% bepul GitHub Pages** da ishlaydigan (hech qanday server yoki ma’lumotlar bazasi talab qilmaydigan) interaktiv Startap Ensiklopediyasi va AI ma’lumot yig‘ish tizimi.

---

## Asosiy imkoniyatlar

- **4 ta amaliy miqyos:**
  - 🇺🇿 **O‘zbekiston** — mahalliy bozor va mentalitetda ishlayotgan loyihalar
  - 🇰🇿🇰🇬 **Markaziy Osiyo** — Qozog‘iston, Qirg‘iziston va Tojikiston startaplari
  - 🌍 **Lokal-G‘oyalar** — Hindiston, Turkiya, Indoneziya, Misr, Braziliya va boshqa rivojlanayotgan davlatlardagi Andijon sharoitiga mos andozalar
  - 🚀 **Global** — katta masshtabli ilg‘or texnologik startaplar
- **ASTIEDU’ning 8 ta yo‘nalish klasteri va barcha bakalavr/magistratura shifrlari** bo‘yicha aniq filtrlar
- **Jonli qidiruv va teglar** (`#IoT`, `#paxta`, `#avto`, `#quyosh_energiyasi`, `#B2B`, `#arzon_yechim`)
- **Har bir startap kartasida 4 bosqichli tahlil:**
  1. Muammo (*Problem*)
  2. Muammoni qanday topishgan? (*Customer Discovery*)
  3. Yechim va qanday ishlaydi
  4. ASTIEDU talabasi uchun **«Andijoncha moslashtirish»** g‘oyasi
- **1-bosishda A4 Handout (PDF / Print):** `window.print()` va `@media print` orqali dars uchun 1 varoqli tayyor tarqatma material

---

## Loyiha tuzilmasi

```text
startapatlas/
├── .github/workflows/deploy.yml      # GitHub Pages avtomatik deploy
├── data_pipeline/                    # Lokal kompyuterda ishlaydigan Python skriptlar
│   ├── config.py                     # Umumiy sozlamalar va taksonomiya yordamchilari
│   ├── telegram_collector.py         # Telethon orqali Telegram kanallardan yig‘ish
│   ├── web_collector.py              # StartupBase.uz, Astana Hub, IT Park, Product Hunt, YC
│   ├── ai_analyzer.py                # google-genai (Gemini API) tahlil va JSON yangilash
│   ├── run_pipeline.py               # Barcha bosqichlarni bitta buyruq bilan ishga tushirish
│   ├── seed_startups.json            # 30 ta boshlang‘ich startap zaxira bazasi
│   ├── requirements.txt
│   └── .env.example
└── frontend/                         # Vite + React + TypeScript + TailwindCSS statik sayt
    ├── public/data/startups.json     # Sayt o‘qiydigan yagona JSON baza (30 ta tayyor startap)
    └── src/data/taxonomy.json        # 8 ta ASTIEDU klasteri va shifrlari bazasi
```

---

## GitHub Pages’ga 5 daqiqada joylash (100% tekin)

1. **GitHub’da yangi repository oching** (masalan, `astiedu-startap-ensiklopediyasi`).
2. Loyiha papkasida terminal ochib, kodni GitHub’ga yuklang:
   ```bash
   git init
   git add .
   git commit -m "ASTIEDU Startap Ensiklopediyasi v1.0"
   git branch -M main
   git remote add origin https://github.com/<SIZNING_USERNAME>/<REPO_NOMI>.git
   git push -u origin main
   ```
3. GitHub repository sahifasida **Settings → Pages** bo‘limiga kiring.
4. **Source** qismidan **GitHub Actions** ni tanlang.
5. **Actions** yorlig‘ida *Deploy ASTIEDU Startap Ensiklopediyasi to GitHub Pages* jarayoni tugashini kuting (1–2 daqiqa). Tayyor! Saytingiz `https://<SIZNING_USERNAME>.github.io/<REPO_NOMI>/` manzilida ochiladi — shu havoladan QR-kod yasab talabalarga tarqatishingiz mumkin.

---

## Yangi startaplarni avtomatik yig‘ish (`data_pipeline/`)

Lokal kompyuteringizda (Python 3.11+ bilan) yangi startaplarni yig‘ib, `frontend/public/data/startups.json` faylini boyitishingiz mumkin:

1. **Kutubxonalarni o‘rnating:**
   ```bash
   cd data_pipeline
   python -m venv .venv
   .venv\Scripts\activate      # Windows PowerShell uchun
   pip install -r requirements.txt
   ```
2. **Kalitlarni sozlang:** `.env.example` faylidan `.env` nusxa oling va kalitlarni kiriting:
   - `GEMINI_API_KEY` — Google AI Studio’dan olingan kalit
   - `TELEGRAM_API_ID` va `TELEGRAM_API_HASH` — `https://my.telegram.org` dan olingan kalitlar
3. **Skriptlarni ishga tushiring:**
   ```bash
   # Faqat veb kataloglardan yig‘ish + Gemini tahlili:
   python run_pipeline.py --skip-telegram --limit 15

   # Telegram + Veb + Gemini to‘liq sikl:
   python run_pipeline.py --limit 20

   # Alohida ishga tushirish:
   python telegram_collector.py --channels startupbaseuz,itpark_uz,astanahub --limit 25 --delay 2.5
   python web_collector.py --limit 15
   python ai_analyzer.py --limit 20
   ```
4. Yangilangan `frontend/public/data/startups.json` ni `git push` qilsangiz, GitHub Pages sayti avtomatik yangilanadi.

---

## Lokal kompyuterda saytni ko‘rish (ixtiyoriy)

Agar kompyuteringizda Node.js 20+ o‘rnatilgan bo‘lsa:
```bash
cd frontend
npm install
npm run dev
```
> Eslatma: GitHub Pages’ga deploy qilish uchun lokal kompyuterda Node.js bo‘lishi shart emas — GitHub Actions serverda o‘zi `npm install && npm run build` bajaradi.
