# Verified Public Content Brief (`CONTENT_BRIEF.md`) — `bandarabdulrab.dev` v2

> **Single Source of Truth for Public Portfolio Content** (safe for Git: zero private phone numbers, zero absolute local disk paths, zero raw email literals). Local Windows source paths for one-time media optimization live strictly in gitignored `.local/asset-sources.md`.

---

## 1. Identity, Positioning & Public Links
- **Public Brand Name:** Bandar Abdulrab *(Full Legal Name: Bandar Qaid Ahmed Abdulrab)*
- **Positioning / Role:** **Software & Systems Engineer** — Full-Stack Web, Native Android (Kotlin), Cloud & DevOps, Predictive IoT & Edge ML
- **Tone & Voice:** Serious, fundamentals-first, zero-fluff engineering voice. Lead with what is architected, shipped, and measured.
- **Current Location:** Purbalingga, Central Java, Indonesia
- **Permanent Home Base (Post-Grad):** Jeddah, Saudi Arabia *(Nationality: Yemeni; raised in Jeddah)*
- **Career Goal:**
  - **Near-term:** High-impact Software Engineering Internship (*KP/Magang*) in Indonesia or remote.
  - **Post-graduation:** Full-time Software / Systems Engineer in **Jeddah, Saudi Arabia**.
- **Canonical Origin:** `https://bandarabdulrab.dev` *(apex canonical; `www.bandarabdulrab.dev` 308-redirects here)*
- **Bot-Safe Contact Target (Encode via numeric char-code cipher in `contact-cipher.ts`; NEVER emit raw email literal in `dist/`):**
  - Local part: `bandarabdulrab`
  - Domain part: `gmail` + `.` + `com`
- **Public Profiles & Repo:**
  - **GitHub:** `https://github.com/BandarAbdulrab`
  - **LinkedIn:** `https://www.linkedin.com/in/bandar-abdulrab`
  - **Portfolio Repository:** `https://github.com/BandarAbdulrab/portfolio`
- **Downloadable Career PDFs (Preserved Canonical Routes):**
  - 1-Page Resume: `/docs/Bandar_Abdulrab_Resume.pdf`
  - 3-Page Comprehensive CV: `/docs/Bandar_Abdulrab_CV.pdf`

---

## 2. Education, Verified Credentials, Languages, Reading & Trajectory

### Education
1. **UIN Prof. K.H. Saifuddin Zuhri (UIN Saizu) Purwokerto** — *Purwokerto, Indonesia (Sep 2024 – Expected 2028)*
   - **Degree:** B.Sc. in Informatics (*S.Kom*), Faculty of Science & Technology *(Semester 5)*
   - **GPA:** `3.78 / 4.00`
   - **Honor:** **UIN Saizu International Scholarship** recipient
2. **Ishbelia Secondary School** — *Jeddah, Saudi Arabia (Sep 2019 – Jun 2022)*
   - **Diploma:** High School Diploma, Natural Sciences — **99.68% Final Grade (Ranked 3rd in cohort)**, 5× Certificates of Excellence & Distinction, Saudi National Qiyas GAT **92%**, AAT **85%**.

### Verified Credentials
1. **EF SET English Certificate** — **72/100 (C2 Proficient)** — Jan 2025 *(Reading 85 C2, Listening 73 C2, Writing 69 C1, Speaking 60 B2)* — Verify: `https://cert.efset.org/EsorPu`
2. **Fun Bahasa Indonesia & Cultural Course (FBICC, Batch 3)** — **93/100 (Grade A)** — Institut Teknologi Sepuluh Nopember (ITS), Surabaya (Sep–Oct 2023)
3. **Onyx Pro ERP Financial & Administrative System Training** — Ultimate Solutions Est., Jeddah (Aug 2023)

### Languages
- **Arabic:** Native
- **English:** C2 Proficient *(EF SET 72/100)*
- **Bahasa Indonesia:** Intermediate / B1 *(ITS FBICC 93/100)*

