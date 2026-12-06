# বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয় (BUTPHS) — পূর্ণাঙ্গ ফাংশনাল প্যারিটি, লোগো-ভিত্তিক থিম ও স্বতন্ত্র ভিজ্যুয়ালাইজেশন মাস্টার প্ল্যান

বর্তমান অ্যাপ শুধু লাইট মোড ব্যবহার করে। নিচের থিম-সংক্রান্ত পরিকল্পনা ও পরীক্ষার ফল আগের সংস্করণের রেকর্ড।

> **উদ্দেশ্য:** `bhs-edu-frontend` (ভোজেশ্বর উচ্চ বিদ্যালয় — রেফারেন্স সম্পূর্ণ অ্যাপ) এবং `edu-backend`-এর আলোকে `butphs-edu-frontend`-এর **১০০% ফাংশনাল সমতা (Functional Parity)** নিশ্চিত করা, পাশাপাশি BUTPHS-এর অফিশিয়াল লোগো থেকে প্রাইমারি/সেকেন্ডারি/অ্যাকসেন্ট কালার নির্বাচন করে সম্পূর্ণ ভিন্ন, আধুনিক ও স্বতন্ত্র **থিম, ইউআই ও ডেটা ভিজ্যুয়ালাইজেশন** প্রয়োগ করা।
> **অবস্থান:** `butphs-edu-frontend/docs/butphs-full-parity-and-retheme-plan.md`
> **ভেরিফিকেশন মোড:** প্রতিটি ফেজ শেষে `tsc --noEmit` + Chrome Remote Debugging (`127.0.0.1:9222`) দিয়ে `http://localhost:3001`-এ লাইভ ব্রাউজার ভেরিফিকেশন বাধ্যতামূলক।

---

## ০. সংগৃহীত এক্সেস, এনভায়রনমেন্ট ও লাইভ বেসলাইন (Verified Access Inventory)

### ক. লোকাল সার্ভার ও কানেক্টিভিটি
| সার্ভিস | পোর্ট / ঠিকানা | অবস্থা |
| :--- | :--- | :--- |
| **PostgreSQL (Docker)** | `localhost:5432` (`butphs-postgres`, DB: `mydb`, User: `myuser`) | ✅ চলমান ও সিডেড (৮২ টেবিল, ১৮ মাইগ্রেশন) |
| **Redis (Docker)** | `localhost:6379` (`butphs-redis`) | ✅ চলমান |
| **Backend API (`edu-backend`)** | `http://localhost:4000/api/v1` | ✅ চলমান |
| **BHS Reference App (`bhs-edu-frontend`)** | `http://localhost:3000` | ✅ চলমান |
| **BUTPHS Target App (`butphs-edu-frontend`)** | `http://localhost:3001` | ✅ চলমান |
| **Chrome Remote Debugging** | `127.0.0.1:9222` | ✅ সংযুক্ত |

### খ. `.env` কনফিগারেশন সারসংক্ষেপ
- **`edu-backend/.env`:** `PORT=4000`, `DATABASE_URL=postgresql://myuser:mypassword@localhost:5432/mydb`, `REDIS_HOST=localhost`, `REDIS_PORT=6379`, `SEED_DEMO_DATA=true`, `STORAGE_PROVIDER=cloudinary`
- **`butphs-edu-frontend/.env` & `bhs-edu-frontend/.env`:**
  - `NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1`
  - `NEXT_PUBLIC_USE_MOCK_API=false`
  - `NEXT_PUBLIC_ENABLE_STUDENT_PORTAL=false`
  - `NEXT_PUBLIC_ENABLE_FUTURE_MODULES=false`

### গ. যাচাইকৃত পোর্টাল লগইন ক্রেডেনশিয়াল (সকল রোল)
> নোট: এই কনভার্সেশনে `edu-backend`-এ `npm run prisma:seed` রান করে ডেটাবেজ পূর্ণাঙ্গভাবে সিড করা হয়েছে এবং লাইভ API (`POST /api/v1/auth/...`) টেস্ট করা হয়েছে।

