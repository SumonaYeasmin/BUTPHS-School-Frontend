# শিক্ষক পোর্টাল (`/teacher`) — ডাইনামিক ডাটা অডিট, ফিক্স ও ম্যানুয়াল টেস্ট গাইড

**অডিটের তারিখ:** ৮ ডিসেম্বর ২০২৬ · **ফিক্স আপডেট:** ৮ ডিসেম্বর ২০২৬
**পরিধি:** `/teacher` এর ১৩টি পেজ, এগুলোর শেয়ার্ড কম্পোনেন্ট, ব্যবহৃত ব্যাকএন্ড এন্ডপয়েন্ট, এবং যে অ্যাডমিন পেজ থেকে এই ডাটা আসে।

> ⚠️ পুরোনো ফাইল [teacher-audit-report.md](teacher-audit-report.md) **পুরোনো ও ভুল**। এই রিপোর্টটিকেই সঠিক ধরুন।

> 🛠️ **ডিপ্লয়ের আগে অবশ্যই:** নতুন ডাটাবেস মাইগ্রেশন আছে — `backend/prisma/migrations/20261208120000_school_schedule_settings`। ব্যাকএন্ডে `npx prisma migrate deploy` তারপর `npx prisma generate` চালিয়ে সার্ভার রিস্টার্ট করুন। মাইগ্রেশন ছাড়া ব্যাকএন্ড চালু হলে `school_profiles` টেবিলের নতুন কলাম না পেয়ে এরর দেবে।

---

## ১. এক নজরে ফলাফল

| প্রশ্ন | উত্তর |
| :--- | :--- |
| কোনো পেজ কি মক/ডেমো ডাটায় চলে? | **না।** `.env` ও `.env.production` দুটিতেই `NEXT_PUBLIC_USE_MOCK_API=false`। সব ১৩টি পেজ লাইভ ব্যাকএন্ড থেকে ডাটা নেয়। |
| মূল ডাটা কি ডাইনামিক? | **হ্যাঁ।** শ্রেণি, শাখা, বিষয়, শিক্ষার্থী, হাজিরা, রুটিন, পরীক্ষা, নম্বর, ফলাফল, নোটিশ, নোটিফিকেশন, রিসোর্স ও প্রোফাইল সবই API থেকে আসে। |
| আগে যা স্থির ছিল, এখন? | **পিরিয়ড সংখ্যা ও সময়, সাপ্তাহিক ছুটির দিন, টিফিনের অবস্থান ও সময়** এখন নতুন অ্যাডমিন পেজ **`/admin/academic/school-schedule`** থেকে বদলানো যায়। প্রিন্ট ও সাইডবারের স্কুলের নাম/EIIN/লোগো এখন ডাটাবেস থেকে আসে। বিস্তারিত **অংশ ৪**। |
| অডিটে পাওয়া সমস্যা? | মোট ৮টি। **রিসোর্স সংক্রান্ত #১ ও #২ বাদে বাকি ৬টি ফিক্স করা হয়েছে।** রিসোর্স আপনার নির্দেশমতো এখনো ছোঁয়া হয়নি। বিস্তারিত **অংশ ৫**। |

---

## ২. অডিট ও ফিক্স কীভাবে করা হয়েছে

1. `app/teacher/**/page.tsx` থেকে প্রতিটি রুট ট্রেস করে প্রতিটি পেজ কম্পোনেন্ট লাইন ধরে পড়া হয়েছে।
2. প্রতিটি API hook-এর URL ব্যাকএন্ড কন্ট্রোলারের সাথে মেলানো হয়েছে (রুট আছে কিনা ও রোল অনুমতি)।
3. শেয়ার্ড কম্পোনেন্ট (প্রিন্ট ডকুমেন্ট, সাইডবার ইত্যাদি) পড়ে হার্ডকোড খোঁজা হয়েছে।
4. ফিক্সের পর যাচাই:
   - ব্যাকএন্ড: `npx tsc --noEmit` পাস, `node --test test/*.unit.test.mjs` → ২২/২২ পাস।
   - ফ্রন্টএন্ড: `npx tsc --noEmit` পাস; নতুন টেস্ট [tests/lib/school-schedule.test.ts](../tests/lib/school-schedule.test.ts) সহ রুটিন টেস্ট পাস।
   - মাইগ্রেশন SQL `prisma migrate diff` দিয়ে স্কিমার সাথে মিলিয়ে দেখা হয়েছে।

**যা করা হয়নি:** অ্যাপ চালিয়ে ব্রাউজারে টেস্ট করা হয়নি, এবং মাইগ্রেশন কোনো ডাটাবেসে চালানো হয়নি। তাই **অংশ ৭**-এর চেকলিস্ট ধরে ম্যানুয়ালি যাচাই করুন। কোনো git commit করা হয়নি।

---

## ৩. পেজভিত্তিক বিস্তারিত

### ৩.১ ড্যাশবোর্ড — `/teacher/dashboard`
**ফাইল:** [TeacherDashboardPage.tsx](../src/features/teacher/components/TeacherDashboardPage.tsx) · **অবস্থা:** ✅ সম্পূর্ণ ডাইনামিক

| অংশ | ডাটার উৎস (API) | অ্যাডমিন কোথা থেকে ম্যানেজ করবে |
| :--- | :--- | :--- |
| "স্বাগতম, [নাম]", পদবি, কর্মচারী আইডি | `/auth/me` (নাম এখন Staff রেকর্ড থেকে, প্রোফাইলের সাথে একই) | `/admin/staff` |
| নির্ধারিত শ্রেণি, শাখা ও বিষয় সংখ্যা | `/academic/teacher-assignments/my-assignments` + `/academic/class-teachers` | `/admin/academic/teacher-assignments`, `/admin/academic/class-teachers` |
| আজকের ক্লাস, সাপ্তাহিক পিরিয়ড | `/class-routines/teacher/:staffId` | `/admin/academic/class-routines` |
| সাপ্তাহিক চার্টের দিনগুলো | `GET /institution/schedule` (কর্মদিবস) | **`/admin/academic/school-schedule`** |
| শ্রেণি শিক্ষক দায়িত্ব + শিক্ষার্থী সংখ্যা | class-teachers + `/academic/students/enrollments` | `/admin/academic/class-teachers`, `/admin/students/enrollments` |
| সাম্প্রতিক নোটিশ | `/notices/portal` | `/admin/notices` |