### Reading & Engineering Influences
- ***Code: The Hidden Language of Computer Hardware and Software* (2nd Edition)** — Charles Petzold
- ***Ultralearning*** — Scott H. Young
- **Role Model / Mentorship Influence:** **Mohamed Moshrif** (`https://www.linkedin.com/in/mmoshrif/`) — CS fundamentals & software craftsmanship

### Trajectory (3 Milestones)
1. **2019 – 2022 (Jeddah, KSA) — Academic Distinction & Early Systems:** Graduated Ishbelia Secondary School (`99.68%`, Ranked 3rd, Qiyas GAT `92%`) while building embedded Arduino C++ controllers (SABIC Summer Innovation entry) and early Python/VB.NET utilities.
2. **2024 – Present (Purwokerto, Indonesia) — UIN Saizu International Scholar:** B.Sc. Informatics (`GPA 3.78/4.00`). Leading multidisciplinary engineering teams and writing core production code across PHP/MySQL, Kotlin/Compose, Docker/S3, ESP32/ML, Flutter, and Godot 4.
3. **2027 – Post-Grad (Indonesia → Jeddah, KSA) — Industry & Production Scale:** Targeting a high-impact domestic software engineering internship (*KP/Magang*) in Indonesia, shipping solo systems & research, then returning to Jeddah to engineer software at scale.

---

## 3. All 6 Flagship Engineering Systems (Exact Categories, Slugs, Metrics & Links)

> **Canonical `ProjectCategory` Enum (6 exact strings):**
> `Full-Stack Web & Security` | `Native Android (Kotlin)` | `Cloud & DevOps` | `IoT, Edge & Machine Learning` | `Flutter, Firebase & UI/UX` | `Game Engineering (Godot 4)`

### 01. Kedai Paradise — Cloud Web POS & 3-Pool Financial Control System
- **Slug:** `kedai-paradise-pos` | **Category:** `Full-Stack Web & Security` | **Year:** `2026 (Sep – Nov 2026)`
- **Role:** Group Leader, Lead Developer & QA Lead *(wrote core production code, architecture & QA)*
- **Links:**
  - GitHub: `https://github.com/BandarAbdulrab/kedai-paradise-pos`
  - Figma Prototype: `https://www.figma.com/proto/pKPToOFvliQBiRkbhwtdYP/Untitled?node-id=2-2&p=f&t=BggxTe7vldWUSmHM-1&scaling=contain&content-scaling=responsive&page-id=0%3A1&starting-point-node-id=2%3A2`
  - Live URL: *NONE (explicitly exclude temporary `kedaiparadise.my.id`)*
- **Stack:** `PHP 8.2`, `MySQL / MariaDB (11-Table 3NF)`, `Tailwind CSS`, `Vanilla ES6 JS`, `HTTPS / TLS 1.3`
- **Key Verified Metrics:** `10,049 LOC` · `Lighthouse Mobile: 95 Perf / 95 A11y / 0 CLS` (`7.2 KiB` first-party payload) · `114/114 QA PASS` (`54` manual + `48` peer + `12` automated) · `0 Rupiah Drift` · `11/11` byte-exact CSV parity · `360px` zero overflow.
- **Problem:** Kedai Paradise (local Purbalingga restaurant) relied on manual order math, paper income logs, and unrecorded static QRIS transfers—leaving zero visibility into per-order cost (HPP), kitchen fulfillment time, or net profit allocation.
- **Architecture Points:**
  - 3-tier modular PHP 8.2 (52 source files, 10,049 LOC) over 11 normalized InnoDB tables (3NF) with generated columns, check constraints, and dual-DB isolation separating demo vs. live accounts.
  - Atomic integer-Rupiah **3-Pool Fund Allocation** (Restock, Operating, Net Profit with strict 0-Rupiah delta) + **frozen modifier snapshots** so future menu edits never corrupt historical receipts.
  - OWASP defense-in-depth: TLS 1.3, HSTS, strict CSP, bcrypt, 5-attempt/15-min login lockout, 100% PDO prepared statements, HTTP/2 CSRF tokens, single-use checkout tokens, server-enforced RBAC, and CSV formula-injection escaping.
  - Full SDLC artifacts: 62-page IEEE 830 SRS (Rev. D.2), 26-screen Figma prototype, SCM baselines, and unified query layer guaranteeing Screen = Print/PDF = CSV.