| রোল / পোর্টাল | লগইন রুট (BUTPHS) | ইমেইল / মোবাইল | পাসওয়ার্ড | অতিরিক্ত কী | API ভেরিফিকেশন |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **ADMIN** | `/sys-gate-113585` | `butphs@admin.com` / `01700000000` (বিকল্প: `butphs@dev.com` / `01834140688`) | ENV (`ADMIN_PASSWORD`) | Gate Key: ENV (`ADMIN_GATE_KEY`) | ✅ `200 OK` |
| **TEACHER** | `/login` অথবা `/teacher-login` | `teacher@example.com` / `01711111111` | `teacherpassword` | — | ✅ `200 OK` |
| **PARENT (Guardian)** | `/login` অথবা `/parent-login` | `parent@example.com` / `01822222222` | `parentpassword` | — | ✅ `200 OK` |
| **ACCOUNTANT** | `/login` অথবা `/accountant-login` | `accountant@example.com` / `01933333333` | `accountantpassword` | — | ✅ সিডেড (`seedDemoUsers`) |
| **STUDENT** | `/student/*` | `NEXT_PUBLIC_ENABLE_STUDENT_PORTAL=false` (BHS-এর সাথে সমতা বজায় রেখে ফিচার ফ্ল্যাগ অনুযায়ী নিয়ন্ত্রিত) | — | — | BHS প্যারিটি |

> **সতর্কতা:** ব্যাকএন্ড লগইন এন্ডপয়েন্টে `@ThrottleLogin()` রেট-লিমিট আছে। ব্রাউজার টেস্টে প্রতিটি রোলের সেশন একবার লগইন করে পুরো পোর্টাল চেক করা হবে যাতে অযথা `429` না আসে।

---

## ১. BUTPHS লোগো-ভিত্তিক কালার প্যালেট ও ডিজাইন ডিসিশন

### ক. বর্তমান অসঙ্গতি (অডিট ফলাফল)
- BHS লোগোর মূল রং সবুজ (Forest Green `#1C6440`), কিন্তু BUTPHS-এর অফিশিয়াল লোগো (`public/assets/aistudio/image_3507846a.png` এবং `public/logo.png`)-তে কোনো সবুজ রং নেই।
- বর্তমানে `butphs-edu-frontend/src/index.css`-এ BHS থেকে আসা `--primary: #1F7A4D` (Forest Green) এবং `app/` ও `src/`-এর প্রায় **৩৪টি নন-মক ফাইলে ১৭১+ জায়গায়** হার্ডকোডেড সবুজ হেক্স (`#1F7A4D`, `#1C6440`, `#093B1F`, `#185536`, `#14492E`, `#DCF2E6`, `#96D0AB` ইত্যাদি) রয়ে গেছে।

### খ. BUTPHS লোগো থেকে নির্ধারিত স্বতন্ত্র কালার সিস্টেম
BUTPHS-এর অফিশিয়াল মনোগ্রাম থেকে সরাসরি পিক্সেল-বিশ্লেষণ করে নিচের কালার সিস্টেম নির্ধারণ করা হলো:
- **Primary — Royal Crest Navy (`#102A78`):** লোগোর মূল বৃত্তাকার বাংলা শিরোনাম (*"বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়"*) থেকে সংগৃহীত গভীর রাজকীয় নীল। (Hover: `#0B1F5C`, Dark Mode Primary: `#4D88FF`)
- **Secondary — Laurel Cerulean Blue (`#0074D9`):** লোগোর দু'পাশের পাতার মালা (Laurel Wreath) ও *"স্থাপিতঃ ১৮৯৮ খ্রি."* লেখা থেকে সংগৃহীত উজ্জ্বল সিরুলিয়ান নীল। (Dark Mode Secondary: `#38A3FF`)
- **Accent / Highlight — Heritage Crest Gold (`#C4A449`):** লোগোর ডাবল বৃত্তাকার বর্ডার ও *"শিক্ষাই আলো · জ্ঞানই শক্তি"* ফিতা থেকে সংগৃহীত ঐতিহ্যবাহী সোনালি। (Dark Mode Accent: `#E2C15A`)
- **Alert / Torch Accent — Torch Crimson (`#D62828`):** লোগোর ৫টি তারকা ও উন্মুক্ত বইয়ের ওপর প্রজ্জ্বলিত মশাল/শিখা থেকে সংগৃহীত লাল। (Dark Mode Destructive: `#F05252`)
- **Semantic Neutral & Tints:**
  - Light Background: `#F5F7FC`, Surface: `#FFFFFF`, Surface Muted: `#EAEFF8`, Foreground: `#0F1B3D`, Muted Foreground: `#475569`, Border: `#DCE3F0`
  - Dark Background: `#091126`, Surface: `#101B38`, Surface Muted: `#18274D`, Foreground: `#F1F5FB`, Muted Foreground: `#94A3B8`, Border: `#24355E`
  - Tints: `--tint-navy: #E5ECFB`, `--tint-azure: #E0F1FE`, `--tint-gold: #FBF4DE`, `--tint-crimson: #FDE8E8` (সেমান্টিক সাকসেস/উপস্থিতি সূচকের জন্য কেবল স্ট্যাটাস ব্যাজে `#15803D` / `#DCFCE7` সীমাবদ্ধ থাকবে; ব্র্যান্ড বা UI ক্রোমে কখনোই নয়)।

