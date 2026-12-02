# BUTPHS Public Homepage Fixing Requirements

সিদ্ধান্ত নথিভুক্তির তারিখ: ২ ডিসেম্বর ২০২৬  
অ্যাপ্লিকেশন: `butphs-edu-frontend`  
Shared backend: `edu-backend`

## ১. এই document-এর উদ্দেশ্য

এই document হলো BUTPHS public homepage-এর পরবর্তী implementation-এর authoritative requirement specification। অন্য কোনো AI-কে কাজটি দিলে তাকে প্রথমে এই document এবং তারপর বর্তমান data-source audit পড়তে হবে:

- `docs/homepage-fixing-requirements.md` — কী পরিবর্তন করতে হবে এবং কী করা যাবে না
- `docs/homepage-dynamic-static-audit.md` — বর্তমান implementation কোথা থেকে data নেয়

এই document feature implementation নয়; এটি approved scope ও pending decision-এর লিখিত reference। এখানে `Pending` হিসেবে চিহ্নিত section ব্যবহারকারীর সঙ্গে পরবর্তী আলোচনা ছাড়া পরিবর্তন করা যাবে না।

## ২. মূল ফাইল ও data source

বর্তমান homepage-এর প্রধান implementation:

- `src/views/public/HomePage.tsx`
- `src/components/home/HomeShowcaseSliders.tsx`
- `src/components/shared/SchoolVisualizations.tsx`
- `src/components/layout/public/PublicHeader.tsx`
- `src/components/layout/public/PublicFooter.tsx`
- `src/data/institutionStars.ts`
- `src/features/content/api/content.api.ts`
- Shared backend-এর public website/CMS modules

## ৩. Scope status-এর অর্থ

- **Implement now:** এই requirement অনুযায়ী frontend, admin এবং backend কাজ করা অনুমোদিত।
- **Keep unchanged:** বর্তমান আচরণ ইচ্ছাকৃতভাবে অপরিবর্তিত থাকবে।
- **Pending discussion:** এখন কোনো refactor, API migration বা content redesign করা যাবে না। শুধু গবেষণা/প্রস্তাব প্রস্তুত করা যাবে; code change-এর আগে ব্যবহারকারীর সিদ্ধান্ত প্রয়োজন।

## ৪. Section-by-section approved requirements

| মূল অডিট নং | Homepage section | সিদ্ধান্ত |
|---|---|---|
| ১ | Navbar (Header) ও Footer | **Implement now — সম্পূর্ণ static** |
| ২ | শীর্ষ চলমান Notice Marquee | **Implement now — ১০০% dynamic, no fallback** |
| ৩ | Hero Banner Slider | **Implement now — admin-managed, ১০০% dynamic, no fallback** |
| ৪ | Hero Quick Links | **Implement now — admin-managed, ১০০% dynamic, no fallback** |
| ৫ | Digital Notice Board | **Keep unchanged** |
| ৬ | সভাপতি ও প্রধান শিক্ষকের বাণী | **Implement now — ১০০% dynamic, no fallback** |
| ৭ | Why Study showcase | **Pending discussion** |
| ৮ | Structural overview | **Pending discussion** |
| ৯ | Charts/visualizations | **Pending discussion** |
| ১০ | শিক্ষক ও কর্মচারী slider | **Keep unchanged** |
| ১১ | Institutional achievements | **Pending discussion** |
| ১২ | Recent events cards | **Pending discussion** |
| ১৩ | Academic Calendar | **Pending discussion** |
| ১৪ | Our Stars / alumni | **Implement now — admin-managed, ১০০% dynamic, no fallback** |
| ১৫ | Admission banner | **Pending discussion** |
| ১৬ | Contact ও map section | **Pending discussion** |

## ৫. Implement-now requirements

### ৫.১ Header ও Footer — সম্পূর্ণ static

Header এবং Footer কোনো public layout API data-এর ওপর নির্ভর করবে না। এগুলোর visible institutional content frontend-এর approved static configuration থেকে আসবে।

প্রয়োজনীয় আচরণ:

- School name, English name, logo, EIIN, school code, establishment year এবং প্রয়োজনীয় header/footer identity static থাকবে।
- Footer-এর address, phone, email, official links এবং অন্যান্য displayed content static হলেও অবশ্যই বাস্তব, যাচাইকৃত ও ব্যবহারকারী-অনুমোদিত হতে হবে।
- Placeholder, উদাহরণ, `#official-*`, বানানো phone/email অথবা অসম্পূর্ণ text রাখা যাবে না।
- Navigation menu static থাকবে।
- Header/Footer rendering-এর জন্য `GET /public/website/layout` failure-এর অপেক্ষা বা fallback logic থাকবে না।
- অন্য public page যদি layout API ব্যবহার করে, শুধু Header/Footer static করার নামে সেই page-এর প্রয়োজনীয় query ভাঙা যাবে না।

Acceptance criteria:

- Backend বন্ধ থাকলেও Header ও Footer একই approved contentসহ render হবে।
- Header/Footer-এ loading, API error বা backend-derived identity পরিবর্তন থাকবে না।
- Static content একটি স্পষ্ট typed configuration/source থেকে আসবে; component-এর বিভিন্ন স্থানে duplicate literal ছড়িয়ে রাখা যাবে না।

### ৫.২ Notice Marquee — ১০০% dynamic, no fallback

Marquee কেবল backend-এর published notice data দেখাবে।

প্রয়োজনীয় আচরণ:

- Public notices API থেকে notice আনতে হবে।
- Notice list-এর length এক বা তার বেশি হলে marquee render হবে।
- Notice list empty হলে পুরো marquee section render হবে না; empty banner বা placeholder দেখানো যাবে না।
- API loading অবস্থায় fabricated/static notice দেখানো যাবে না। প্রয়োজন হলে section temporarily render না করাই গ্রহণযোগ্য।
- API error হলে static school name/motto বা অন্য fallback text দেখানো যাবে না; marquee hide থাকবে।
- বর্তমান `SCHOOL_INFO.nameBn — SCHOOL_INFO.mottoBn` fallback সম্পূর্ণ সরাতে হবে।
- শুধু published/publicly visible notice দেখাতে হবে এবং backend ordering অনুযায়ী latest notice ব্যবহার করতে হবে।

Acceptance criteria:

- Notice আছে → marquee-তে backend notice দেখা যায়।
- Notice নেই → marquee DOM/section নেই।
- API fail → marquee নেই, static fallback নেই।

### ৫.৩ Hero Banner Slider — admin-managed, ১০০% dynamic

বর্তমান hardcoded `HERO_SLIDES` homepage data source হিসেবে ব্যবহার করা যাবে না। Slider backend/CMS-এর published banner data থেকে আসবে এবং admin side থেকে manage করা যাবে।

প্রয়োজনীয় আচরণ:

- Admin banner CRUD/publish/order capability যাচাই করে প্রয়োজনীয় endpoint ও UI সম্পন্ন করতে হবে।
- Public homepage `homeData.banners` অথবা উপযুক্ত live public endpoint ব্যবহার করবে।
- Banner title, subtitle, image, CTA label, CTA URL, display order ও publish status backend-controlled হবে।
- শুধু published এবং valid banner render হবে।
- কোনো hardcoded slide, image, headline বা CTA fallback থাকবে না।
- Banner list empty হলে slider section hide করতে হবে অথবা ব্যবহারকারী অনুমোদিত neutral Empty State দেখাতে হবে; static marketing slide দেখানো যাবে না। Default সিদ্ধান্ত: section hide।
- Slider autoplay, pause, navigation dot ও accessibility behavior বর্তমান মান বজায় রাখবে।

Acceptance criteria:

- Admin change publish করার পর frontend code পরিবর্তন ছাড়াই homepage slider update হয়।
- Empty/error অবস্থায় `HERO_SLIDES` বা bundled slide দেখা যায় না।
- Ordering admin-configured display order অনুসরণ করে।

### ৫.৪ Hero Quick Links — admin-managed, ১০০% dynamic