- **Visuals (WebP in `public/images/`):** `kedai-dashboard.webp`, `kedai-pos.webp`, `kedai-erd.webp`

### 02. KharisMart — Offline-First Native Android POS, Stock & Debt System
- **Slug:** `kharismart-android-pos` | **Category:** `Native Android (Kotlin)` | **Year:** `2026 (Oct – Dec 2026)`
- **Role:** Project Manager & Lead Developer (BYTEALL Company) *(wrote core Kotlin/Compose code, schema & tests)*
- **Links:**
  - GitHub: `https://github.com/BandarAbdulrab/kharismart-android-pos`
  - APK Releases (`v1.2.00` Demo & Prod APKs): `https://github.com/BandarAbdulrab/kharismart-android-pos/releases/latest`
  - Figma Prototype: `https://www.figma.com/proto/un5DznH73T0XTMs3bA258C/prototiype_kharismart?node-id=330-313&t=A0V2tgM98yCcyrND-1&scaling=scale-down&content-scaling=fixed&page-id=330%3A312&starting-point-node-id=330%3A313`
- **Stack:** `Kotlin 2.0.21`, `Jetpack Compose (Material 3)`, `Room SQLite (WAL)`, `CameraX + ML Kit`, `WorkManager`, `MVVM`
- **Key Verified Metrics:** `152/152 Automated Tests PASS` (`36` JVM unit + `116` instrumented Compose UI tests) + `12/12` acceptance suites · `Rp 0/month` server cost (`100%` offline) · `10-Table SQLite` · Real store handover to Toko Kharisma (Ibu Sumarti).
- **Problem:** Family-run retail store Toko Kharisma suffered from manual counter math, stock discrepancies, untracked customer debts (*Buku Utang*), and unrecorded QRIS payments, and could not rely on paid monthly cloud POS subscriptions or unstable Wi-Fi.
- **Architecture Points:**
  - Single-Activity MVVM (`Compose UI → StateFlow ViewModels → Repositories → Room DAOs`) with lightweight manual DI and exact `Long`-integer Rupiah formatting.
  - 10-table Room SQLite (WAL mode) schema enforced with foreign keys and SQLite triggers preventing negative stock.
  - Dual barcode scanning (external USB/Bluetooth HID scanners + on-device CameraX & ML Kit), Cash/Static QRIS/Credit checkout, thermal/PDF/WhatsApp receipts.
  - Salted PBKDF2-HMAC-SHA256 PIN auth, 5-attempt lockout, Admin vs. Cashier RBAC hiding cost prices/profit from helpers, and WorkManager daily automated `.zip` backups (DB + photos) with atomic schema-validated restore.
- **Visuals (WebP in `public/images/`):** `kharismart-handover.webp`

### 03. MediaVerse — Self-Hosted Cloud Media Streaming Platform
- **Slug:** `mediaverse` | **Category:** `Cloud & DevOps` | **Year:** `2026 (Oct – Dec 2026)`
- **Role:** Project Lead & Compute Architect
- **Links:**
  - GitHub: `https://github.com/BandarAbdulrab/mediaverse`
  - Live URL: *NONE (evaluation VM scheduled for teardown after grading)*