### গ. ভিজ্যুয়ালাইজেশন ও লেআউটে BHS থেকে পার্থক্য
- **BHS:** ডার্ক ফরেস্ট গ্রিন গ্লাস হেডার, সবুজ পোর্টাল সাইডবার, মডার্ন স্লেট-গ্রিন কার্ড ও চার্ট।
- **BUTPHS:** Royal Navy + Heritage Gold অ্যাকাডেমিক ক্রেস্ট হেডার, Laurel Blue অ্যাক্টিভ হাইলাইট, স্বতন্ত্র বেন্টো/কার্ড বর্ডার-অ্যাকসেন্ট, Recharts ও SVG ভিজ্যুয়ালাইজেশনে Navy–Cerulean–Gold–Crimson ডেটা প্যালেট, স্বতন্ত্র হিরো/নোটিশ/হোম লেআউট এবং অফিশিয়াল Navy & Gold A4 প্রিন্ট স্টেশনারি।

---

## ২. কোডবেস প্যারিটি অডিট সারসংক্ষেপ (`bhs-edu-frontend` বনাম `butphs-edu-frontend`)

১. **পাবলিক শেল ও নেভিগেশন গ্যাপ:**
   - `PublicLayout.tsx` (BUTPHS ১৮ লাইন বনাম BHS ৩১৩ লাইন): BHS-এ `NoticeTickerBar`, `PublicQuickSearchModal` (`Ctrl+K`), এবং `PublicHeader`-এ লাইট/ডার্ক থিম সুইচার আছে; BUTPHS-এ এগুলো মিসিং।
   - `HomePage.tsx`, `HomeShowcaseSliders.tsx`, `SchoolVisualizations.tsx`, `ButphsShowcasePages.tsx`: কিছু ইংরেজি/মিশ্র টেক্সট আছে (`Why Study Here`, `Smart Classrooms`, `Science & ICT Lab`, `ফল দেখুন · Results`), ডার্ক মোড (`dark:`) সাপোর্ট অসম্পূর্ণ, এবং সবুজ হেক্স হার্ডকোডেড।
   - `src/constants/butphs-navigation.ts`-এ অব্যবহৃত `ADMIN_NAV_ITEMS`, `TEACHER_NAV_ITEMS`, `PARENT_NAV_ITEMS`, `ACCOUNTANT_NAV_ITEMS` আছে যেগুলোতে ভুল পোর্টাল URL (`/admin/admissions`, `/admin/rfid`, `/parent/fees` ইত্যাদি) রয়েছে — এগুলো পরিষ্কার করতে হবে।
২. **অথেনটিকেশন গ্যাপ:**
   - `AuthPages.tsx`: BHS-এ `DemoLoginCards` আছে, BUTPHS-এ নেই; উভয়ের ফাংশনাল লজিক ও রোল-ভিত্তিক রিডাইরেক্ট মিলিয়ে নিতে হবে।
   - `/sys-gate-113585`, `/login`, `/teacher-login`, `/parent-login`, `/accountant-login`, `/admin-login` রুটগুলোর UX ও ভিজ্যুয়াল BUTPHS থিমে সাজাতে হবে।
