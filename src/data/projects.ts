export interface ProjectMetric {
  label: string;
  value: string;
}

export interface FlagshipProject {
  slug: string;
  title: string;
  shortTitle: string;
  category: string;
  year: string;
  role: string;
  tagline: string;
  summary: string;
  badge: string;
  statusNote?: string;
  image: string;
  imageAlt: string;
  secondaryImage?: string;
  secondaryImageCaption?: string;
  stack: string[];
  githubUrl: string;
  liveUrl?: string;
  releaseUrl?: string;
  figmaUrl?: string;
  manuscriptUrl?: string;
  metrics: ProjectMetric[];
  problem: string;
  architecture: string[];
  outcomes: string[];
}

export interface SupportingLab {
  title: string;
  category: string;
  year: string;
  summary: string;
  stack: string[];
  githubUrl: string;
  liveUrl?: string;
  liveLabel?: string;
}

export const FLAGSHIP_PROJECTS: FlagshipProject[] = [
  {
    slug: 'kedai-paradise-pos',
    title: 'Kedai Paradise — Cloud Web POS & 3-Pool Financial Control System',
    shortTitle: 'Kedai Paradise POS',
    category: 'Full-Stack Web & Security',
    year: '2026',
    role: 'Group Leader, Lead Developer & QA Lead',
    tagline: 'Production 10,049-LOC restaurant POS, live kitchen queue, and zero-drift 3-pool financial system.',
    summary:
      'Built from field interviews with a real restaurant in Purbalingga. Enforces atomic Rupiah integer accounting across 11 normalized InnoDB tables, defense-in-depth OWASP security, and 100% verified QA pass rates.',
    badge: 'Lighthouse 95 • 100% QA Pass',
    image: '/images/kedai-dashboard.webp',
    imageAlt: 'Kedai Paradise Admin Executive Dashboard',
    secondaryImage: '/images/kedai-pos.webp',
    secondaryImageCaption: 'Cashier POS workspace with dynamic category pills, modifier modal, and live cart merging.',
    stack: ['PHP 8.2', 'MySQL (3NF)', 'Tailwind CSS', 'Vanilla ES6 JS', 'HTTPS / TLS 1.3'],
    githubUrl: 'https://github.com/BandarAbdulrab/kedai-paradise-pos',
    figmaUrl: 'https://www.figma.com/proto/pKPToOFvliQBiRkbhwtdYP/Untitled?node-id=2-2&p=f&t=BggxTe7vldWUSmHM-1&scaling=contain&content-scaling=responsive&page-id=0%3A1&starting-point-node-id=2%3A2',
    metrics: [
      { label: 'Codebase', value: '10,049 LOC' },
      { label: 'Lighthouse Mobile', value: '95 Perf / 95 A11y / 0 CLS' },
      { label: 'QA Verification', value: '114/114 Tests PASS' },
      { label: 'Accounting Drift', value: '0 Rupiah Delta' },
    ],
    problem:
      'Kedai Paradise relied on manual order calculations, paper income logs, and unrecorded static QRIS transfers—leaving zero visibility into per-order cost (HPP), kitchen queue fulfillment times, or net profit allocation.',
    architecture: [
      '3-tier modular PHP 8.2 architecture backed by 11 normalized MySQL/MariaDB InnoDB tables (3NF) with generated columns, check constraints, and dual-DB isolation separating demo and live data.',
      'Atomic integer-Rupiah 3-Pool Fund Allocation (Restock, Operating, Net Profit) with frozen modifier snapshots so historical receipts and reports never drift if menu prices change later.',
      'Defense-in-depth security: TLS 1.3, HSTS, strict CSP, bcrypt password hashing, 5-attempt/15-min login lockout, 100% PDO prepared statements, HTTP/2 CSRF tokens, single-use checkout tokens, server-enforced RBAC, and CSV formula-injection protection.',
      'Full SDLC engineering discipline: 62-page IEEE 830 SRS (Rev. D.2), 26-screen Figma prototype, SCM baselines, and centralized query layer guaranteeing Screen = Print/PDF = CSV parity.',
    ],
    outcomes: [
      '100% QA verification across 54 manual E2E checks, 48 cross-module peer tests, and 12 automated suite assertions (7/7 defects fixed, 0 blockers).',
      'Lighthouse Mobile (Slow 4G): 95 Performance, 95 Accessibility, 0 CLS, 0 ms TBT, and a tiny 7.2 KiB first-party payload.',
      'Verified zero horizontal overflow at 360px mobile width and 11/11 byte-exact CSV reconciliation parity.',
    ],
  },
  {
    slug: 'kharismart-android-pos',
    title: 'KharisMart — Offline-First Native Android POS, Stock & Debt System',
    shortTitle: 'KharisMart Android POS',
    category: 'Native Android (Kotlin)',
    year: '2026',
    role: 'Project Manager & Lead Developer (BYTEALL)',
    tagline: 'Zero-server-cost native Android POS handed over to Toko Kharisma with 152/152 passing automated tests.',
    summary:
      'Native Kotlin & Jetpack Compose application solving retail counter checkout, dual hardware/camera barcode scanning, customer debt installments, RBAC privacy, and scheduled disaster recovery backups.',
    badge: '152/152 Tests PASS • Real Handover',
    image: '/images/kharismart-handover.webp',
    imageAlt: 'Final UAS handover meeting at Toko Kharisma with Ibu Sumarti',
    stack: ['Kotlin 2.0', 'Jetpack Compose', 'Room SQLite (WAL)', 'CameraX + ML Kit', 'WorkManager', 'MVVM'],
    githubUrl: 'https://github.com/BandarAbdulrab/kharismart-android-pos',
    releaseUrl: 'https://github.com/BandarAbdulrab/kharismart-android-pos/releases/latest',
    figmaUrl: 'https://www.figma.com/proto/un5DznH73T0XTMs3bA258C/prototiype_kharismart?node-id=330-313&t=A0V2tgM98yCcyrND-1&scaling=scale-down&content-scaling=fixed&page-id=330%3A312&starting-point-node-id=330%3A313',
    metrics: [
      { label: 'Automated Tests', value: '152/152 PASS' },
      { label: 'Monthly Server Cost', value: 'Rp 0 (100% Offline)' },
      { label: 'SQLite Schema', value: '10 Tables (WAL Mode)' },
      { label: 'Release Flavors', value: 'Side-by-Side Demo & Prod' },
    ],
    problem:
      'Toko Kharisma, a family-run convenience store, struggled with slow counter math, stock discrepancies, untracked customer debts (utang), unrecorded QRIS payments, and could not afford monthly cloud POS subscriptions.',
    architecture: [
      'Single-Activity MVVM (Compose UI -> StateFlow ViewModels -> Repositories -> Room DAOs) with lightweight manual DI via AppContainer and exact Long-integer Rupiah formatting.',
      '10-table Room SQLite (WAL mode) database guarded by foreign keys and SQLite triggers preventing negative stock or invalid settings rows.',
      'Dual barcode scanning supporting both external USB/Bluetooth HID scanners and on-device CameraX + Google ML Kit Barcode Scanning, plus Cash, Static QRIS, and linked Credit (Buku Utang) checkout.',
      'Salted PBKDF2-HMAC-SHA256 PIN authentication, 5-attempt lockout, Admin vs. Cashier RBAC hiding cost prices/profit from helpers, and WorkManager daily automated .zip backups (DB + compressed photos) with atomic restore.',
    ],
    outcomes: [
      '100% pass across 36 JVM unit tests, 116 instrumented & Compose UI tests across both demo and prod flavors, and 12/12 black-box acceptance suites.',
      'Published ready-to-install side-by-side Demo and Production APKs (v1.2.00) via GitHub Releases.',
      'Formally handed over to Toko Kharisma owner Ibu Sumarti alongside an operational user manual and staff training.',
    ],
  },
  {
    slug: 'mediaverse',
    title: 'MediaVerse — Self-Hosted Cloud Media Streaming Platform',
    shortTitle: 'MediaVerse Cloud Streaming',
    category: 'Cloud & DevOps',
    year: '2026',
    role: 'Project Lead & Compute Architect',
    tagline: 'Dockerized Jellyfin + Nginx + S3 Rclone FUSE + Cloudflare CDN benchmarked with k6 & FinOps modeling.',
    summary:
      'Production-style cloud media platform separating compute from S3 object storage on an Ubuntu 24.04 VM. Hardened to SSL Labs A+, stress-tested with k6/JMeter, and modeled for 1,000-user scaling.',
    badge: 'SSL Labs A+ • k6 Benchmarked',
    image: '/images/mediaverse-arch.svg',
    imageAlt: 'MediaVerse Cloud Streaming Architecture Diagram',
    stack: ['Docker Compose', 'Nginx', 'Jellyfin', 'Ubuntu 24.04', 'S3 + Rclone FUSE', 'Cloudflare CDN', 'k6 & JMeter'],
    githubUrl: 'https://github.com/BandarAbdulrab/mediaverse',
    metrics: [
      { label: 'TLS Rating', value: 'SSL Labs A+' },
      { label: 'Security Headers', value: '4 / 4 Verified' },
      { label: 'Direct Play Integrity', value: '0 Corrupted Frames' },
      { label: 'Actual Runtime Cost', value: '~Rp 87.5k / month' },
    ],
    problem:
      'Designing a budget-conscious cloud media streaming service requires decoupling limited VM disk space from media storage, eliminating costly real-time transcoding CPU bottlenecks, and enforcing production host/transport security.',
    architecture: [
      'Isolated Docker Compose network running Jellyfin 10.10.7 (internal port 8096 only) behind an Nginx 1.27 Alpine reverse proxy with memory limits and automated Let\'s Encrypt Certbot renewal hooks.',
      'Media library stored in private IDCloudHost S3-compatible Object Storage and attached read-only via a systemd-managed Rclone FUSE mount (3 GB VFS cache, chmod 600 config).',
      'Layered security combining Cloud Firewall, UFW (TCP 22/80/443 only), Fail2ban sshd jail, key-only SSH, Cloudflare Full SSL, and custom audit shell scripts.',
      'FFmpeg batch pipeline pre-encoding all library videos to standardized 720p H.264/AAC +faststart MP4 for zero-transcode Direct Play across desktop and mobile browsers.',
    ],
    outcomes: [
      'Achieved SSL Labs A+, 4/4 security headers, 0 corrupted frames across Chrome, Firefox, iOS Safari, and Android 4G, and documented an open token-isolation audit finding honestly.',
      'Executed reproducible Grafana k6 & Apache JMeter HTTP Range load tests comparing Origin vs. Cloudflare across 10–25 virtual users (0 server 5xx errors).',
      'Delivered complete FinOps billing analysis (~Rp 87.5k/mo live cost) and a 1,000-user multi-VM scaling model (~Rp 3.1k/user/month).',
    ],
  },
  {
    slug: 'slinga-flood-ews',
    title: 'Slinga Flood EWS — Predictive IoT & ML Flood Early-Warning System',
    shortTitle: 'Slinga Flood EWS',
    category: 'IoT, Edge & Machine Learning',
    year: '2026',
    role: 'System Integrator, MQTT Failover & Lead Developer',
    tagline: '4-layer predictive ESP32 + MQTT + ML + Flutter flood early-warning system with 0 critical misses.',
    summary:
      'Built for Desa Slinga along the Klawing River corridor. Streams 2-second multi-sensor telemetry, forecasts water levels 30 seconds ahead via unscaled OLS regression on both Python and ESP32, and survives Wi-Fi or broker outages.',
    badge: 'MAE 1.38 cm • 0 Critical Misses',
    image: '/images/slinga-exhibition.webp',
    imageAlt: 'Slinga Flood EWS live tabletop rig and IoT exhibition demo',
    secondaryImage: '/images/slinga-chart.webp',
    secondaryImageCaption: 'Held-out Cycle 14 predictive time-series evaluation vs. baseline persistence and actual water levels.',
    stack: ['ESP32 (C++)', 'MQTT (HiveMQ / Mosquitto)', 'Python', 'scikit-learn', 'Flutter Android'],
    githubUrl: 'https://github.com/BandarAbdulrab/slinga-flood-ews',
    manuscriptUrl: 'https://github.com/BandarAbdulrab/slinga-flood-ews/blob/main/docs/Artikel_Slinga_Flood_EWS_Final_v2.pdf',
    metrics: [
      { label: '15-Fold LOGO CV MAE', value: '1.38 ± 0.60 cm' },
      { label: 'vs. Baselines', value: '-39.2% Pers. / -20.7% Extrap.' },
      { label: 'Safety Record', value: '0 Critical Misses' },
      { label: 'Early Warning Lead', value: '6.6 s avg (2.5–12.1 s)' },
    ],
    problem:
      'Static threshold water alarms only trigger after floodwater already crosses the danger line, and single-point-of-failure IoT prototypes fail silently whenever Wi-Fi, cloud MQTT brokers, or backend laptops disconnect.',
    architecture: [
      '4-layer architecture: 3.3V multi-sensor tank rig (5-ping burst median HC-SR04-P ultrasonic, FC-37 rain ADC, DHT22, 15.5 cm mechanical float failsafe) -> ESP32 DevKit V1 -> dual MQTT broker -> Python ML engine & Flutter Android dashboard.',
      'Identical unscaled OLS Linear Regression equation deployed in both Python and C++ on the ESP32 so the microcontroller enters autonomous Edge Mode after >6s of risk silence.',
      'Dual-staleness Flutter app switches seamlessly to edge predictions (>6s) or offline warning (>8s / MQTT LWT) so the screen never freezes on green; local Mosquitto broker offers <60s failover.',
      'Rigorous data auditing: collected 16 real physical pouring cycles (0% synthetic), transparently archived faulty Cycle 7 splash anomaly, evaluated via leak-free 15-fold LOGO CV, and dropped humidity honestly after ablation worsened MAE by +0.09 cm.',
    ],
    outcomes: [
      'Achieved 1.38 cm MAE (-39.2% vs. Persistence, -20.7% vs. 3× linear extrapolation), RMSE 1.61 cm, 80.7% per-cycle 3-class risk accuracy, and 0 critical HIGH↔LOW misses across all 667 out-of-fold rows.',
      'Co-authored a 6-page IMRaD technical research manuscript (unpublished coursework paper formatted for Jurnal Surya Informatika) transparently reporting both forecast gains and where simple 3× extrapolation still outperformed LR on raw HIGH-alarm trigger recall (84.7% vs. 66.9%).',
      'Operational replay triggered warnings 6.6 s before crossing the 15.0 cm danger line under a ~Rp 570k BOM (including hot spares), paired with a realistic Phase 2 river-scale field roadmap.',
    ],
  },
  {
    slug: 'k24klik-flutter-redesign',
    title: 'K24Klik Redesign MVP — Cross-Platform Pharmacy UI/UX App',
    shortTitle: 'K24Klik Flutter Redesign',
    category: 'Flutter, Firebase & UI/UX',
    year: '2026',
    role: 'Sole Author, UI/UX Researcher & Developer',
    tagline: 'Design Thinking pharmacy app redesign shipped live on Flutter Web & Android with a 78.33 SUS score.',
    summary:
      'End-to-end HCI research and responsive cross-platform Flutter MVP backed by Firebase Auth and Cloud Firestore—eliminating visual clutter and invasive pop-ups with ergonomic thumb-zone design.',
    badge: 'Live Web App • SUS 78.33',
    image: '/images/k24klik-preview.svg',
    imageAlt: 'K24Klik Redesign MVP UI/UX highlights and live web app preview',
    stack: ['Flutter', 'Dart', 'Riverpod', 'Firebase Auth', 'Cloud Firestore', 'Firebase Hosting', 'Figma'],
    githubUrl: 'https://github.com/BandarAbdulrab/k24klik-flutter-redesign',
    liveUrl: 'https://k24-klik-redesign.web.app',
    releaseUrl: 'https://github.com/BandarAbdulrab/k24klik-flutter-redesign/releases',
    figmaUrl: 'https://www.figma.com/proto/MDeNCXh7pGWPCTnhioIHXV/Hi-Fi-Prototype?node-id=0-1&t=G1fAsL7AIrAYOMB5-1',
    metrics: [
      { label: 'SUS Usability Score', value: '78.33 (Acceptable)' },
      { label: 'Empirical Research', value: '32 Surveys + Interviews' },
      { label: 'Platforms', value: 'Web (Live) + Android APK' },
      { label: 'Ergonomics', value: '44×44pt Thumb Zone' },
    ],
    problem:
      'Heuristic evaluation of the original local pharmacy app revealed severe visual clutter, invasive promotional pop-ups, and confusing navigation paths that increased cognitive load during urgent medicine purchases.',
    architecture: [
      'Feature-first Flutter architecture using flutter_riverpod for reactive cart, favorites, locale, and theme state management.',
      'Real Firebase Authentication (sign-up, login, password reset) and Cloud Firestore real-time product catalog, user profiles, and order history.',
      'Adaptive responsive UI automatically scaling from edge-to-edge mobile touch layouts to constrained desktop web viewports, paired with instant EN/ID bilingual switching and dark mode.',
    ],
    outcomes: [
      'Validated high-fidelity redesign across 12 real test users using the System Usability Scale (SUS), earning 78.33.',
      'Deployed live on Firebase Hosting (k24-klik-redesign.web.app) alongside a compiled Android APK release.',
    ],
  },
  {
    slug: 'godot-gamedev-exhibition',
    title: 'Godot 4 Game Development Exhibition Showcase (3 Standalone Games)',
    shortTitle: 'Godot 4 Exhibition Showcase',
    category: 'Game Engineering (Godot 4)',
    year: '2026',
    role: 'Sole Developer of 3 Exhibited Titles',
    tagline: 'Three Godot 4 games—culminating in a 3D Forward+ PBR FPS—exhibited live at Techno Creative Fest.',
    summary:
      'Traces a complete game engineering progression from a 2D pixel-art platformer and a cross-platform 3D island adventure to BREACHPOINT: SAIZU, a rain-lit 3D wave-survival FPS built for live public booth play.',
    badge: '3 Games • Live Public Exhibition',
    image: '/images/godot-breachpoint.webp',
    imageAlt: 'BREACHPOINT: SAIZU 3D PBR FPS in-game screenshot',
    secondaryImage: '/images/godot-booth.webp',
    secondaryImageCaption: 'Live Kelompok 5 exhibition booth at Techno Creative Fest, UIN Saizu.',
    stack: ['Godot Engine 4', 'GDScript', 'Forward+ PBR', 'Custom Shaders', 'Windows & Android'],
    githubUrl: 'https://github.com/BandarAbdulrab/godot-gamedev-exhibition',
    releaseUrl: 'https://github.com/BandarAbdulrab/godot-gamedev-exhibition/releases/tag/v2.0.0-exhibition',
    metrics: [
      { label: 'Standalone Titles', value: '3 Godot 4 Games' },
      { label: 'Renderers Mastered', value: 'GL Compat, Mobile, Forward+' },
      { label: 'Flagship FPS', value: 'BREACHPOINT: SAIZU' },
      { label: 'Distributions', value: 'Windows .exe & Android .apk' },
    ],
    problem:
      'Delivering engaging, crash-free live exhibition games requires tight frame pacing, intuitive multi-device input (gamepad, keyboard/mouse, and Android touch), and self-resetting attract/leaderboard loops for walk-up visitors.',
    architecture: [
      '01 — Platform Jumper (GL Compatibility): 16×16 pixel-art 2D platformer with double-jump physics, patrolling enemies, moving platforms, and on-screen virtual touch joystick.',
      '02 — Game Dev Saintek 3D (Mobile Renderer): Third-person 3D island adventure with custom desktop/mobile ocean shaders, checkpoints, projectile combat, and Windows + Android exports.',
      '03 — BREACHPOINT: SAIZU (Forward+ PBR): Rain-lit 45m courtyard FPS featuring 3 realistic weapons, bone-tracked headshot hitboxes, escalating Mixamo enemy waves with an Armored Brute boss, an in-game terminal economy, attract mode, and persistent exhibition leaderboard.',
    ],
    outcomes: [
      'Successfully exhibited live to students and visitors at Techno Creative Fest (UIN Saizu) with zero exhibition booth downtime.',
      'Distributed playable Windows (.exe) and Android (.apk) builds via GitHub Releases (v2.0.0-exhibition).',
    ],
  },
];

