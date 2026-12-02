# BUTPHS Frontend হোম পেজ: Dynamic বনাম Static সম্পূর্ণ অডিট রিপোর্ট

অডিট তারিখ: ২ ডিসেম্বর ২০২৬  
অ্যাপ্লিকেশন: `butphs-edu-frontend`  
মূল ফাইলসমূহ:
- `src/views/public/HomePage.tsx`
- `src/components/home/HomeShowcaseSliders.tsx`
- `src/components/shared/SchoolVisualizations.tsx`
- `src/components/layout/public/PublicHeader.tsx`
- `src/components/layout/public/PublicFooter.tsx`
- `src/data/institutionStars.ts`

---

## ১. একনজরে সারসংক্ষেপ

হোম পেজের প্রতিটি সেকশন একরকম নয়—কিছু অংশ **১০০% Dynamic** (সরাসরি ব্যাকএন্ড API থেকে আসে), কিছু অংশ **Hybrid** (ব্যাকএন্ড থেকে আসে, তবে ডেটা না থাকলে স্ট্যাটিক ফলব্যাক দেখায়), এবং বেশ কিছু শোকেস/চার্ট/ব্যানার অংশ এখনো **১০০% Static** (ফ্রন্টএন্ডে হার্ডকোডেড)।

---

## ২. সেকশন-ভিত্তিক বিস্তারিত অডিট

| ক্রম | সেকশন / অংশ | বর্তমান অবস্থা | ডেটার উৎস ও বিস্তারিত | ফাইল রেফারেন্স |
|---|---|---|---|---|
| **১** | **নেভবার (Header) ও ফুটার (Footer)** | **Dynamic** (লোগো ছাড়া) | `GET /public/website/layout` (`schoolProfile`, `contactInfo`) থেকে নাম, EIIN, স্কুল কোড, স্থাপিত সাল, ঠিকানা, ফোন ও ইমেইল আসে। `layoutError` হলে যাচাইবিহীন EIIN/যোগাযোগ দেখায় না। লোগো (`IMMUTABLE_BRANDING.assets.logo`) ও নেভ মেনু স্ট্যাটিক। | `PublicHeader.tsx`, `PublicFooter.tsx` |
| **২** | **শীর্ষ চলমান নোটিশ টিকার (Marquee)** | **Hybrid** (Dynamic + Fallback) | `GET /notices?limit=6` থেকে সর্বশেষ ৬টি প্রকাশিত নোটিশ আসে। নোটিশ না থাকলে স্ট্যাটিক টেক্সট (`SCHOOL_INFO.nameBn — SCHOOL_INFO.mottoBn`) দেখায়। | `HomePage.tsx` |
| **৩** | **হিরো ব্যানার স্লাইডার (৪টি স্লাইড)** | **Static (100%)** | `HERO_SLIDES` অ্যারেতে শিরোনাম, সাবটাইটেল, ছবি, CTA বাটন ও লিংক সম্পূর্ণ হার্ডকোডেড। ব্যাকএন্ডের `homeData.banners` এখানে ব্যবহৃত হয়নি। | `HomePage.tsx` |
| **৪** | **হিরো কুইক লিংক (৪টি কার্ড)** | **Static (100%)** | `HERO_QUICK_LINKS` অ্যারে হার্ডকোডেড (`/others/online-admission`, `/academics/results`, `/academics/class-routine`, `/academics/syllabus`)। | `HomePage.tsx` |
| **৫** | **ডিজিটাল নোটিশ বোর্ড** | **Dynamic (100%)** | `GET /notices?limit=5&urgent=...&search=...` থেকে সরাসরি ব্যাকএন্ড ফিল্টারিং ও সার্চসহ সর্বশেষ ৫টি নোটিশ আসে। কোনো হার্ডকোডেড ফলব্যাক নেই; Loading, Error+Retry ও Empty স্টেট আছে। | `HomePage.tsx` |
| **৬** | **সভাপতি ও প্রধান শিক্ষকের বাণী (২টি কার্ড)** | **Hybrid** (Dynamic + Static Fallback) | `homeData.leadershipMessages` (`GET /public/website/home`) এবং প্রধান শিক্ষকের তথ্য `homeData.staff` থেকে নেয়। তবে ডাটাবেজে বাণী না থাকলে হার্ডকোডেড নাম (`'মোঃ সাইফুল ইসলাম'`), পদবি, বাণী ও ডিফল্ট ছবি দেখায়। | `HomePage.tsx` |
| **৭** | **কেন পড়বে শোকেস (`Why Study`)** | **Static (100%)** | `WHY_STUDY_FEATURES` অ্যারের ৪টি কার্ড (`১৮৯৮`, `২৪+ জন`, `ল্যাব ও স্মার্ট`, `স্মার্ট নিরাপত্তা`) সম্পূর্ণ হার্ডকোডেড। | `HomeShowcaseSliders.tsx` |
| **৮** | **ভবন, জমি, ল্যাব ও গ্রন্থাগার তথ্য (`#structural-info`)** | **Static (100%)** | `STRUCTURAL_OVERVIEW` অ্যারের ৬টি সংখ্যা (`৪টি পাকা ভবন`, `৩.৮৫ একর`, `১৮টি শ্রেণিকক্ষ`, `৪টি ল্যাব`, `৬টি মাল্টিমিডিয়া কক্ষ`, `৩,৫০০+ বই`) সম্পূর্ণ হার্ডকোডেড। ব্যাকএন্ড `stats`/`facilities` ব্যবহৃত হয়নি। | `HomePage.tsx` |
| **৯** | **শ্রেণি, শিক্ষার্থী ও বোর্ড ফলাফল চার্ট** | **Static / Demo (100%)** | `SSC_TREND_DEMO` (২০২১–২০২৫), `STREAM_DISTRIBUTION_DEMO` ও `CLASS_ATTENDANCE_DEMO` — সবই হার্ডকোডেড ডেমো ডেটা, ব্যাকএন্ড থেকে আসে না। | `SchoolVisualizations.tsx` |
| **১০** | **শিক্ষকমণ্ডলী ও কর্মচারী স্লাইডার** | **Dynamic (100%)** | `homeData.staff` (`GET /public/website/home`) থেকে `teachers` ও `staff` ফিল্টার করে দেখায়। স্টাফ না থাকলে Empty State দেখায় (শুধু ছবি না থাকলে ডিফল্ট পোর্ট্রেট ব্যবহার হয়)। | `HomeShowcaseSliders.tsx` |
| **১১** | **প্রাতিষ্ঠানিক অর্জন (৩টি কার্ড)** | **Static (100%)** | `INSTITUTIONAL_ACHIEVEMENTS` অ্যারে হার্ডকোডেড (`এসএসসি ২০২৫`, `জেলা পর্যায় ২০২৫`, `ক্রীড়া ও স্কাউট`)। `homeData.achievements` ব্যবহৃত হয়নি। | `HomePage.tsx` |
| **১২** | **সাম্প্রতিক অনুষ্ঠান (২টি কার্ড)** | **Static (100%)** | `বার্ষিক ক্রীড়া প্রতিযোগিতা` এবং `বিতর্ক, বিজ্ঞান মেলা ও সাংস্কৃতিক উৎসব` কার্ড দুটি হার্ডকোডেড। `homeData.events` ব্যবহৃত হয়নি। | `HomePage.tsx` |
| **১৩** | **আসন্ন একাডেমিক সূচি (`Academic Calendar`)** | **Dynamic (100%)** | `GET /academic/events/public` (`useGetPublicAcademicEventsQuery`) থেকে প্রথম ৪টি ইভেন্ট দেখায়। | `HomePage.tsx` |
| **১৪** | **কৃতি শিক্ষার্থী ও অ্যালামনাই (`Our Stars`)** | **Static (100%)** | `INSTITUTION_STARS` (`src/data/institutionStars.ts`) থেকে হার্ডকোডেড ডেটা দেখায়। `homeData.achievements` ব্যবহৃত হয়নি। | `HomeShowcaseSliders.tsx`, `institutionStars.ts` |
| **১৫** | **ভর্তি আবেদন ব্যানার (বাম কার্ড)** | **Static (100%)** | শিরোনাম, বিবরণ ও বাটন লিংক হার্ডকোডেড। `homeData.admissionContent` ব্যবহৃত হয়নি। | `HomePage.tsx` |
| **১৬** | **যোগাযোগ ও ম্যাপ কার্ড (`#contact-location`)** | **Dynamic (100%)** | `homeData.contactInfo` ও `homeData.schoolProfile` থেকে ঠিকানা, ফোন, ইমেইল ও গুগল ম্যাপ লিংক আসে। `homeError` হলে এরর বার্তা দেখায়; কোনো হার্ডকোডেড ফোন/ইমেইল/ম্যাপ ফলব্যাক নেই। | `HomePage.tsx` |