- **Stack:** `Docker Compose`, `Nginx`, `Jellyfin 10.10.7`, `Ubuntu 24.04`, `S3 + Rclone FUSE`, `Cloudflare CDN`, `FFmpeg`, `k6 & JMeter`
- **Key Verified Metrics:** `SSL Labs A+` · `4/4` verified Nginx security headers · `0` corrupted frames across 4 devices (`Chrome`, `Firefox`, `iOS Safari`, `Android 4G`) · `~Rp 87.5k/month` actual runtime cost + `1,000-user` FinOps scaling model (`~Rp 3.1k/user/mo`) · `k6` & `JMeter` load tests (`10–25 VUs`, `0` server 5xx errors).
- **Problem:** Delivering reliable multi-device video streaming on a minimal budget VM without exhausting local SSD space or triggering CPU transcoding bottlenecks, while enforcing real host/transport security.
- **Architecture Points:**
  - Isolated Docker Compose network running Jellyfin (internal `:8096` only) behind Nginx 1.27 Alpine reverse proxy with Let's Encrypt Certbot auto-renewal.
  - Private IDCloudHost S3-compatible Object Storage attached read-only via a systemd-managed Rclone FUSE mount (`3 GB` VFS cache, `chmod 600` config).
  - Layered security: Cloud Firewall + UFW (TCP 22/80/443 only) + Fail2ban + key-only SSH + Cloudflare Full SSL + custom audit scripts.
  - FFmpeg batch transcode pipeline (`720p H.264/AAC +faststart`) enabling zero-transcode Direct Play.
- **Honesty / Caveat Notes:** Explicitly documents an open stream token-isolation finding in the audit log rather than hiding security trade-offs.
- **Visuals (Bespoke static SVG in `public/images/`):** `mediaverse-architecture.svg`

### 04. Slinga Flood EWS — Predictive IoT & ML Flood Early-Warning System
- **Slug:** `slinga-flood-ews` | **Category:** `IoT, Edge & Machine Learning` | **Year:** `2026 (Nov – Dec 2026)`
- **Role:** System Integrator, MQTT Failover & Lead Developer
- **Links:**
  - GitHub: `https://github.com/BandarAbdulrab/slinga-flood-ews`
  - Unpublished Coursework Technical Manuscript (External GitHub PDF, 6-page IMRaD): `https://github.com/BandarAbdulrab/slinga-flood-ews/blob/main/docs/Artikel_Slinga_Flood_EWS_Final_v2.pdf`
    - *Title:* *"Pemanfaatan Regresi Linier IoT Multi-Sensor Pada Sistem Prediksi Dini Banjir Jangka Pendek"* *(formatted for Jurnal Surya Informatika template — MUST be labeled as an unpublished coursework technical manuscript)*
- **Stack:** `ESP32 (C++/PlatformIO)`, `MQTT (HiveMQ & Local Mosquitto)`, `Python (scikit-learn)`, `Flutter Android`
- **Key Verified Metrics:** `15-Fold LOGO CV MAE: 1.38 ± 0.60 cm` (`RMSE 1.61 ± 0.61 cm`) · `-39.2% MAE vs. Persistence` (`2.27 cm`) & `-20.7% vs. 3× Linear Extrapolation` (`1.74 cm`) · `80.7% ± 18.3%` per-cycle 3-class risk accuracy · `0 critical HIGH↔LOW misses` across `667` OOF rows · `6.6 s` avg early-warning lead time (`2.5–12.1 s`) · `~Rp 530k–570k` prototype BOM (incl. hot spares).
- **Problem:** Static threshold water alarms only trigger *after* floodwater crosses danger levels, and typical IoT prototypes fail silently whenever Wi-Fi, cloud brokers, or backend servers disconnect.
- **Architecture Points:**
  - 4-layer architecture following official field observation with Desa Slinga Village Government (Klawing River corridor, Purbalingga): 3.3V sensor rig (`HC-SR04-P` 5-ping median, `FC-37` rain ADC, `DHT22`, `15.5 cm` mechanical float switch) → ESP32 → dual MQTT broker → Python ML backend & Flutter Android app.
  - 3-layer fault resilience: identical unscaled OLS regression weights embedded directly in ESP32 firmware for autonomous Edge Mode (`>6s` silence), dual-staleness Flutter dashboard (`>6s` / `>8s` + LWT), `0 s` mechanical float failsafe, and `<60 s` local Mosquitto failover.
- **Honesty / Scientific Rigor Notes:**
  - 100% real physical tank data (`16` cycles → faulty Cycle 7 splash anomaly transparently archived → `15` clean cycles, `667` leak-free shifted rows); dropped humidity after ablation worsened MAE by `+0.09 cm`.
  - Openly reported in Table 3 of the unpublished coursework technical manuscript that while Linear Regression won continuous forecast MAE, simple 3× extrapolation achieved higher raw HIGH-alarm trigger recall (`84.7%` vs. `66.9%`), paired with a realistic Phase 2 river-scale roadmap.