৩. **API ও হাইব্রিড বেস কুয়েরি:**
   - `src/lib/api/hybrid-base-query.ts` (BUTPHS-এ `useMockApi && !requireLiveApi` আছে) যাচাই করে নিশ্চিত করতে হবে লাইভ ব্যাকএন্ডের সাথে সব রিকোয়েস্ট, এরর হ্যান্ডলিং ও ফলো-আপ প্যারিটি ঠিক আছে।
৪. **পোর্টালসমূহ (`admin`, `teacher`, `accountant`, `parent`, `student`) ও প্রিন্ট ডকুমেন্ট:**
   - ফাংশনাল মডিউলগুলো BHS-এর সাথে প্রায় মিল রয়েছে, তবে `AdminDashboard*`, `PortalSidebar`, `PortalMobileDrawer`, `PortalHeader`, `finance-ui.tsx`, `DuesPage.tsx`, `CashbookReportsPage.tsx`, `NoticeDocumentViewer.tsx`, `PrintDocuments.tsx`, `ExamPrintDocuments.tsx`-এ হার্ডকোডেড সবুজ রং ও BHS-এর মতো ভিজ্যুয়ালাইজেশন রয়ে গেছে — এগুলো সম্পূর্ণ BUTPHS থিম ও স্বতন্ত্র ভিজ্যুয়ালাইজেশনে রূপান্তর করতে হবে এবং BHS-এর সব ফাংশনাল ফিচার কাজ করছে কিনা তা ব্রাউজারে টেস্ট করতে হবে।

---

## ৩. স্বয়ংক্রিয় লুপ এক্সিকিউশন নীতিমালা (Autonomous Loop Rules)

1. **Sequential Gate Rule:** `Phase N বাস্তবায়ন → Static Check (tsc --noEmit) → Browser Verification (localhost:3001) → Fix any issues → Phase N Done → Auto-start Phase N+1`।
2. **No Early Stop:** প্রতিটি ফেজ ১০০% পাস না করা পর্যন্ত পরের ফেজে যাওয়া যাবে না এবং সব ফেজ শেষ না হওয়া পর্যন্ত থামা যাবে না।
3. **Resilience:** যদি ডেভ সার্ভার (`3001`) বা ব্যাকএন্ড (`4000`) থেমে যায়, সাথে সাথে রিস্টার্ট করে কাজ চালিয়ে যেতে হবে।
4. **Functional Integrity:** ব্যাকএন্ড API-এর কোনো JSON payload key, TypeScript contract বা বিজনেস লজিক ভাঙা যাবে না; BHS-এর সব ফাংশনাল ফিচার BUTPHS-এ সম্পূর্ণ সচল থাকবে।

---

## ৪. ধাপে-ধাপে ফেজ পরিকল্পনা (Step-by-Step Phases)

### Phase 1: লোগো-ভিত্তিক ডিজাইন টোকেন, গ্লোবাল থিম ও UI প্রিমিটিভস
- [x] `src/index.css`: Royal Navy (`#102A78`), Laurel Cerulean (`#0074D9`), Heritage Gold (`#C4A449`), Torch Crimson (`#D62828`) ভিত্তিক `:root` ও `.dark` টোকেন, `.glass-dark` / `.glass-light` (Navy glass), এবং `.portal-sidebar-scroll` (Laurel Blue/Gold scrollbar) সেট করা।
- [x] `src/config/school.ts` ও `app/layout.tsx`: স্কুল প্রোফাইল, মেটাডাটা, ফ্যাভিকন/লোগো ও ব্র্যান্ড কনফিগ যাচাই।
- [x] `src/components/ui/{button,input,select,textarea,primitives}.tsx` ও `src/components/shared/Feedback.tsx`: হার্ডকোডেড সবুজ অপসারণ করে BUTPHS টোকেন ও `SchoolEmblem` আপডেট করা।
- [x] **Verification Gate:** `npx tsc --noEmit` পাস + ব্রাউজারে `http://localhost:3001` লোড করে থিম কালার ও ফন্ট যাচাই।