**🔧 ফিক্স:** চার্টের দিন আর রবি–বৃহস্পতি স্থির নয়, স্কুলের কর্মদিবস থেকে আসে ([:97](../src/features/teacher/components/TeacherDashboardPage.tsx#L97))। কোনো ছুটির দিনে পুরোনো ক্লাস থেকে থাকলে সেই দিনও চার্টে দেখায়, যাতে ডাটা লুকিয়ে না যায়। নাম এখন `staff.name` আগে নেয় ([:226](../src/features/teacher/components/TeacherDashboardPage.tsx#L226))।

### ৩.২ নির্ধারিত শ্রেণি — `/teacher/classes`
**ফাইল:** [TeacherClassesPage.tsx](../src/features/teacher/components/TeacherClassesPage.tsx) · **অবস্থা:** ✅ সম্পূর্ণ ডাইনামিক (পরিবর্তন নেই)

| অংশ | ডাটার উৎস | অ্যাডমিন ম্যানেজ |
| :--- | :--- | :--- |
| ৪টি KPI কার্ড | my-assignments, class-teachers, enrollments | `/admin/academic/teacher-assignments`, `/admin/academic/class-teachers`, `/admin/students/enrollments` |
| শ্রেণি/শাখা কার্ড, বিষয়ের নাম ও কোড | my-assignments + `/academic/classes` | `/admin/academic/classes`, `/admin/academic/subjects`, `/admin/academic/class-subjects` |
| "নম্বর এন্ট্রি সক্রিয়" / "শুধু দেখুন" ব্যাজ | `canEnterMarks` | `/admin/academic/teacher-assignments` |
| "শ্রেণি শিক্ষক" ব্যাজ | class-teachers | `/admin/academic/class-teachers` |

### ৩.৩ শাখার বিস্তারিত — `/teacher/classes/[id]`
**ফাইল:** [TeacherClassDetailPage.tsx](../src/features/teacher/components/TeacherClassDetailPage.tsx) · **অবস্থা:** ✅ সম্পূর্ণ ডাইনামিক

| অংশ | ডাটার উৎস | অ্যাডমিন ম্যানেজ |
| :--- | :--- | :--- |
| শ্রেণি ও শাখার নাম | `/academic/sections/:id`, `/academic/classes` | `/admin/academic/classes`, `/admin/academic/sections` |
| রোল, শিক্ষার্থীর নাম, আইডি, অভিভাবক ও ফোন | enrollments (এখন ব্যাকএন্ডে শিক্ষকের নিজের শাখায় সীমিত) | `/admin/students`, `/admin/students/enrollments`, `/admin/parents` |
| সর্বশেষ জিপিএ ও মেধা স্থান | সর্বশেষ প্রকাশিত পরীক্ষার tabulation sheet | `/admin/results/publication` |

### ৩.৪ শিক্ষার্থী তালিকা — `/teacher/students`
**ফাইল:** [TeacherStudentsPage.tsx](../src/features/teacher/components/TeacherStudentsPage.tsx) · **অবস্থা:** ✅ সম্পূর্ণ ডাইনামিক

| অংশ | ডাটার উৎস | অ্যাডমিন ম্যানেজ |
| :--- | :--- | :--- |
| তালিকা (রোল, নাম, শ্রেণি-শাখা, অভিভাবক, ফোন, অবস্থা) | enrollments (চলতি শিক্ষাবর্ষ) | `/admin/students`, `/admin/students/enrollments`, `/admin/parents` |
| "বিস্তারিত" মডাল | `/academic/students/:id` | `/admin/students/[id]/edit`, `/admin/parents` |

**🔧 ফিক্স (নিরাপত্তা):** আগে শুধু ফ্রন্টএন্ড নিজের শাখা ফিল্টার করত। এখন ব্যাকএন্ডই শিক্ষককে শুধু তার নিজের শাখার (বিষয় শিক্ষক বা শ্রেণি শিক্ষক) শিক্ষার্থী দেয়, এবং অন্য শাখার শিক্ষার্থীর `/academic/students/:id` চাইলে 403 দেয় (অংশ ৫, #৮)।

### ৩.৫ হাজিরা গ্রহণ — `/teacher/attendance`
**ফাইল:** [TeacherAttendancePage.tsx](../src/features/teacher/components/TeacherAttendancePage.tsx) · **অবস্থা:** ✅ সম্পূর্ণ ডাইনামিক

| অংশ | ডাটার উৎস | অ্যাডমিন ম্যানেজ |
| :--- | :--- | :--- |
| শাখা নির্বাচন তালিকা | my-assignments + class-teachers | `/admin/academic/teacher-assignments`, `/admin/academic/class-teachers` |
| শিক্ষার্থী তালিকা + আগের হাজিরা | `GET /attendance/daily` | শিক্ষার্থী: `/admin/students/enrollments`; সংশোধন: `/admin/attendance/daily` |
| "ছুটির দিন / বন্ধ দিবস" বার্তা | daily API-এর `isClosedDay` | সাপ্তাহিক ছুটি: **`/admin/academic/school-schedule`**; অ্যাকাডেমিক ছুটি: `/admin/academic/events` (ধরন "ছুটি") |
| "RFID প্রাথমিক পদ্ধতি" বার্তা | `GET /attendance/config` | `/admin/attendance/settings` |
| সংরক্ষণ → অনুপস্থিতিতে SMS | `POST /attendance/batch` | `/admin/attendance/settings`, `/admin/attendance/sms-logs` |

**🔧 ফিক্স (অংশ ৫, #৩):**
- **ব্যাকএন্ড** ([attendance-daily.service.ts:246](../../backend/src/modules/attendance/services/attendance-daily.service.ts#L246)):
  - ভবিষ্যতের তারিখে **কেউই** (অ্যাডমিনসহ) হাজিরা সংরক্ষণ করতে পারবে না — 400 এরর।
  - সাপ্তাহিক ছুটি বা অ্যাকাডেমিক ছুটির দিনে **শিক্ষক** সংরক্ষণ করতে পারবে না — 400 এরর। **অ্যাডমিন পারবে** (বিশেষ ক্লাস/সংশোধনের জন্য ইচ্ছাকৃতভাবে রাখা)।
  - শিক্ষক নিজের শাখার বাইরের কোনো শিক্ষার্থীর হাজিরা পাঠালে 403।
  - শিক্ষক অন্য শাখার রেজিস্টার (`GET /attendance/daily`) চাইলে 403।
- **ব্যাকএন্ড** ([attendance-date.util.ts:40](../../backend/src/modules/attendance/utils/attendance-date.util.ts#L40)): সাপ্তাহিক ছুটি আর শুক্র/শনি স্থির নয়, স্কুল সেটিংস থেকে আসে।
- **ফ্রন্টএন্ড:** তারিখ ইনপুটে ভবিষ্যৎ তারিখ বাছাই করা যায় না ([:330](../src/features/teacher/components/TeacherAttendancePage.tsx#L330)); ভবিষ্যৎ বা বন্ধ দিবসে সংরক্ষণ বাটন নিষ্ক্রিয় এবং সতর্কবার্তা দেখায় ([:178](../src/features/teacher/components/TeacherAttendancePage.tsx#L178))।

**খেয়াল রাখুন (অপরিবর্তিত):** যে শিক্ষার্থীর হাজিরা এখনো সংরক্ষণ হয়নি, তাকে স্ক্রিনে ডিফল্ট "উপস্থিত" দেখায় ([:158](../src/features/teacher/components/TeacherAttendancePage.tsx#L158))। এটা হাজিরা নেওয়ার সুবিধার জন্য ইচ্ছাকৃত।

### ৩.৬ ক্লাস রুটিন — `/teacher/routines`
**ফাইল:** [TeacherRoutinesPage.tsx](../src/features/teacher/components/TeacherRoutinesPage.tsx) · **অবস্থা:** ✅ সম্পূর্ণ ডাইনামিক (আগে ⚠️ ছিল)

| অংশ | ডাটার উৎস | অ্যাডমিন ম্যানেজ |
| :--- | :--- | :--- |
| প্রতিটি ঘরের বিষয়, শ্রেণি, শাখা, গ্রুপ, কক্ষ | `/class-routines/teacher/:staffId` | `/admin/academic/class-routines`; কক্ষ: `/admin/academic/rooms`; গ্রুপ: `/admin/academic/groups` |
| **গ্রিডের দিন (সারি), পিরিয়ড সংখ্যা ও সময় (কলাম), টিফিন কলাম ও সময়** | `GET /institution/schedule` | **`/admin/academic/school-schedule`** |
| শিক্ষাবর্ষ, শিক্ষকের নাম (প্রিন্টে) | routine API | `/admin/academic/years`, `/admin/staff` |
| প্রিন্ট হেডার (স্কুলের নাম, ঠিকানা, EIIN, লোগো) | `/institution/profile` | অংশ ৪.৩ দেখুন |

**🔧 ফিক্স:** গ্রিড এখন স্কুল সেটিংস থেকে তৈরি হয় ([:73](../src/features/teacher/components/TeacherRoutinesPage.tsx#L73))। টিফিন সেটিংসে না থাকলে টিফিন কলাম দেখায় না (স্ক্রিন ও প্রিন্ট দুটোতেই)। সেটিংসের বাইরের দিন বা পিরিয়ডে পুরোনো কোনো ক্লাস থাকলে সেটাও দেখায়, যাতে ডাটা হারিয়ে না যায়।

### ৩.৭ পরীক্ষা ও রুটিন — `/teacher/examinations`
**ফাইল:** [TeacherExaminationsPage.tsx](../src/features/teacher/components/TeacherExaminationsPage.tsx) · **অবস্থা:** ✅ ডাইনামিক

| অংশ | ডাটার উৎস | অ্যাডমিন ম্যানেজ |
| :--- | :--- | :--- |
| পরীক্ষার তালিকা | `GET /examination/exams` (**এখন সব পেজ**, ১০০-র সীমা নেই) | `/admin/examinations`, `/admin/examinations/create` |
| পরীক্ষার অবস্থা (আসন্ন/চলমান/সম্পন্ন) | তারিখ থেকে স্বয়ংক্রিয় | পরীক্ষার তারিখ |
| "নম্বর লক করা" / "উন্মুক্ত" ব্যাজ | exam `isLocked` | `/admin/results/publication`, `/admin/examinations` |
| পরীক্ষার রুটিন | `/examination/routines/exam/:examId` | `/admin/examinations/routines`; পূর্ণমান: `/admin/examinations/subjects` |
| "আপনার বিষয়" চিহ্ন | my-assignments | `/admin/academic/teacher-assignments` |

**🔧 ফিক্স (#৫):** `useGetAllExamsQuery` ([examinations.api.ts:403](../src/features/examinations/api/examinations.api.ts#L403)) ১০০ করে পেজ ধরে সব পরীক্ষা নিয়ে আসে (সর্বোচ্চ ৫০ পেজ = ৫০০০টি)।

### ৩.৮ নম্বর এন্ট্রি — `/teacher/marks-entry`
**ফাইল:** [TeacherMarksEntryPage.tsx](../src/features/teacher/components/TeacherMarksEntryPage.tsx) · **অবস্থা:** ✅ ডাইনামিক

| অংশ | ডাটার উৎস | অ্যাডমিন ম্যানেজ |
| :--- | :--- | :--- |
| পরীক্ষা, শ্রেণি, বিষয়-শাখা ড্রপডাউন | exams (সব পেজ) + my-assignments | `/admin/examinations`, `/admin/academic/teacher-assignments` |
| পূর্ণমানের বিভাজন | `/examination/exams/:id/subjects` + grade-sheet | `/admin/examinations/subjects` |
| শিক্ষার্থী ও বিদ্যমান নম্বর | `/examination/marks/grade-sheet` | `/admin/students/enrollments`, `/admin/examinations/marks-entry` |
| গ্রেড প্রিভিউ | `/examination/grading-scales/:id` (পরীক্ষার নিজস্ব স্কেল) | `/admin/examinations/grading-scales`; কোন পরীক্ষায় কোন স্কেল: পরীক্ষা ফর্মে |
| এন্ট্রি অনুমতি | `canEnterMarks`, `isLocked`, `resultStatus`, `marksEntryDeadline` | `/admin/academic/teacher-assignments`, `/admin/results/publication`, পরীক্ষা ফর্ম |

**🔧 ফিক্স (#৬):** আগে পরীক্ষার স্কেল না পেলে নীরবে প্রথম স্কেল নিত। এখন শুধু পরীক্ষার নিজের স্কেল ব্যবহার হয় ([:241](../src/features/teacher/components/TeacherMarksEntryPage.tsx#L241))। স্কেল না পেলে হলুদ সতর্কবার্তা দেখায় এবং গ্রেড ঘরে "—" দেখায় (অনুপস্থিত হলে F)। নম্বর সংরক্ষণে কোনো বাধা নেই, কারণ আসল গ্রেড ব্যাকএন্ড হিসাব করে।

**স্থির অংশ (অপরিবর্তিত, সমস্যা নয়):** শ্রেণির বাংলা নাম না থাকলে "Class 6–10"-এর একটি ফলব্যাক অনুবাদ ([:422](../src/features/teacher/components/TeacherMarksEntryPage.tsx#L422))। অ্যাডমিন `/admin/academic/classes` থেকে বাংলা নাম দিলে এটি লাগে না।

### ৩.৯ ফলাফল — `/teacher/results`
**ফাইল:** [TeacherResultsPage.tsx](../src/features/teacher/components/TeacherResultsPage.tsx) · **অবস্থা:** ✅ ডাইনামিক

| অংশ | ডাটার উৎস | অ্যাডমিন ম্যানেজ |
| :--- | :--- | :--- |
| পরীক্ষা ড্রপডাউন | exams (সব পেজ) | `/admin/examinations` |
| KPI, মেধাতালিকা, মার্কশিট | `/examination/results/tabulation-sheet/:examId` | `/admin/results/publication`, `/admin/results/merit-list` |
| মার্কশিটের গ্রেড লিজেন্ড | পরীক্ষার grading scale | `/admin/examinations/grading-scales` |
| প্রিন্ট হেডার ও লোগো | `/institution/profile` | অংশ ৪.৩ |

**যাচাই করে ঠিক পাওয়া গেছে (পরিবর্তন করা হয়নি):** `fullMarks ?? 100` ([:319](../src/features/teacher/components/TeacherResultsPage.tsx#L319)) কার্যত কখনো চলে না, কারণ tabulation sheet প্রতিটি বিষয়ের পূর্ণমান দেয়। স্থির NCTB লিজেন্ড ([ExamPrintDocuments.tsx:42](../src/components/print/ExamPrintDocuments.tsx#L42)) শুধু তখনই দেখায় যখন স্কেলে কোনো রেঞ্জ নেই।

### ৩.১০ শিক্ষা রিসোর্স — `/teacher/academic-resources`
**ফাইল:** [TeacherResourcesPage.tsx](../src/features/teacher/components/TeacherResourcesPage.tsx) → [DigitalResourcesPortalView.tsx](../src/features/institution/components/DigitalResourcesPortalView.tsx) · **অবস্থা:** ✅ ডাইনামিক · ⏸️ **আপনার নির্দেশে এখনো কোনো পরিবর্তন করা হয়নি**

| অংশ | ডাটার উৎস | অ্যাডমিন ম্যানেজ |
| :--- | :--- | :--- |
| রিসোর্স কার্ড | `GET /digital-education/resources` | ❌ অ্যাডমিন পেজ কাজ করে না (অংশ ৫, #১ — খোলা) |
| নতুন রিসোর্স যোগ / ডিলিট | `POST` / `DELETE /digital-education/resources` | — (মালিকানা চেক নেই, #২ — খোলা) |

### ৩.১১ নোটিশ — `/teacher/notices`
**ফাইল:** [PortalNoticesView.tsx](../src/components/shared/PortalNoticesView.tsx) · **অবস্থা:** ✅ সম্পূর্ণ ডাইনামিক — `/admin/notices`, `/admin/notices/create` থেকে (অডিয়েন্স "শিক্ষক" বা "সবার জন্য")।

### ৩.১২ নোটিফিকেশন — `/teacher/notifications`
**ফাইল:** [NotificationsCenterPage.tsx](../src/features/notifications/components/NotificationsCenterPage.tsx) · **অবস্থা:** ✅ সম্পূর্ণ ডাইনামিক (রিয়েল-টাইম)। অ্যাডমিনের কাজ থেকে স্বয়ংক্রিয়ভাবে তৈরি হয় ([domain-notifications.listener.ts](../../backend/src/modules/notification/listeners/domain-notifications.listener.ts))। সার্চ শুধু বর্তমান পেজের ২০টির মধ্যে খোঁজে (ছোট সীমাবদ্ধতা, পরিবর্তন করা হয়নি)।

### ৩.১৩ আমার প্রোফাইল — `/teacher/profile`
**ফাইল:** [TeacherProfilePage.tsx](../src/features/teacher/components/TeacherProfilePage.tsx) · **অবস্থা:** ✅ সম্পূর্ণ ডাইনামিক

| অংশ | ডাটার উৎস | অ্যাডমিন ম্যানেজ |
| :--- | :--- | :--- |
| নাম, পদবি, বিভাগ, আইডি, যোগদান, যোগ্যতা, ফোন, ইমেইল | `/auth/me` (staff + department) | `/admin/staff`, `/admin/staff/[id]` |
| অ্যাকাউন্ট এডিট, পাসওয়ার্ড, সেশন | `/auth/me`, `/auth/sessions` | শিক্ষক নিজে; চালু/বন্ধ ও রিসেট: `/admin/users` |
| নির্ধারিত বিষয় ও অনুমতি | my-assignments | `/admin/academic/teacher-assignments` |

**🔧 ফিক্স (#৭):** `/admin/staff/[id]`-এ শুধু নাম বদলালেও এখন লিংক করা লগইন অ্যাকাউন্টের নাম একসাথে বদলায় ([staff-member.service.ts:948](../../backend/src/modules/staff/staff-member/staff-member.service.ts#L948))। আগে শুধু স্ট্যাটাস একসাথে পাঠালে নাম সিঙ্ক হতো।

### ৩.১৪ লেআউট (সাইডবার, হেডার) — সব পেজে
- নোটিফিকেশন বেল ও অপঠিত সংখ্যা: লাইভ। মেনু আইটেম কোডে স্থির (স্বাভাবিক)।
- **🔧 ফিক্স:** সাইডবার ও মোবাইল ড্রয়ারের স্কুলের নাম, EIIN ও লোগো এখন `/institution/profile` থেকে আসে ([PortalSidebar.tsx:35](../src/components/layout/portal/PortalSidebar.tsx#L35), [PortalMobileDrawer.tsx:32](../src/components/layout/portal/PortalMobileDrawer.tsx#L32))। API লোড না হওয়া পর্যন্ত বা ফাঁকা থাকলে কনফিগের নাম/লোগো দেখায়।

---

## ৪. আগে যা স্থির ছিল — এখন কোথা থেকে ম্যানেজ হয়

| # | কী | আগে | এখন |
| :--- | :--- | :--- | :--- |
| ৪.১ | **পিরিয়ড সংখ্যা ও সময়** | কোডে স্থির ৫টি | ✅ `/admin/academic/school-schedule` (১–১২টি পিরিয়ড)। শিক্ষক, অভিভাবক, অ্যাডমিন রুটিন বিল্ডার — সবাই এটা ব্যবহার করে। |
| ৪.২ | **সাপ্তাহিক ছুটি / কর্মদিবস** | ফ্রন্টএন্ডে রবি–বৃহস্পতি, ব্যাকএন্ডে শুক্র+শনি স্থির | ✅ একই পেজ থেকে। হাজিরার বন্ধ দিবস হিসাব, রুটিন গ্রিড, ড্যাশবোর্ড চার্ট, অভিভাবকের রুটিন — সব এটা মানে। |
| ৪.৩ | **প্রিন্টের স্কুল পরিচিতি (EIIN-লক)** | EIIN `113585` না হলে স্থির নাম দেখাত, প্রতিষ্ঠা সাল জোর করে ১৮৯৮ | ✅ EIIN-লক ও ১৮৯৮-হ্যাক সরানো হয়েছে ([ExamPrintDocuments.tsx:18](../src/components/print/ExamPrintDocuments.tsx#L18))। প্রতিটি ফিল্ড ডাটাবেস থেকে, ফাঁকা থাকলে কনফিগ থেকে। |
| ৪.৪ | **প্রিন্টের লোগো** | সবসময় স্থির ছবি | ✅ ডাটাবেসের `logo`, ফাঁকা থাকলে স্থির ছবি। সব প্রিন্ট (রুটিন, পরীক্ষা, মার্কশিট, আইডি কার্ড ইত্যাদি) এর ওয়াটারমার্ক ও প্রতীক। |
| ৪.৫ | **সাইডবারের স্কুলের নাম** | কোডে স্থির | ✅ ডাটাবেস থেকে (৩.১৪)। |
| ৪.৬ | প্রিন্টের স্বাক্ষর লেবেল, টেবিল হেডার, শিরোনাম | — | স্বাভাবিক UI টেক্সট, পরিবর্তন দরকার নেই। |

> **গুরুত্বপূর্ণ — স্কুলের নাম/EIIN/লোগো ইচ্ছাকৃতভাবে অপরিবর্তনীয়:** অ্যাডমিনের ব্র্যান্ডিং ফর্মে (`/admin/institution/profile`) নাম, ইংরেজি নাম ও প্রতিষ্ঠা সাল **read-only** ([AdminWebsiteHomePage.tsx:466](../src/features/admin-website/components/AdminWebsiteHomePage.tsx#L466)), আর ব্যাকএন্ডের CMS প্রোফাইল আপডেটও নাম/EIIN/লোগো বদলায় না। এগুলো ডাটাবেস seed থেকে আসে। এই প্রোডাক্ট সিদ্ধান্ত বদলানো হয়নি; শুধু প্রিন্ট ও সাইডবার এখন সেই ডাটাবেসের মানই দেখায়, যাতে সব জায়গায় একই তথ্য থাকে। ঠিকানা ও মূলমন্ত্রের মতো সম্পাদনযোগ্য ফিল্ড এখন প্রিন্টে সরাসরি প্রতিফলিত হয়।

### ৪.৭ নতুন অ্যাডমিন পেজ: পিরিয়ড ও কর্মদিবস — `/admin/academic/school-schedule`
**ফাইল:** [AcademicSchoolSchedule.tsx](../src/features/academic/components/admin/AcademicSchoolSchedule.tsx) · মেনু: অ্যাকাডেমিক → "পিরিয়ড ও কর্মদিবস" ট্যাব; কমান্ড প্যালেটেও আছে।
**API:** `GET /institution/schedule` (সবার জন্য), `PUT /institution/schedule` (শুধু ADMIN) — [school-schedule.service.ts:43](../../backend/src/modules/institution/school-schedule.service.ts#L43)।

| সেটিং | নিয়ম |
| :--- | :--- |
| সাপ্তাহিক ছুটি | চেকবক্স; অন্তত একটি কর্মদিবস থাকতেই হবে (সর্বোচ্চ ৬টি ছুটি)। ডিফল্ট শুক্র+শনি। |
| পিরিয়ড | ১–১২টি; প্রতিটি কমপক্ষে ১০ মিনিট; শুরু < শেষ; একটির সাথে আরেকটির সময় মিলতে পারবে না। "পিরিয়ড যোগ" ও "শেষটি মুছুন" বাটন। ডিফল্ট ৫টি (১০–১১, ১১–১২, ১২–১, ২–৩, ৩–৪)। |
| টিফিন | "কোন পিরিয়ডের পরে" (অথবা টিফিন নেই) + শুরু/শেষ সময়। টিফিনের সময় অবশ্যই সেই পিরিয়ডের শেষ ও পরের পিরিয়ডের শুরুর মধ্যে হতে হবে। ডিফল্ট ৩য় পিরিয়ডের পরে ১টা–২টা। |

**সংরক্ষণের সময় সার্ভার যা করে:**
1. চলতি শিক্ষাবর্ষের কোনো সক্রিয় ক্লাস যদি এমন দিনে থাকে যেটা এখন ছুটি হবে → **সংরক্ষণ বাতিল**, কয়টি ক্লাস কোন দিনে আছে তা বার্তায় বলে।
2. কোনো সক্রিয় ক্লাস যদি এমন পিরিয়ডে থাকে যেটা মুছে যাবে (যেমন ৬টি থেকে ৫টি করলে ৬ষ্ঠ পিরিয়ড) → **সংরক্ষণ বাতিল**।
3. সব ঠিক থাকলে, চলতি শিক্ষাবর্ষের সব নন-টিফিন ক্লাসের শুরু/শেষ সময় নতুন পিরিয়ড সময়ে আপডেট হয় (একই ট্রানজ্যাকশনে)। টোস্টে "N টি ক্লাসের সময় হালনাগাদ হয়েছে" দেখায়।

**রুটিন তৈরিতেও প্রয়োগ** ([class-routine.service.ts:428](../../backend/src/modules/academic/class-routine/class-routine.service.ts#L428)): নতুন ক্লাস বা সম্পাদনায় ছুটির দিন বা অস্তিত্বহীন পিরিয়ড দিলে 400; ক্লায়েন্ট যে সময়ই পাঠাক, সার্ভার পিরিয়ডের সেটিংসের সময় বসায়।

**অ্যাডমিন রুটিন বিল্ডার** ([AcademicRoutine.tsx:81](../src/features/academic/components/admin/AcademicRoutine.tsx#L81)) — দিন ও পিরিয়ড ড্রপডাউন, গ্রিড, টিফিন কলাম, সাপ্তাহিক সর্বোচ্চ স্লট সংখ্যা সবই সেটিংস থেকে।

---

## ৫. পাওয়া সমস্যা ও বর্তমান অবস্থা

| # | গুরুত্ব | সমস্যা | অবস্থা |
| :--- | :--- | :--- | :--- |
| ১ | 🔴 উচ্চ | অ্যাডমিনের `/admin/digital-education/resources` পেজ `/cms/upsert`, `/cms/toggle`, `/cms/delete` কল করে, যা ব্যাকএন্ডে নেই (404)। | ⏸️ **খোলা — আপনার নির্দেশে স্থগিত** |
| ২ | 🟠 মাঝারি | যেকোনো শিক্ষক যেকোনো রিসোর্স মুছতে পারে (মালিকানা চেক নেই)। | ⏸️ **খোলা — আপনার নির্দেশে স্থগিত** |
| ৩ | 🟠 মাঝারি | ছুটির দিন/ভবিষ্যৎ তারিখে হাজিরা সংরক্ষণ হতো; শিক্ষক অন্য শাখার হাজিরা দিতে পারত। | ✅ **ফিক্সড** — ৩.৫ দেখুন |
| ৪ | 🟠 মাঝারি | প্রিন্টে স্কুল পরিচিতি ও লোগোর EIIN-লক, ১৮৯৮-হ্যাক। | ✅ **ফিক্সড** — ৪.৩, ৪.৪ |
| ৫ | 🟡 নিম্ন | পরীক্ষা, নম্বর এন্ট্রি ও ফলাফল পেজ সর্বোচ্চ ১০০টি পরীক্ষা আনত। | ✅ **ফিক্সড** — সব পেজ আনে (৩.৭) |
| ৬ | 🟡 নিম্ন | নম্বর এন্ট্রিতে স্কেল না পেলে নীরবে ভুল স্কেল নিত। | ✅ **ফিক্সড** — সতর্কবার্তা (৩.৮) |
| ৭ | 🟡 নিম্ন | ড্যাশবোর্ড ও প্রোফাইলে দুই রকম নাম দেখাতে পারত। | ✅ **ফিক্সড** — দুই দিকেই (৩.১, ৩.১৩) |
| ৮ | 🟠 গোপনীয়তা | `/academic/students/enrollments` ও `/academic/students/:id`-এ রোল চেক ছিল না; যেকোনো লগইন ব্যবহারকারী পুরো স্কুলের শিক্ষার্থী ও অভিভাবকের ফোন পেত। | ✅ **ফিক্সড** — নিচে দেখুন |
| — | স্থির | পিরিয়ড, কর্মদিবস, সাইডবারের নাম | ✅ **ফিক্সড** — অংশ ৪ |

**#৮ এর বিস্তারিত — শিক্ষার্থী এন্ডপয়েন্টের নতুন অনুমতি** ([student.controller.ts](../../backend/src/modules/academic/student/student.controller.ts), [student.service.ts:577](../../backend/src/modules/academic/student/student.service.ts#L577)):

| এন্ডপয়েন্ট | কে পারবে | অতিরিক্ত নিয়ম |
| :--- | :--- | :--- |
| `GET /academic/students` (তালিকা), `next-roll`, `check-duplicate` | শুধু ADMIN | — |
| `GET /academic/students/enrollments` | ADMIN, ACCOUNTANT, TEACHER | শিক্ষক শুধু নিজের শাখার (বিষয় শিক্ষক বা শ্রেণি শিক্ষক) শিক্ষার্থী পায়; অন্য রোল → 403 |
| `GET /academic/students/:id` | ADMIN, ACCOUNTANT, TEACHER, PARENT | শিক্ষক: শুধু নিজের শাখার শিক্ষার্থী; অভিভাবক: শুধু নিজের সন্তান; বাকি → 403 |

> ⚠️ **ডিপ্লয়ের পর দেখে নিন:** অ্যাডমিন বা হিসাবরক্ষক ছাড়া অন্য কোনো রোল (যেমন STAFF/লাইব্রেরিয়ান) যদি কোনো পেজে এই এন্ডপয়েন্ট ব্যবহার করত, সেখানে এখন 403 আসবে। কোডে শিক্ষক, অভিভাবক, অ্যাডমিন ও হিসাবরক্ষক পোর্টাল ছাড়া এর ব্যবহার পাওয়া যায়নি।

**যা যাচাই করে ঠিক পাওয়া গেছে:** শিক্ষক পেজের সব এন্ডপয়েন্ট ব্যাকএন্ডে আছে ও `TEACHER` রোলকে অনুমতি দেয়। নম্বর এন্ট্রির লক, ডেডলাইন ও `canEnterMarks` ব্যাকএন্ডেও চেক হয়। `my-assignments` শুধু চলতি শিক্ষাবর্ষের ডাটা দেয়।

---

## ৬. অ্যাডমিন ম্যানেজমেন্ট ম্যাপ

| ডাটা | অ্যাডমিন পেজ | শিক্ষক পোর্টালের যেখানে দেখা যায় |
| :--- | :--- | :--- |
| শিক্ষকের প্রোফাইল ও পোর্টাল অ্যাকাউন্ট (নাম এখন লগইন অ্যাকাউন্টেও সিঙ্ক হয়) | `/admin/staff`, `/admin/staff/[id]` | ড্যাশবোর্ড, প্রোফাইল |
| লগইন অ্যাকাউন্ট চালু/বন্ধ, পাসওয়ার্ড রিসেট | `/admin/users` | লগইন |
| চলতি শিক্ষাবর্ষ | `/admin/academic/years` | সব পেজ |
| শ্রেণি, শাখা, গ্রুপ | `/admin/academic/classes`, `/admin/academic/sections`, `/admin/academic/groups` | সব পেজ |
| বিষয় ও শ্রেণিভিত্তিক বিষয় | `/admin/academic/subjects`, `/admin/academic/class-subjects` | শ্রেণি, রুটিন, নম্বর এন্ট্রি |
| বিষয়-শিক্ষক বণ্টন ও নম্বর এন্ট্রি অনুমতি | `/admin/academic/teacher-assignments` | প্রায় সব পেজ; **শিক্ষার্থী দেখার ও হাজিরার অনুমতিও এখান থেকে** |
| শ্রেণি শিক্ষক | `/admin/academic/class-teachers` | ড্যাশবোর্ড, শ্রেণি, শিক্ষার্থী, হাজিরা, ফলাফল |
| **পিরিয়ড সংখ্যা ও সময়, সাপ্তাহিক ছুটি, টিফিন** 🆕 | **`/admin/academic/school-schedule`** | রুটিন, ড্যাশবোর্ড চার্ট, হাজিরা (বন্ধ দিবস); অভিভাবক ও অ্যাডমিন রুটিনেও |
| ক্লাস রুটিন | `/admin/academic/class-routines` | ড্যাশবোর্ড, ক্লাস রুটিন |
| কক্ষ | `/admin/academic/rooms` | ক্লাস রুটিন |
| অ্যাকাডেমিক ছুটি ও ইভেন্ট | `/admin/academic/events` | হাজিরা (বন্ধ দিবস), নোটিফিকেশন |
| শিক্ষার্থী, ভর্তি, রোল | `/admin/students`, `/admin/students/[id]/edit`, `/admin/students/enrollments` | শ্রেণি, শিক্ষার্থী, হাজিরা, নম্বর এন্ট্রি |
| অভিভাবক ও ফোন | `/admin/parents` | শাখার বিস্তারিত, শিক্ষার্থী তালিকা |
| হাজিরা পদ্ধতি, অটো SMS | `/admin/attendance/settings` | হাজিরা |
| হাজিরা দেখা ও সংশোধন (ছুটির দিনেও), SMS লগ | `/admin/attendance/daily`, `/admin/attendance/sms-logs` | হাজিরা |
| পরীক্ষা, বিষয়, পূর্ণমান, রুটিন | `/admin/examinations`, `/admin/examinations/subjects`, `/admin/examinations/routines` | পরীক্ষা, নম্বর এন্ট্রি, ফলাফল |
| গ্রেডিং স্কেল (এবং পরীক্ষার সাথে সংযুক্তি) | `/admin/examinations/grading-scales`, পরীক্ষা ফর্ম | নম্বর এন্ট্রি, ফলাফল |
| নম্বর লক, ফলাফল প্রসেস ও প্রকাশ | `/admin/results/publication` | নম্বর এন্ট্রি, ফলাফল, শাখার বিস্তারিত |
| নোটিশ | `/admin/notices` | নোটিশ, ড্যাশবোর্ড |
| ডিজিটাল রিসোর্স | ❌ `/admin/digital-education/resources` কাজ করে না (#১, স্থগিত) | শিক্ষা রিসোর্স |
| স্কুলের ঠিকানা, মূলমন্ত্র ইত্যাদি | `/admin/institution/profile` | সব প্রিন্ট হেডার |
| স্কুলের নাম, EIIN, প্রতিষ্ঠা সাল, লোগো | ইচ্ছাকৃতভাবে read-only (ডাটাবেস seed) | সব প্রিন্ট, সাইডবার |
| নোটিফিকেশন | স্বয়ংক্রিয় | নোটিফিকেশন, বেল |

---

## ৭. ম্যানুয়াল টেস্ট চেকলিস্ট

**প্রস্তুতি:**
1. ব্যাকএন্ডে `npx prisma migrate deploy` → `npx prisma generate` → সার্ভার রিস্টার্ট। ফ্রন্টএন্ড রিস্টার্ট।
2. চারটি আলাদা ব্রাউজার/ইনকগনিটো উইন্ডো: **অ্যাডমিন**, **শিক্ষক-ক** (কোনো শাখার বিষয় শিক্ষক), **অভিভাবক**, আর সম্ভব হলে **শিক্ষক-খ** (অন্য শাখার)।
3. ব্রাউজারের DevTools → Network ট্যাব খোলা রাখুন; 400/403 টেস্টের জন্য দরকার হবে।

### ক. পিরিয়ড ও কর্মদিবস সেটিংস (৪.৭)
- [ ] মাইগ্রেশনের পর `/admin/academic/school-schedule` খুলুন → ডিফল্ট দেখাবে: শুক্র+শনি ছুটি, ৫টি পিরিয়ড (১০:০০–১১:০০ … ১৫:০০–১৬:০০), ৩য় পিরিয়ডের পরে টিফিন ১৩:০০–১৪:০০।
- [ ] কোনো পরিবর্তন না করে `/teacher/routines` খুলুন → আগের মতোই গ্রিড (রবি–বৃহস্পতি, ৫ পিরিয়ড, টিফিন) দেখাবে।
- [ ] শনিবার ছুটি থেকে সরিয়ে দিয়ে সংরক্ষণ করুন → সফল টোস্ট। তারপর:
  - [ ] `/teacher/routines` ও `/parent/routines`-এ শনিবারের সারি আসছে।
  - [ ] `/teacher/dashboard`-এর সাপ্তাহিক চার্টে শনিবার আসছে।
  - [ ] `/admin/academic/class-routines`-এর দিনের ড্রপডাউন ও গ্রিডে শনিবার আছে।
  - [ ] শনিবারের তারিখে `/teacher/attendance` খুললে আর "সাপ্তাহিক ছুটি" দেখাচ্ছে না।
- [ ] ৬ষ্ঠ পিরিয়ড যোগ করুন (যেমন ১৬:০০–১৭:০০) → সংরক্ষণ → শিক্ষক রুটিন ও অ্যাডমিন রুটিন বিল্ডারে ৬টি কলাম।
- [ ] টিফিন "নেই" করুন → শিক্ষক রুটিনে (স্ক্রিন ও প্রিন্ট প্রিভিউ) টিফিন কলাম থাকছে না।
- [ ] **ভুল ইনপুট** (প্রতিটিতে সংরক্ষণ আটকাবে, বাংলা এরর দেখাবে):
  - [ ] সব ৭ দিন ছুটি।
  - [ ] কোনো পিরিয়ডের শেষ সময় শুরুর আগে, বা ১০ মিনিটের কম।
  - [ ] দুই পিরিয়ডের সময় একটার সাথে আরেকটা মিলে যায় (যেমন ২য় পিরিয়ড ১০:৩০ থেকে শুরু)।
  - [ ] টিফিনের সময় পিরিয়ডের ভেতরে পড়ে (যেমন ৩য় পিরিয়ডের পরে টিফিন কিন্তু সময় ১২:৩০–১৩:৩০)।
- [ ] **রুটিন সুরক্ষা:**
  - [ ] রবিবারে একটি ক্লাস থাকা অবস্থায় রবিবারকে ছুটি করুন → সংরক্ষণ বাতিল, বার্তায় রবিবারের ক্লাস সংখ্যা।
  - [ ] ৬ষ্ঠ পিরিয়ডে একটি ক্লাস দিন, তারপর ৬ষ্ঠ পিরিয়ড মুছে সংরক্ষণ করুন → বাতিল।
- [ ] **সময় সিঙ্ক:** ১ম পিরিয়ডের সময় ০৯:০০–০৯:৪৫ করে সংরক্ষণ → টোস্টে "N টি ক্লাস হালনাগাদ"। শিক্ষক রুটিন ও ড্যাশবোর্ডের "আজকের ক্লাস"-এ ১ম পিরিয়ডের ক্লাসগুলো নতুন সময়ে দেখাচ্ছে।
- [ ] শিক্ষক বা অভিভাবক হিসেবে `PUT /institution/schedule` ব্যর্থ হয় (403) — পেজটি অ্যাডমিন মেনুতেই আছে, শুধু অ্যাডমিন দেখে।
- [ ] "পরিবর্তন বাতিল" বাটন শুধু অসংরক্ষিত পরিবর্তন মুছে শেষ সংরক্ষিত অবস্থায় ফেরায় (ডিফল্টে নয়)।
- [ ] টেস্ট শেষে হাতে সেটিংস আসল অবস্থায় (শুক্র+শনি ছুটি, ৫ পিরিয়ড, টিফিন) ফিরিয়ে সংরক্ষণ করুন।

### খ. ক্লাস রুটিন তৈরি (সার্ভার নিয়ম)
- [ ] `/admin/academic/class-routines`-এ নতুন ক্লাস যোগ করুন → সংরক্ষিত সময় সেটিংসের পিরিয়ড সময়ের সাথে মেলে।
- [ ] দিন ড্রপডাউনে ছুটির দিন আসে না; ডিফল্ট দিন কর্মদিবসে থাকে।
- [ ] (ঐচ্ছিক, API টুল দিয়ে) ছুটির দিনে বা ৯ নম্বর পিরিয়ডে (৫টি থাকলে) `POST /class-routines` পাঠান → 400।

### গ. হাজিরা (#৩)
- [ ] শিক্ষক-ক: `/teacher/attendance`-এ তারিখ বাছাইয়ে আগামীকাল বেছে নেওয়া যায় না।
- [ ] URL/DevTools দিয়ে ভবিষ্যৎ তারিখ দিলে লাল সতর্কবার্তা এবং সংরক্ষণ বাটন নিষ্ক্রিয়।
- [ ] গত শুক্রবারের তারিখ দিন (শুক্র ছুটি থাকলে) → "সাপ্তাহিক ছুটি (শুক্রবার) … এই দিনের হাজিরা সংরক্ষণ করা যাবে না।" এবং বাটন নিষ্ক্রিয়।
- [ ] `/admin/academic/events`-এ আজ "ছুটি" যোগ করুন → শিক্ষক আজকের হাজিরা সংরক্ষণ করতে পারছে না। তারপর ইভেন্টটি মুছে দিন।
- [ ] অ্যাডমিন: `/admin/attendance/daily`-এ ছুটির দিনের হাজিরা সংশোধন **করা যায়**; কিন্তু ভবিষ্যৎ তারিখে **যায় না** (400)।
- [ ] শিক্ষক-ক স্বাভাবিক দিনে নিজের শাখার হাজিরা সংরক্ষণ → সফল, `/admin/attendance/daily`-এ দেখা যাচ্ছে, অনুপস্থিতের SMS লগ আসছে (অটো SMS চালু থাকলে)।
- [ ] (API টুল দিয়ে) শিক্ষক-ক-এর টোকেনে শিক্ষক-খ-এর শাখার `sectionId` দিয়ে `GET /attendance/daily` → 403; ওই শাখার enrollment ID দিয়ে `POST /attendance/batch` → 403।

### ঘ. শিক্ষার্থী ডাটা গোপনীয়তা (#৮)
- [ ] শিক্ষক-ক: `/teacher/students`, `/teacher/classes/[id]`, ড্যাশবোর্ড — নিজের শাখার শিক্ষার্থী আগের মতোই দেখা যাচ্ছে; "বিস্তারিত" মডাল খুলছে।
- [ ] শ্রেণি শিক্ষক হিসেবে নির্ধারিত শাখার শিক্ষার্থীও দেখা যাচ্ছে (বিষয় বণ্টন না থাকলেও)।
- [ ] Network ট্যাবে `/academic/students/enrollments` রেসপন্সে অন্য শাখার কোনো শিক্ষার্থী নেই।
- [ ] শিক্ষক-ক-এর টোকেনে শিক্ষক-খ-এর শাখার কোনো শিক্ষার্থীর `GET /academic/students/:id` → 403।
- [ ] অভিভাবক: নিজের সন্তানের তথ্য দেখা যায়; অন্য শিক্ষার্থীর `/academic/students/:id` → 403; `/academic/students/enrollments` → 403।
- [ ] অভিভাবক পোর্টালের সব পেজ (ড্যাশবোর্ড, সন্তানের প্রোফাইল, ফলাফল, হাজিরা) আগের মতো কাজ করছে — কোথাও 403 এরর নেই।
- [ ] অ্যাডমিন: `/admin/students`, `/admin/students/enrollments`, ভর্তি ফর্মের "পরবর্তী রোল" ও "ডুপ্লিকেট চেক" আগের মতো কাজ করছে।
- [ ] হিসাবরক্ষক পোর্টালে ফি/শিক্ষার্থী খোঁজা আগের মতো কাজ করছে।

### ঙ. পরীক্ষার তালিকা (#৫)
- [ ] `/teacher/examinations`, `/teacher/marks-entry`, `/teacher/results` — সব পরীক্ষা ড্রপডাউনে আসছে। Network ট্যাবে `/examination/exams?page=1&limit=100` (১০০-র বেশি থাকলে page=2 …)।
- [ ] (১০০-র বেশি পরীক্ষা থাকলে) "সকল শিক্ষাবর্ষ" ফিল্টারে সবচেয়ে পুরোনো পরীক্ষাও দেখা যাচ্ছে।

### চ. গ্রেডিং স্কেল সতর্কবার্তা (#৬)
- [ ] স্বাভাবিক পরীক্ষায় নম্বর দিলে গ্রেড প্রিভিউ পরীক্ষার স্কেল অনুযায়ী আসছে।
- [ ] (টেস্ট ডাটায়) একটি পরীক্ষার স্কেল নিষ্ক্রিয়/মুছে ফেলুন বা ভুল স্কেল আইডি দিন → নম্বর এন্ট্রিতে হলুদ সতর্কবার্তা, গ্রেড ঘরে "—", অনুপস্থিতে F; নম্বর সংরক্ষণ তবুও হচ্ছে।

### ছ. প্রিন্ট ও সাইডবার পরিচিতি (#৪, ৪.৫)
- [ ] `/teacher/routines`, `/teacher/examinations`, `/teacher/results` (মেধাতালিকা ও মার্কশিট) প্রিন্ট প্রিভিউ → স্কুলের নাম, EIIN, প্রতিষ্ঠা সাল, ঠিকানা ডাটাবেসের সাথে মিলছে; লোগো ও ওয়াটারমার্ক দেখা যাচ্ছে।
- [ ] `/admin/institution/profile`-এ ঠিকানা বা মূলমন্ত্র বদলান → প্রিন্ট হেডারে নতুন মান।
- [ ] নাম/ইংরেজি নাম/প্রতিষ্ঠা সাল ফিল্ড ধূসর ও অসম্পাদনযোগ্য (ইচ্ছাকৃত)।
- [ ] শিক্ষক পোর্টালের সাইডবার ও মোবাইল ড্রয়ার (ফোনের সাইজে) → স্কুলের নাম, EIIN ও লোগো `GET /institution/profile`-এর মানের সাথে মিলছে।
- [ ] অভিভাবক/অ্যাডমিনের অন্য প্রিন্টও (আইডি কার্ড, প্রবেশপত্র ইত্যাদি) একবার দেখে নিন — লোগো ঠিক আছে।

### জ. স্টাফের নাম সিঙ্ক (#৭)
- [ ] `/admin/staff/[id]`-এ শুধু শিক্ষকের নাম বদলান (স্ট্যাটাস না ছুঁয়ে) → শিক্ষক আবার লগইন/রিফ্রেশ করলে ড্যাশবোর্ড "স্বাগতম", প্রোফাইল ও হেডার তিন জায়গাতেই নতুন নাম।
- [ ] `/admin/users`-এ ওই ব্যবহারকারীর নামও বদলেছে।

### ঝ. রিগ্রেশন (অপরিবর্তিত জিনিস ঠিক আছে কিনা)
- [ ] `/admin/academic/teacher-assignments`-এ নতুন বিষয় দিন → শিক্ষকের শ্রেণি, প্রোফাইল ও ড্যাশবোর্ডে আসছে; ওই শাখার শিক্ষার্থী ও হাজিরাও এখন খুলছে।
- [ ] "নম্বর এন্ট্রি" অনুমতি বন্ধ → নম্বর এন্ট্রিতে "শুধু দেখা"।
- [ ] `/admin/results/publication`-এ নম্বর লক → শিক্ষকের নম্বর এন্ট্রি বন্ধ; ফলাফল প্রকাশ → `/teacher/results` ও শাখার বিস্তারিতে জিপিএ।
- [ ] `/admin/notices/create`-এ শিক্ষক অডিয়েন্সের জরুরি নোটিশ → `/teacher/notices`, ড্যাশবোর্ড, বেল।
- [ ] পাবলিক ওয়েবসাইটের রুটিন পেজ (যদি থাকে) ঠিকমতো দেখাচ্ছে।

### ঞ. রিসোর্স (স্থগিত — শুধু জানার জন্য)
- [ ] `/admin/digital-education/resources`-এ রিসোর্স যোগ **এখনো ব্যর্থ হবে** (#১, `/cms/upsert` 404)। এটা প্রত্যাশিত; আপনি পরে কাজ করবেন।

---

## ৮. পরিবর্তিত ফাইলের তালিকা

**ব্যাকএন্ড**
- নতুন: `prisma/migrations/20261208120000_school_schedule_settings/migration.sql`, `src/modules/institution/school-schedule.util.ts`, `school-schedule.service.ts`, `dto/update-school-schedule.dto.ts`, `src/common/helpers/actor-scope.helper.ts`
- পরিবর্তিত: `prisma/schema/institution.prisma`, `institution/school-profile.controller.ts`, `school-profile.module.ts`, `attendance/utils/attendance-date.util.ts`, `attendance/services/attendance-daily.service.ts`, `attendance/attendance.controller.ts`, `academic/class-routine/class-routine.service.ts`, `academic/student/student.controller.ts`, `student.service.ts`, `staff/staff-member/staff-member.service.ts`

**ফ্রন্টএন্ড**
- নতুন: `src/features/academic/components/admin/AcademicSchoolSchedule.tsx`, `app/admin/academic/school-schedule/page.tsx`, `src/features/institution/hooks/useSchoolSchedule.ts`, `tests/lib/school-schedule.test.ts`
- পরিবর্তিত: `src/lib/classRoutine.ts`, `institution/api/institution.api.ts`, `institution/hooks/useSchoolProfile.ts`, `examinations/api/examinations.api.ts`, শিক্ষক পেজ (Dashboard, Routines, Attendance, Examinations, MarksEntry, Results), `ParentRoutinesPage.tsx`, `AcademicRoutine.tsx`, `AdminAcademicPage.tsx`, `components/print/ExamPrintDocuments.tsx`, `PrintDocuments.tsx`, `shared/Feedback.tsx`, `layout/portal/PortalSidebar.tsx`, `PortalMobileDrawer.tsx`, `portal-nav.data.ts`, `CommandPalette.tsx`