export const SUPPORTING_LABS: SupportingLab[] = [
  {
    title: 'Computer & Network Security Practicum Labs (Modules 09–12)',
    category: 'Security Engineering',
    year: '2026',
    summary:
      'Ubuntu 26.04 LTS SSH server hardening & Netplan setup, client-side HTML5 Canvas LSB steganography & watermarking tool, C/Python buffer-overflow & SQLi remediation, C dynamic memory safety, and SHA-256 / AMSI malware triage.',
    stack: ['Ubuntu SSH', 'C (GCC)', 'Python', 'SQLite', 'HTML5 Canvas', 'SHA-256'],
    githubUrl: 'https://github.com/BandarAbdulrab/computer-network-security-labs',
    liveUrl:
      'https://bandarabdulrab.github.io/computer-network-security-labs/practice-10-steganography-watermarking/praktikum10.html',
    liveLabel: 'Try Live Steganography Tool',
  },
  {
    title: 'Comparative Deep Learning Study: Classification & Clustering',
    category: 'Machine Learning / CV',
    year: '2026',
    summary:
      'Empirical comparison of Supervised Custom CNN vs. Transfer Learning (MobileNetV2) on multi-class car brands, plus Unsupervised raw-pixel K-Means vs. Convolutional Autoencoder + K-Means on 5,000 STL-10 images.',
    stack: ['Python', 'TensorFlow 2', 'Keras', 'MobileNetV2', 'Scikit-Learn', 'OpenCV'],
    githubUrl: 'https://github.com/BandarAbdulrab/deep-learning-image-study',
  },
  {
    title: 'Enterprise 6-VLAN Hotel Network Architecture',
    category: 'Computer Networks',
    year: '2025/2026',
    summary:
      'Segmented 6-VLAN Cisco Packet Tracer infrastructure with Layer-3 SVI Inter-VLAN routing, 5 DHCP pools, Extended ACL isolation protecting financial servers from guest Wi-Fi, NAT/PAT, and internal DNS/HTTP.',
    stack: ['Cisco Packet Tracer', 'VLAN / SVI', 'Extended ACLs', 'DHCP', 'NAT/PAT'],
    githubUrl: 'https://github.com/BandarAbdulrab/hotel-enterprise-network',
    liveUrl: 'https://youtu.be/DgtrtNIOFgQ',
    liveLabel: 'Watch Demo Video',
  },
  {
    title: 'Habit Tracker & Student Task Manager',
    category: 'Full-Stack Web',
    year: '2025',
    summary:
      'PHP 8 & MySQL student productivity app built with AdminLTE 4 (Bootstrap 5), Chart.js progress analytics, DataTables, habit check-in history, and a role-based admin user-activity matrix.',
    stack: ['PHP 8', 'MySQL', 'AdminLTE 4', 'Bootstrap 5', 'Chart.js'],
    githubUrl: 'https://github.com/BandarAbdulrab/task-meneger',
  },
  {
    title: 'Smart Radar Traffic Control System (SABIC Innovation Entry)',
    category: 'Embedded / Early Origin',
    year: '2020',
    summary:
      'High-school Makerspace Arduino C++ controller using 4 HC-SR04 ultrasonic sensors to measure road density and dynamically prioritize traffic light green phases; prepared for the SABIC Summer Innovation Program.',
    stack: ['Arduino', 'C++', 'Ultrasonic Sensors', 'Embedded Systems'],
    githubUrl: 'https://github.com/BandarAbdulrab/arduino-traffic-control',
  },
];

export const SKILL_GROUPS = [
  {
    title: 'Languages',
    items: ['Python', 'Kotlin', 'PHP 8.2', 'Dart', 'JavaScript', 'TypeScript', 'C / C++', 'SQL', 'GDScript'],
  },
  {
    title: 'Web & Mobile',
    items: ['Jetpack Compose', 'Flutter & Riverpod', 'Astro', 'Tailwind CSS', 'HTML5 / CSS3', 'Room SQLite', 'Firebase'],
  },
  {
    title: 'Cloud, Infra & Security',
    items: ['Docker Compose', 'Nginx', 'Ubuntu Linux', 'MySQL / MariaDB', 'S3 + Rclone FUSE', 'Cloudflare CDN', 'MQTT', 'UFW / Fail2ban', 'Git & CI/CD'],
  },
  {
    title: 'Testing, ML & Practices',
    items: ['JUnit & Compose UI Tests', 'Grafana k6', 'Apache JMeter', 'Lighthouse', 'scikit-learn', 'TensorFlow / Keras', 'IEEE 830 SRS', 'OWASP Defense', 'Figma'],
  },
];