- **Visuals (WebP in `public/images/`):** `slinga-exhibition.webp`, `slinga-chart.webp`, `slinga-rig.webp`

### 05. K24Klik Redesign MVP — Cross-Platform Pharmacy UI/UX App
- **Slug:** `k24klik-flutter-redesign` | **Category:** `Flutter, Firebase & UI/UX` | **Year:** `2026 (May – Jun 2026)`
- **Role:** Sole Author, UI/UX Researcher & Developer
- **Links:**
  - Live Web App (Persistent): `https://k24-klik-redesign.web.app`
  - GitHub: `https://github.com/BandarAbdulrab/k24klik-flutter-redesign`
  - APK Releases: `https://github.com/BandarAbdulrab/k24klik-flutter-redesign/releases`
  - Figma Prototype: `https://www.figma.com/proto/MDeNCXh7pGWPCTnhioIHXV/Hi-Fi-Prototype?node-id=0-1&t=G1fAsL7AIrAYOMB5-1`
- **Stack:** `Flutter`, `Dart`, `Riverpod`, `Firebase Auth`, `Cloud Firestore`, `Firebase Hosting`, `Figma`
- **Key Verified Metrics:** `SUS Usability Score: 78.33` (`12` tested real users) · `32+` survey respondents + stakeholder interviews · `44×44pt` ergonomic thumb-zone CTAs · Live Web + Android APK · Bilingual EN/ID + Dark Mode.
- **Problem:** Nielsen's 10 Heuristics audit of the original pharmacy app exposed severe visual clutter, invasive pop-ups, and high cognitive load during urgent medicine purchases.
- **Architecture Points:**
  - Feature-first Flutter app with `flutter_riverpod` state management, Firebase Auth, real-time Cloud Firestore product/order sync, and adaptive mobile-to-desktop web layout.
- **Visuals (Bespoke static SVG in `public/images/`):** `k24klik-system-plate.svg`

### 06. Godot 4 Game Development Exhibition Showcase (3 Standalone Games)
- **Slug:** `godot-gamedev-exhibition` | **Category:** `Game Engineering (Godot 4)` | **Year:** `2026 (Oct – Dec 2026)`
- **Role:** Sole Developer of 3 Exhibited Titles *(Techno Creative Fest, UIN Saizu)*
- **Links:**
  - GitHub: `https://github.com/BandarAbdulrab/godot-gamedev-exhibition`
  - Playable Releases (`v2.0.0-exhibition`): `https://github.com/BandarAbdulrab/godot-gamedev-exhibition/releases/tag/v2.0.0-exhibition`
- **Stack:** `Godot Engine 4`, `GDScript`, `Forward+ PBR`, `Custom Ocean Shaders`, `Windows (.exe) & Android (.apk)`
- **Key Verified Metrics:** `3` standalone Godot 4 games · `3` renderers (`GL Compatibility`, `Mobile`, `Forward+ PBR`) · Live public booth showcase with zero downtime.
- **Problem:** Building three exhibition-ready games across 2D, mobile 3D, and desktop PBR 3D that withstand uninterrupted public booth traffic with zero crashes.
- **Architecture Points:**
  - *Platform Jumper* (2D pixel-art platformer with virtual joystick).
  - *Game Dev Saintek 3D* (3D island adventure with desktop/mobile ocean shaders, Windows & Android).
  - *BREACHPOINT: SAIZU* (flagship rain-lit 45m PBR 3D wave-survival FPS with 3 weapons, bone-tracked headshot hitboxes, Mixamo enemy waves + Armored Brute boss, terminal economy, attract mode, and persistent exhibition leaderboard).
- **Visuals (WebP in `public/images/`):** `godot-breachpoint.webp`, `godot-booth.webp`

---