---

## ৩. উল্লেখযোগ্য পর্যবেক্ষণ (যা ডায়নামিক করা বাকি)

আপনি যদি হোম পেজকে **১০০% ব্যাকএন্ড-চালিত** করতে চান, তবে নিচের **স্ট্যাটিক অংশগুলো** ব্যাকএন্ডের সাথে যুক্ত করতে হবে (ব্যাকএন্ডের `GET /public/website/home` এন্ডপয়েন্টে এগুলোর বেশিরভাগের ডেটা ইতিমধ্যেই রয়েছে):

1. **হিরো ব্যানার স্লাইডার:** `HERO_SLIDES` বাদ দিয়ে `homeData.banners` ব্যবহার করা।
2. **বাণী কার্ড (সভাপতি ও প্রধান শিক্ষক):** ব্যাকএন্ডে বাণী না থাকলে হার্ডকোডেড `'মোঃ সাইফুল ইসলাম'` ও ডিফল্ট বাণী না দেখিয়ে খালি/উপযুক্ত স্টেট দেখানো।
3. **অর্জন, কৃতি শিক্ষার্থী ও অনুষ্ঠান:** `INSTITUTIONAL_ACHIEVEMENTS`, `INSTITUTION_STARS` ও ২টি স্ট্যাটিক অনুষ্ঠান কার্ডের বদলে `homeData.achievements` এবং `homeData.events` ব্যবহার করা।
4. **ভর্তি ব্যানার ও পরিসংখ্যান:** `homeData.admissionContent` এবং `homeData.stats` (শিক্ষার্থী/শিক্ষক/শ্রেণি সংখ্যা) ব্যবহার করা; আর `SchoolVisualizations.tsx`-এর ডেমো চার্টগুলোকে লাইভ API-তে নেওয়া অথবা ডেমো হিসেবে আলাদা করা।