### Phase 2: পাবলিক লেআউট, হেডার, ফুটার, কুইক সার্চ (`Ctrl+K`) ও ডার্ক মোড প্যারিটি
- [x] `PublicLayout.tsx`: `NoticeTickerBar`, `PublicQuickSearchModal` (`Ctrl+K`), এবং Redux-ভিত্তিক Light/Dark থিম স্টেট ইন্টিগ্রেট করা।
- [x] `PublicHeader.tsx` ও `PublicMobileMenu.tsx`: BUTPHS-এর স্বতন্ত্র Royal Navy + Heritage Gold + Cerulean হেডার ডিজাইন তৈরি, থিম টগল বাটন ও কুইক সার্চ ট্রিগার যোগ করা, পোর্টাল লগইন ও ভর্তি বাটন সঠিকভাবে যুক্ত করা।
- [x] `PublicFooter.tsx`: BUTPHS ব্র্যান্ড, লাইভ `useGetInstitutionProfileQuery` (`isButphsProfile` গার্ড সহ), পেমেন্ট তথ্য, সামাজিক লিংক ও ডার্ক মোড সাপোর্ট।
- [x] `src/constants/butphs-navigation.ts`: অব্যবহৃত ভুল পোর্টাল `*_NAV_ITEMS` রিমুভ এবং প্রতিটি পাবলিক নেভ লিংক `app/(public)/`-এর প্রকৃত রুটের সাথে ১০০% মেলানো।
- [x] **Verification Gate:** `tsc --noEmit` + ব্রাউজারে `375px`, `768px`, `1440px` ভিউপোর্টে নেভ ড্রপডাউন, মোবাইল মেনু, `Ctrl+K` সার্চ, Notice Ticker এবং Dark/Light টগল ভেরিফাই।

### Phase 3: পাবলিক হোমপেজ, শোকেস পেজসমূহ ও ডেটা ভিজ্যুয়ালাইজেশন
- [x] `src/views/public/HomePage.tsx`, `src/components/home/HomeShowcaseSliders.tsx`, `src/components/shared/SchoolVisualizations.tsx`:
  - সবুজ হেক্স (`#1F7A4D`, `#165B39`, `#25905B` ইত্যাদি) সরিয়ে BUTPHS Navy/Cerulean/Gold/Crimson থিম ও স্বতন্ত্র ভিজ্যুয়ালাইজেশন প্রয়োগ।
  - মিশ্র ইংরেজি টেক্সট (`Why Study Here`, `Smart Classrooms`, `Science & ICT Lab`, `ফল দেখুন · Results` ইত্যাদি) সম্পূর্ণ বাংলায় রূপান্তর ও ডার্ক মোড সাপোর্ট যোগ।
  - লাইভ নোটিশ (ক্যাটাগরি ট্যাব, সার্চ, `NoticeDocumentViewer` মোডাল ও PDF ডাউনলোড/প্রিন্ট), লাইভ স্টাফ ও ক্যালেন্ডার ইভেন্টস, এবং অ্যাডমিশন/রেজাল্ট লিংক প্যারিটি নিশ্চিত করা।
- [x] `src/views/public/ButphsShowcasePages.tsx` ও সকল পাবলিক সাব-পেজ (`/about/*`, `/academics/*`, `/activities/[slug]`, `/clubs/[slug]`, `/publications/[slug]`, `/others/*`, `/admission/*`, `/results`, `/notices`, `/news`, `/events`, `/gallery`, `/contact`, `/faq`, `/privacy-policy`): ফাংশনাল প্যারিটি, বাংলা টেক্সট, ডার্ক মোড এবং রেসপন্সিভ চেক।
- [x] **Verification Gate:** `tsc --noEmit` + ব্রাউজারে প্রতিটি পাবলিক রাউট ও ইন্টারঅ্যাকটিভ চার্ট/মোডাল টেস্ট।