বর্তমান hardcoded `HERO_QUICK_LINKS` data source হিসেবে ব্যবহার করা যাবে না।

প্রয়োজনীয় আচরণ:

- Admin side থেকে quick link create, edit, delete, enable/disable ও reorder করা যাবে।
- Public homepage live `quickLinks` data ব্যবহার করবে।
- Label, URL, icon identifier, display order এবং active/published state backend-controlled হবে।
- Homepage design সর্বোচ্চ চারটি card দেখালে কোন চারটি দেখাবে তা backend order/visibility দ্বারা নির্ধারিত হবে।
- কোনো hardcoded link fallback থাকবে না।
- Active quick link না থাকলে পুরো quick-link card area hide থাকবে।
- Unsafe/invalid external URL এবং unsupported icon value validate করতে হবে।

Acceptance criteria:

- Admin থেকে পরিবর্তন করলে deploy ছাড়াই homepage quick links update হয়।
- Empty/error অবস্থায় পুরোনো চারটি hardcoded card দেখা যায় না।

### ৫.৫ সভাপতি ও প্রধান শিক্ষকের বাণী — ১০০% dynamic, no fallback

দুইটি card-এর নাম, পদবি, বাণী ও portrait backend data থেকে আসবে।

প্রয়োজনীয় আচরণ:

- `CHAIRMAN` ও `PRINCIPAL` leadership message type ব্যবহার করতে হবে।
- Admin side থেকে person name, designation, message, photo, publish state ও ordering/active record manage করা যাবে।
- Principal-এর জন্য staff profile থেকে hardcoded/default replacement করা যাবে না, যদি approved leadership message অনুপস্থিত থাকে।
- `'মোঃ সাইফুল ইসলাম'`, default designation, bundled default message ও default portrait fallback সরাতে হবে।
- নির্দিষ্ট type-এর published message না থাকলে সেই card render হবে না।
- API error হলে static card দেখানো যাবে না।
- একটি type থাকলে শুধু সেই একটি card responsiveভাবে render হবে; দুইটি না থাকলে সম্পূর্ণ section hide থাকবে।

Acceptance criteria:

- Visible text/photo-এর প্রতিটি content field backend record দ্বারা প্রমাণযোগ্য।
- Missing/error অবস্থায় কোনো invented person/message/photo দেখা যায় না।

### ৫.৬ Our Stars / কৃতি শিক্ষার্থী ও alumni — admin-managed, ১০০% dynamic

বর্তমান `INSTITUTION_STARS` static dataset public data source হিসেবে ব্যবহার করা যাবে না। এটি `homeData.achievements` দিয়ে ভুলভাবে প্রতিস্থাপনও করা যাবে না; dedicated data model/API প্রয়োজন।

প্রস্তাবিত minimum data contract:

- `id`
- `nameBn`, optional `nameEn`
- `title`/`profession`
- `achievement` বা short biography
- optional batch/passing year
- photo/media URL
- optional destination/profile URL
- display order
- published/active status
- created/updated timestamps

প্রয়োজনীয় আচরণ:

- Shared backend-এ dedicated alumni/star persistence ও public read endpoint থাকতে হবে।
- Admin side-এ create, edit, delete, publish/unpublish, photo upload এবং reorder capability থাকতে হবে।
- Homepage শুধু published records backend order অনুযায়ী দেখাবে।
- `src/data/institutionStars.ts` fallback হিসেবে ব্যবহার করা যাবে না।
- Record empty হলে section hide থাকবে; static/demo person দেখানো যাবে না।
- API failure হলেও static fallback দেখানো যাবে না।

Acceptance criteria:

- Admin panel থেকে record publish/unpublish/reorder করলে homepage deploy ছাড়াই update হয়।
- Empty/error অবস্থায় কোনো bundled alumni card দেখা যায় না।

## ৬. Keep-unchanged sections

### Section ৫ — Digital Notice Board

বর্তমান backend filtering, search, urgent tab, loading, Error + Retry এবং Empty State behavior অপরিবর্তিত থাকবে। অন্য section refactor করার সময় এটি regress করা যাবে না।