## 4. Supporting Labs & Technical Breadth (5 Items)
1. **Computer & Network Security Practicum Labs (Modules 09–12)** (`2026`) — Ubuntu 26.04 LTS SSH hardening & Netplan troubleshooting, live client-side HTML5 Canvas LSB steganography & watermarking web app, C/Python buffer-overflow & SQLite SQLi remediation, C dynamic memory safety, and SHA-256 / AMSI malware triage.
   - Repo: `https://github.com/BandarAbdulrab/computer-network-security-labs`
   - Live Interactive Tool (Persistent): `https://bandarabdulrab.github.io/computer-network-security-labs/practice-10-steganography-watermarking/praktikum10.html`
   - Thumbnail: `public/images/security-stego.webp`
2. **Comparative Deep Learning Study: Classification & Clustering** (`2026`) — Supervised Custom CNN vs. MobileNetV2 Transfer Learning + Unsupervised raw-pixel K-Means vs. Convolutional Autoencoder + K-Means on 5,000 STL-10 images (`TensorFlow/Keras`, `OpenCV`, `scikit-learn`).
   - Repo: `https://github.com/BandarAbdulrab/deep-learning-image-study`
3. **Enterprise 6-VLAN Hotel Network Architecture** (`2025/2026`) — Cisco Packet Tracer 6-VLAN segmented hotel topology with L3 SVI Inter-VLAN routing, 5 DHCP pools, Extended ACL isolation, NAT/PAT, DNS/HTTP, 25-page report.
   - Repo: `https://github.com/BandarAbdulrab/hotel-enterprise-network`
   - Video Demo: `https://youtu.be/DgtrtNIOFgQ`
4. **Habit Tracker & Student Task Manager** (`2025`) — PHP 8, MySQL, AdminLTE 4 (Bootstrap 5), Chart.js, DataTables web app with RBAC and admin activity matrix.
   - Repo: `https://github.com/BandarAbdulrab/task-meneger`
   - Thumbnail: `public/images/habit-dashboard.webp`
5. **Smart Radar Traffic Control System (SABIC Summer Innovation Entry)** (`2020`) — High-school Arduino C++ 4-way ultrasonic sensor traffic density controller.
   - Repo: `https://github.com/BandarAbdulrab/arduino-traffic-control`

---

## 5. Verified System Benchmarks Ledger (5 Rows)
| System | Domain | Engineering Target | Verified Result | Project Slug |
| :--- | :--- | :--- | :--- | :--- |
| **Kedai Paradise POS** | Web / Finance | Perf ≥ 90 · 0 Rp Drift | Lighthouse 95/95/0 · 114/114 QA PASS | `kedai-paradise-pos` |
| **KharisMart Android** | Native Kotlin | 100% Offline · Auto QA | 152/152 JUnit & Compose UI PASS · Rp 0/mo | `kharismart-android-pos` |
| **MediaVerse Cloud** | Docker / S3 | Hardened TLS · Load Test | SSL Labs A+ · 4/4 Headers · k6 10–25 VUs | `mediaverse` |
| **Slinga Flood EWS** | ESP32 / ML | 0 Critical Misses · Failover | MAE 1.38 cm (-39.2%) · 0 Misses · 6.6 s Lead | `slinga-flood-ews` |
| **bandarabdulrab.dev** | Web / Edge | Fast Static · Strict Security | Lighthouse 95–100 · Strict CSP · Bot-Safe Contact | *(self)* |

---

## 6. Categorized Technical Stack
- **Languages:** Python, Kotlin, PHP 8.2, Dart, JavaScript, TypeScript, C / C++, SQL, GDScript
- **Web & Mobile:** Jetpack Compose (Material 3), Flutter (Riverpod), Tailwind CSS, HTML5 / CSS3, Room SQLite, Firebase
- **Cloud, Infra & Security:** Docker Compose, Nginx, Ubuntu Linux, MySQL / MariaDB (3NF), S3 + Rclone FUSE, Cloudflare CDN, MQTT, UFW / Fail2ban, Git & CI/CD
- **Testing, ML & Practices:** JUnit & Compose UI Tests, Grafana k6, Apache JMeter, Lighthouse, scikit-learn, TensorFlow / Keras, IEEE 830 SRS, OWASP Defense, Figma