### Phase 4: অথেনটিকেশন, গেটওয়ে ও রোল-ভিত্তিক সেশন ফ্লো
- [x] `src/features/auth/components/AuthPages.tsx`, `DemoLoginCards.tsx`, এবং `app/(auth)/*`:
  - BHS-এর সাথে ১০০% ফাংশনাল প্যারিটি (`portalInitiate`, `portalSetupPassword`, `login`, `adminLogin`, `forgotPassword`, `resetPassword`, `verifyAccount`, `DemoLoginCards`)।
  - Left Brand Panel ও ফর্ম কার্ডগুলোকে Royal Navy + Cerulean + Gold থিমে স্বতন্ত্র ডিজাইন দেওয়া এবং সবুজ হেক্স রিমুভ করা।
- [x] **Verification Gate:** `tsc --noEmit` + ব্রাউজারে `ADMIN` (`/sys-gate-113585`), `TEACHER`, `PARENT`, `ACCOUNTANT` — প্রতিটি পোর্টালে সফল লগইন ও রিডাইরেক্ট ভেরিফাই।

### Phase 5: পোর্টাল শেল, অ্যাডমিন ড্যাশবোর্ড, ইনস্টিটিউশন ও ওয়েবসাইট CMS
- [x] `PortalSidebar.tsx`, `PortalMobileDrawer.tsx`, `PortalHeader.tsx`: Royal Crest Navy + Laurel Cerulean + Heritage Gold স্বতন্ত্র সাইডবার ও টপবার ডিজাইন (সবুজ হেক্স সম্পূর্ণ অপসারণ)।
- [x] `AdminDashboardPage.tsx` ও `AdminDashboard{Hero,KpiCards,AcademicCharts,AttendanceGenderCharts,AttendanceInsights,StudentTable,Widgets}.tsx`:
  - KPI কার্ড, Recharts চার্ট ও ইনসাইট কার্ডগুলোকে BUTPHS-এর স্বতন্ত্র ভিজ্যুয়াল স্টাইল ও Navy/Cerulean/Gold/Crimson কালার প্যালেটে রিডিজাইন।
- [x] অ্যাডমিন কোর ও অ্যাক্সেস কন্ট্রোল: `/admin/institution/*`, `/admin/website/*`, `/admin/users`, `/admin/roles`, `/admin/permissions`, `/admin/audit-logs`, `/admin/settings/*`, `/admin/profile` — BHS-এর সব ফাংশনাল ফিচার ব্রাউজারে ভেরিফাই।
- [x] **Verification Gate:** `tsc --noEmit` + ব্রাউজারে অ্যাডমিন হিসেবে লগইন করে ড্যাশবোর্ড চার্ট, রেসপন্সিভনেস, ডার্ক মোড ও CMS/সেটিংস পেজ টেস্ট।

### Phase 6: অ্যাডমিন একাডেমিক, শিক্ষার্থী, অভিভাবক, শিক্ষক/স্টাফ, হাজিরা ও নোটিশ-ইভেন্ট
- [x] `src/features/academic/*`, `src/features/students/*`, `src/features/staff/*`, `src/features/attendance/*`, `src/features/admin-content/*`, `src/views/admin/*`:
  - BHS-এর সাথে ১০০% ফাংশনাল প্যারিটি যাচাই (ভর্তি আবেদন অনুমোদন, CSV আমদানি, প্রমোশন, ট্রান্সফার, টেস্টিমোনিয়াল, RFID কার্ড, দৈনিক হাজিরা, SMS লগ, ক্লাস রুটিন, সিলেবাস ও ক্যালেন্ডার)।
  - অবশিষ্ট সবুজ হেক্স (`StudentDirectory.tsx`, `AdminNoticesAndEventsPage.tsx` ইত্যাদি) অপসারণ ও BUTPHS থিম প্রয়োগ।
- [x] **Verification Gate:** `tsc --noEmit` + ব্রাউজারে প্রতিটি মডিউলের তালিকা, সার্চ, ফিল্টার, মডাল ও অ্যাকশন টেস্ট।