### Section ১০ — শিক্ষক ও কর্মচারী slider

বর্তমান `homeData.staff`-ভিত্তিক teacher/staff filtering ও presentation আপাতত অপরিবর্তিত থাকবে। এই task-এর scope-এ এর fallback portrait, empty-state বা design refactor করা যাবে না।

## ৭. Pending discussion — এখন implementation নিষিদ্ধ

নিচের আটটি section বর্তমান অবস্থায় থাকবে:

1. Section ৭ — Why Study showcase
2. Section ৮ — Structural overview
3. Section ৯ — Charts/visualizations
4. Section ১১ — Institutional achievements
5. Section ১২ — Recent events cards
6. Section ১৩ — Academic Calendar
7. Section ১৫ — Admission banner
8. Section ১৬ — Contact ও map

এই sectionগুলো নিয়ে পরবর্তী আলোচনার আগে AI যা করতে পারবে:

- বর্তমান frontend data ও presentation document করা;
- সম্ভাব্য backend model/API option এবং trade-off প্রস্তাব করা;
- missing/available backend field-এর তালিকা করা;

যা করতে পারবে না:

- static content সরানো;
- নতুন API/model/migration তৈরি করা;
- existing section dynamic করা;
- design, text, error state বা behavior পরিবর্তন করা;
- pending section-কে অন্য section-এর refactor-এর অংশ হিসেবে গোপনে modify করা।

## ৮. Implementation guardrails

- `butphs-edu-frontend` এবং `edu-backend` actual source আগে পরীক্ষা করতে হবে; endpoint বা admin feature অনুমান করা যাবে না।
- Existing user changes overwrite/revert করা যাবে না।
- “No fallback” মানে API error বা empty result-এর পরে bundled/static demo content দেখানো সম্পূর্ণ নিষিদ্ধ।
- Dynamic section-এর loading, error এবং empty behavior fabricated data ছাড়া নির্ধারণ করতে হবে। এই document যেখানে hide করার সিদ্ধান্ত দিয়েছে সেখানে section hide হবে।
- Public data শুধু published/active record expose করবে। Admin draft public endpoint-এ আসবে না।
- Upload/media URL existing storage abstraction অনুসরণ করবে।
- Backend schema change হলে migration, DTO validation, service/controller, admin API, public API এবং frontend type একই সঙ্গে update করতে হবে।
- Security/authorization: write operation admin-protected হবে; public endpoint read-only হবে।
- Shared components পরিবর্তনের আগে অন্য frontend/route consumer-এর regression risk পরীক্ষা করতে হবে।

## ৯. Required verification

Implementation শেষে অন্তত নিচের behavior verify করতে হবে:

- Notice present/empty/error—তিন অবস্থায় marquee behavior।
- Banner present/empty/error এবং admin order/publish behavior।
- Quick link present/empty/error, maximum visible cards এবং ordering।
- Chairman/principal দুইটি, একটি এবং কোনো record না থাকা অবস্থার rendering।
- Our Stars present/empty/error, publish/unpublish এবং reorder behavior।
- Header/Footer backend unavailable থাকলেও approved static content দেখায়।
- Digital Notice Board ও Teacher/Staff slider regress করেনি।
- Pending আটটি section-এর source diff নেই অথবা unavoidable formatting-only change স্পষ্টভাবে ব্যাখ্যা করা হয়েছে।

Validation commands:

```text
butphs-edu-frontend:
- npm run lint
- npm test
- npm run build

edu-backend:
- npm exec nest -- build
- npm test -- --runInBand
```

## ১০. Completion report format

কাজ শেষে AI-কে দিতে হবে:

1. Implemented section-by-section summary
2. Backend model/API/admin changes
3. Removed static constants/fallback-এর তালিকা
4. Empty/error behavior-এর তালিকা
5. Tests/build result
6. Pending আটটি section অপরিবর্তিত থাকার confirmation
7. কোনো অসম্পূর্ণতা থাকলে exact file path ও কারণ

প্রমাণ ছাড়া “সব complete” বলা যাবে না।