### Phase 7: পরীক্ষা, ফলাফল প্রক্রিয়াকরণ ও অফিশিয়াল A4 প্রিন্ট স্যুট
- [x] `src/features/examinations/*`, `src/components/print/{PrintDocuments,ExamPrintDocuments}.tsx`, `src/components/shared/{NoticeDocumentViewer,ChromePdfViewer}.tsx`, `app/print-certificate/page.tsx`, `app/print-document/page.tsx`:
  - সবুজ প্রিন্ট বর্ডার/ব্যাজ/ID কার্ড হেডার (`#1F7A4D`, `#EBF4EE`) পরিবর্তন করে অফিশিয়াল BUTPHS Royal Navy (`#102A78`) + Heritage Gold (`#C4A449`) A4 প্রিন্ট লেআউট প্রয়োগ।
  - পরীক্ষা, গ্রেডিং স্কেল, সিট প্ল্যান, অ্যাডমিট কার্ড, মার্কস এন্ট্রি, কনসলিডেটেড রেজাল্ট, মেরিট লিস্ট, মার্কশিট, TC ও প্রত্যয়নপত্র BHS-এর সাথে ফাংশনালি যাচাই।
- [x] **Verification Gate:** `tsc --noEmit` + ব্রাউজারে অ্যাডমিট কার্ড, মার্কশিট, প্রিন্ট প্রিভিউ ও নোটিশ PDF ভিউয়ার ভেরিফাই।

### Phase 8: অ্যাকাউন্ট্যান্ট, টিচার, প্যারেন্ট ও স্টুডেন্ট পোর্টাল সম্পূর্ণ প্যারিটি
- [x] **Accountant Portal (`/accountant/*`):** `finance-ui.tsx`, `DuesPage.tsx`, `CashbookReportsPage.tsx` সহ ফি সেটআপ, ফি কালেকশন, বকেয়া ও SMS তাগাদা, মওকুফ, ব্যয়, অন্যান্য আয়, পেরোল, ক্যাশবুক ও আর্থিক রিপোর্ট — BUTPHS থিম ও ভিজ্যুয়ালাইজেশন সহ পূর্ণ যাচাই।
- [x] **Teacher Portal (`/teacher/*`):** `TeacherDashboardPage.tsx`, ক্লাস, শিক্ষার্থী, দৈনিক হাজিরা, মার্কস এন্ট্রি, ফলাফল, রুটিন, একাডেমিক রিসোর্স, নোটিশ ও প্রোফাইল।
- [x] **Parent Portal (`/parent/*`):** `ParentPages.tsx`, সন্তান পরিচিতি, উপস্থিতি ও RFID, ফলাফল ও মার্কশিট, রুটিন, পরীক্ষা, নোটিশ, SMS ইতিহাস ও প্রোফাইল।
- [x] **Student Portal (`/student/*`):** `StudentPages.tsx` (ফিচার ফ্ল্যাগ এবং BHS-এর ফাংশনাল প্যারিটি অনুযায়ী থিম ও কম্পোনেন্ট চেক)।
- [x] **Verification Gate:** `tsc --noEmit` + ব্রাউজারে Accountant, Teacher ও Parent অ্যাকাউন্টে লগইন করে প্রতিটি সাব-পেজ ম্যানুয়ালি টেস্ট।

### Phase 9: চূড়ান্ত কোড অডিট, বিল্ড চেক ও সাইড-বাই-সাইড ব্রাউজার ভেরিফিকেশন
- [x] নন-মক কোডবেসে (`app/`, `src/`) অবশিষ্ট BHS টেক্সট/রং (`ভোজেশ্বর`, `113587`, `bhs@`, `#1F7A4D`, `#1C6440`, `#093B1F`, `#DCF2E6`, `#DCEFE0`) ০-তে নামিয়ে আনা (`rg` অডিট)।
- [x] স্ট্যাটিক ও বিল্ড গেট: `npm run lint` (`tsc --noEmit`), `npm run test`, `npm run build` (`next build --webpack`), এবং `npm run check-budget` পাস।
- [x] লাইভ ব্রাউজার ভেরিফিকেশন (`http://localhost:3000` BHS বনাম `http://localhost:3001` BUTPHS): ফাংশনাল সমতা, লোগো-ভিত্তিক স্বতন্ত্র থিম, লাইট/ডার্ক মোড এবং মোবাইল-ডেস্কটপ রেসপন্সিভনেস ১০০% কনফার্ম।
