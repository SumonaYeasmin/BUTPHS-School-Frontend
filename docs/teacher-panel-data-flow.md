# শিক্ষক প্যানেল — অ্যাডমিন ডেটা ফ্লো ও দুই-ব্রাউজার টেস্ট গাইড

এই গাইডে শিক্ষক প্যানেলের প্রতিটি পেজে কী দেখা যায়, কোন অ্যাডমিন ডেটা সেটি চালায়, কোন ডেটা শিক্ষক নিজে তৈরি করেন এবং শুরু থেকে শেষ পর্যন্ত কীভাবে যাচাই করবেন—তা দেওয়া হয়েছে।

## ১. টেস্ট শুরু করার আগে

1. কেবল local/dev বা staging পরিবেশে পরীক্ষা করুন। পরীক্ষার জন্য আলাদা শিক্ষক, শ্রেণি, শিক্ষার্থী ও পরীক্ষার ডেটা ব্যবহার করুন; live/production ডেটা পরিবর্তন করবেন না।
2. দুটি আলাদা browser profile বা দুটি আলাদা browser ব্যবহার করুন। Browser A-তে অ্যাডমিন এবং Browser B-তে শিক্ষক হিসেবে লগইন করুন। একই browser-এর আলাদা tab ব্যবহার করলে session/cookie একই হতে পারে।
3. অ্যাডমিন ও শিক্ষকের জন্য আলাদা, সক্রিয় login account লাগবে। শিক্ষকের account-টি সক্রিয় `Teacher/Staff` রেকর্ডের সঙ্গে যুক্ত থাকতে হবে। নতুন শিক্ষক ও portal account তৈরির জায়গা: `/admin/staff`। আগে থেকে তৈরি test/demo account থাকলে সেই পরিবেশের নির্ধারিত credentials ব্যবহার করুন; কোনো default password production-এ ব্যবহার করবেন না।
4. Teacher role-যুক্ত account দিয়ে লগইন করলে সাধারণত `/teacher/dashboard`-এ যাবে। Admin browser-এ `/admin` খুলুন।
5. টেস্টে ব্যবহৃত রেকর্ডের নাম স্পষ্ট রাখুন—যেমন `QA-Teacher-01`, `QA-Class-01`, `QA-Exam-01`—যাতে পরে খুঁজে ও পরিষ্কার করতে সুবিধা হয়।

## ২. শিক্ষক প্যানেলের পেজ ও ডেটার উৎস

| শিক্ষক পেজ | শিক্ষক কী দেখবেন/করবেন | অ্যাডমিনে ডেটা প্রস্তুত/পরিচালনার জায়গা |
|---|---|---|
| `/teacher/dashboard` | শিক্ষকের নাম/পদবি, দায়িত্বপ্রাপ্ত শ্রেণি ও বিষয়, আজকের এবং সাপ্তাহিক ক্লাস, শ্রেণি-শিক্ষক দায়িত্ব, সাম্প্রতিক নোটিশ | প্রোফাইল: `/admin/staff`; শিক্ষাবর্ষ, শিক্ষক বণ্টন, শ্রেণি-শিক্ষক ও রুটিন: `/admin/academic/*`; সক্রিয় ভর্তি: `/admin/students/enrollments`; নোটিশ: `/admin/notices` |
| `/teacher/classes` | বর্তমান শিক্ষাবর্ষে নিজের বিষয়-দায়িত্ব ও শ্রেণি-শিক্ষক দায়িত্বভুক্ত শ্রেণি/শাখা; ফিল্টার ও শিক্ষার্থী-সংক্রান্ত দ্রুত লিংক | `/admin/academic/teacher-assignments`, `/admin/academic/class-teachers`, `/admin/academic/years`, `/admin/academic/classes`; শিক্ষার্থী সংখ্যা/তালিকার জন্য `/admin/students/enrollments` |
| `/teacher/classes/[sectionId]` | নির্দিষ্ট শাখার সক্রিয় শিক্ষার্থী, রোল, নাম, প্রাথমিক অভিভাবক/ফোন; প্রকাশিত পরীক্ষার GPA/মেধাক্রম থাকলে তা | শ্রেণি/শাখা ও এনরোলমেন্ট: `/admin/academic/classes`, `/admin/academic/sections`, `/admin/students/enrollments`; অভিভাবক সংযোগ: `/admin/parents`; ফলাফল প্রকাশ: `/admin/results/publication` |
| `/teacher/students` | দায়িত্বপ্রাপ্ত শ্রেণির শিক্ষার্থী তালিকা, শ্রেণি/শাখা ফিল্টার এবং শিক্ষার্থীর বিস্তারিত | শিক্ষার্থী ও ভর্তি: `/admin/students`, `/admin/students/enrollments`; অভিভাবক তথ্য: `/admin/parents`; শিক্ষককে শ্রেণি/শাখায় যুক্ত করা: `/admin/academic/teacher-assignments` বা `/admin/academic/class-teachers` |
| `/teacher/attendance` | দায়িত্বপ্রাপ্ত শাখার দৈনিক হাজিরা; উপস্থিত/অনুপস্থিত/বিলম্ব/ছুটি বাছাই ও সংরক্ষণ | শিক্ষার্থী, সক্রিয় এনরোলমেন্ট ও শাখা: `/admin/students/enrollments`; হাজিরার নিয়ম/পদ্ধতি: `/admin/attendance/settings`; সাপ্তাহিক কর্মদিবস ও ছুটি: `/admin/academic/school-schedule`, `/admin/academic/events`; সংরক্ষিত হাজিরা/রিপোর্ট/SMS: `/admin/attendance/daily`, `/admin/attendance/reports`, `/admin/attendance/sms-logs` |
| `/teacher/routines` | শিক্ষকের সাপ্তাহিক ক্লাস রুটিন, দিন/শ্রেণি/শাখা/বিষয়/সময়/কক্ষ; প্রিন্ট/PDF | পিরিয়ড ও কর্মদিবস: `/admin/academic/school-schedule`; বিষয়, শিক্ষক বণ্টন ও কক্ষ: `/admin/academic/class-subjects`, `/admin/academic/teacher-assignments`, `/admin/academic/rooms`; রুটিন: `/admin/academic/class-routines` |
| `/teacher/examinations` | দায়িত্বপ্রাপ্ত শ্রেণির পরীক্ষা, বিষয়/পরীক্ষার সময়সূচি, প্রিন্ট ভিউ | পরীক্ষা ও বিষয়: `/admin/examinations`, `/admin/examinations/subjects`; পরীক্ষার রুটিন: `/admin/examinations/routines`; শিক্ষাবর্ষ/শ্রেণি/দায়িত্ব: `/admin/academic/*` |
| `/teacher/marks-entry` | অনুমোদিত বিষয় ও শাখার grade sheet; লিখিত/MCQ/ব্যবহারিক/ধারাবাহিক নম্বর বা অনুপস্থিতি এন্ট্রি | পরীক্ষা, বিষয়, পূর্ণ/পাস নম্বর, deadline: `/admin/examinations` ও `/admin/examinations/subjects`; গ্রেডিং স্কেল: `/admin/examinations/grading-scales`; শিক্ষক ও `canEnterMarks` অনুমতি: `/admin/academic/teacher-assignments`; ফলাফল লক/প্রশাসনিক নম্বর কার্যক্রম: `/admin/examinations/marks-entry` |
| `/teacher/results` | পরীক্ষার প্রক্রিয়াজাত ফল, বিষয়ভিত্তিক নম্বর, GPA/মেধাক্রম, শিক্ষার্থীর মার্কশিট ও প্রিন্ট ভিউ | নম্বর যাচাই/লক ও ফলাফল process/publish: `/admin/examinations/marks-entry`, `/admin/results/publication`; মেধাতালিকা/মার্কশিট: `/admin/results/merit-list` |
| `/teacher/academic-resources` | শ্রেণিভিত্তিক লেকচার শিট, ভিডিও, অনলাইন ক্লাস লিংক ও মাল্টিমিডিয়া রিসোর্স খোঁজা/দেখা; শিক্ষক পেজে রিসোর্স যোগ/মুছার নিয়ন্ত্রণও আছে | অ্যাডমিনের রিসোর্স ট্যাব: `/admin/digital-education/resources`; শ্রেণি/বিষয়: `/admin/academic/classes`, `/admin/academic/class-subjects` |
| `/teacher/notices` | শিক্ষক ও স্কুলের নোটিশ বোর্ড | নোটিশ তৈরি/প্রকাশ: `/admin/notices`; কোন audience-এ প্রকাশিত তা যাচাই করুন |
| `/teacher/notifications` | শিক্ষকের notification inbox/কেন্দ্র | নোটিফিকেশন: `/admin/notifications`; কোনো notification নির্দিষ্ট কাজের ফলে তৈরি হলে সংশ্লিষ্ট মডিউলও যাচাই করুন |
| `/teacher/profile` | শিক্ষক পরিচিতি, পদবি/বিভাগ, employee ID, যোগাযোগ, যোগদানের তারিখ, যোগ্যতা, বিষয়/শাখা ও নম্বর এন্ট্রি অনুমতি | পরিচিতি/স্ট্যাটাস/account link: `/admin/staff`; দায়িত্ব/নম্বর অনুমতি: `/admin/academic/teacher-assignments` |

**গুরুত্বপূর্ণ:** শিক্ষক প্যানেলের সব তথ্য অ্যাডমিন সরাসরি লেখেন না। অ্যাডমিন সাধারণত শিক্ষক-অ্যাকাউন্ট, একাডেমিক কাঠামো, দায়িত্ব, পরীক্ষা ও প্রকাশনা প্রস্তুত করেন। শিক্ষক `/teacher/attendance`-এ হাজিরা এবং অনুমতি থাকলে `/teacher/marks-entry`-এ নম্বর লেখেন। ডিজিটাল রিসোর্স পেজেও শিক্ষক-ভূমিকায় যোগ/মুছার UI আছে; পরীক্ষার সময় এটি আলাদা করে যাচাই করুন।

## ৩. ডেটা নির্ভরতা: আগে কী সেট করবেন

```mermaid
flowchart TD
  A["শিক্ষক রেকর্ড + Teacher portal account<br/>/admin/staff"] --> B
  B["শিক্ষাবর্ষ সক্রিয়<br/>/admin/academic/years"] --> C
  C["শ্রেণি + শাখা (+ প্রয়োজন হলে বিভাগ)<br/>/admin/academic/classes"] --> D
  D["বিষয় + শিক্ষাবর্ষ/শ্রেণির বিষয়<br/>/admin/academic/class-subjects"] --> E
  A --> E["শিক্ষক বণ্টন + শ্রেণি শিক্ষক<br/>/admin/academic/teacher-assignments<br/>/admin/academic/class-teachers"]
  C --> F["শিক্ষার্থী ভর্তি/এনরোলমেন্ট + অভিভাবক সংযোগ<br/>/admin/students /admin/parents"]
  E --> G["কর্মদিবস/পিরিয়ড + রুটিন<br/>/admin/academic/school-schedule<br/>/admin/academic/class-routines"]
  F --> H["শিক্ষক পোর্টাল: শ্রেণি, শিক্ষার্থী, হাজিরা"]
  G --> I["শিক্ষক পোর্টাল: dashboard ও routine"]
  E --> J["পরীক্ষা + বিষয় + grading + deadline<br/>/admin/examinations"]
  J --> K["শিক্ষক marks-entry<br/>(শুধু অনুমতিপ্রাপ্ত assignment)"]
  K --> L["Admin যাচাই → result process/publish"]
  L --> M["শিক্ষক results ও class-detail GPA"]
  N["নোটিশ / ডিজিটাল রিসোর্স"] --> O["শিক্ষক notices / academic-resources"]
```

## ৪. পূর্ণ end-to-end টেস্ট

### A. অ্যাডমিন ব্রাউজারে ভিত্তি ডেটা তৈরি

1. `/admin/staff`-এ একটি সক্রিয় Teacher তৈরি করুন (অথবা আগে থেকে থাকা QA teacher ব্যবহার করুন). প্রয়োজন হলে একই ফ্লোতে portal account তৈরি করে login account-টি Staff রেকর্ডে যুক্ত আছে নিশ্চিত করুন।
2. `/admin/academic/years`-এ একটি শিক্ষাবর্ষ তৈরি/নির্বাচন করে active করুন।
3. `/admin/academic/classes`-এ QA class ও কমপক্ষে একটি section তৈরি/সক্রিয় করুন। নবম/দশম শ্রেণি হলে প্রাসঙ্গিক group-ও তৈরি/সক্রিয় রাখুন।
4. `/admin/academic/class-subjects`-এ ঐ শিক্ষাবর্ষ/শ্রেণির জন্য অন্তত একটি subject যুক্ত করুন।
5. `/admin/students` থেকে QA student তৈরি/নির্বাচন করে `/admin/students/enrollments`-এ ঐ শিক্ষাবর্ষ ও section-এ **Active** enrollment দিন। Class-detail পেজে guardian/phone যাচাই করতে চাইলে `/admin/parents`-এ primary guardian সংযুক্ত করুন।
6. `/admin/academic/teacher-assignments`-এ QA teacher-কে ঐ বছর, class, section ও subject-এ assign করুন। নম্বর এন্ট্রি পরীক্ষা করতে `canEnterMarks`/নম্বর এন্ট্রি অনুমতি চালু রাখুন। আলাদা negative test-এর জন্য পরে এটি বন্ধ করে আবার পরীক্ষা করুন।
7. `/admin/academic/class-teachers`-এ একই teacher-কে section-এর class teacher হিসেবে যুক্ত করুন। এতে dashboard ও attendance-এ দায়িত্বভুক্ত section দেখার আরেকটি পথ যাচাই হবে।
8. `/admin/academic/school-schedule`-এ অন্তত একটি কর্মদিবস ও একাধিক সময়-সামঞ্জস্যপূর্ণ period রাখুন। পরীক্ষার routine-এর দিনটি যেন কর্মদিবস হয়। সংরক্ষণ করলে বর্তমান বছরের routine slot-এর সময় sync হতে পারে; test data-তেই করুন।
9. `/admin/academic/class-routines`-এ নির্বাচিত শিক্ষক/section/subject-সহ একটি routine slot তৈরি করুন। শিক্ষক browser-এ dashboard এবং `/teacher/routines`-এ দিন, subject, period/time, room মিলিয়ে দেখুন।
10. `/admin/attendance/settings`-এ QA class-এর attendance configuration পর্যালোচনা করুন। `/admin/academic/events` বা weekly schedule-এ একটি closed day রেখে ছুটির দিনে save বন্ধ হয় কি না পরীক্ষা করার জন্য পরে ব্যবহার করুন।

### B. শিক্ষক ব্রাউজারে একাডেমিক ডেটা যাচাই

11. Browser B-তে QA teacher হিসেবে লগইন করুন; `/teacher/profile` খুলে Staff পরিচিতি এবং দায়িত্ব/নম্বর অনুমতি দেখুন।
12. `/teacher/dashboard`, `/teacher/classes`, `/teacher/students` এবং `/teacher/classes/[sectionId]` খুলুন। QA assignment, class teacher link, active student, roll ও guardian তথ্য ঠিক section-এ আসছে কি না দেখুন।
13. `/teacher/routines` এবং dashboard-এ আজকের/সাপ্তাহিক routine যাচাই করুন। Admin browser-এ routine-এর subject, day বা time বদলালে teacher page refresh করে পরিবর্তনটি দেখুন।
14. `/teacher/attendance`-এ QA section ও আজকের/অතীত কর্মদিবস বেছে নিন। QA শিক্ষার্থীর status-গুলো (Present/Absent/Late/Leave) পরিবর্তন করে সংরক্ষণ করুন। সাফল্যের toast ও refresh-এর পর saved status মিলিয়ে দেখুন।
15. ভবিষ্যৎ তারিখ এবং বন্ধ/ছুটির দিন নির্বাচন করে save disabled/blocked হয় কি না পরীক্ষা করুন। Admin browser-এ `/admin/attendance/daily` বা `/admin/attendance/reports` থেকে saved attendance মিলিয়ে নিন। SMS integration সক্রিয় না থাকলে SMS delivery নয়—queue/log ফলাফলটিই যাচাই করুন।

### C. পরীক্ষা, নম্বর ও প্রকাশিত ফলাফল যাচাই

16. Admin browser-এ `/admin/examinations`-এ QA পরীক্ষাটি তৈরি করে সঠিক academic year, class, subject, full/pass marks, grading scale এবং marks-entry deadline দিন। `/admin/examinations/routines`-এ পরীক্ষার সময়সূচি যুক্ত করুন।
17. Teacher browser-এ `/teacher/examinations` খুলে পরীক্ষা ও routine দেখুন।
18. `/teacher/marks-entry`-এ নির্ধারিত subject/section নির্বাচন করে QA student-এর নম্বর দিন এবং save করুন। Admin-এর `canEnterMarks` permission বন্ধ বা ভুল subject/section দিয়ে negative case চালালে entry অনুমোদিত না হওয়া উচিত। নম্বর full marks ছাড়ালে validation error-ও পরীক্ষা করুন।
19. Admin browser-এ `/admin/examinations/marks-entry`-এ নম্বর যাচাই করুন; প্রয়োজনে deadline/lock সংক্রান্ত প্রশাসনিক আচরণ পরীক্ষা করুন। এরপর `/admin/results/publication`-এ ফলাফল process করে publish করুন।
20. Teacher browser-এ `/teacher/results` এবং `/teacher/classes/[sectionId]` refresh করে প্রকাশিত GPA/মেধাক্রম/মার্কশিট যাচাই করুন। ফল process/publish না করা পর্যন্ত প্রকাশিত ফলের জায়গায় ফাঁকা/অপ্রাপ্য থাকা স্বাভাবিক।

### D. যোগাযোগ, রিসোর্স এবং live update যাচাই

21. Admin browser-এ `/admin/notices` থেকে শিক্ষক বা সব পোর্টালের উপযোগী QA notice তৈরি/প্রকাশ করুন। Teacher browser-এ dashboard-এর Recent Notice এবং `/teacher/notices`-এ audience/status অনুযায়ী সেটি দেখুন।
22. `/admin/digital-education/resources`-এ শ্রেণি-নির্দিষ্ট resource যোগ করুন। Teacher browser-এ `/teacher/academic-resources` থেকে class/type/search filter করে resource খুলুন। শিক্ষক-ভূমিকার resource add/delete নিয়ন্ত্রণও আলাদা করে পরীক্ষা করুন; কেবল QA resource ব্যবহার করুন।
23. `/teacher/notifications`-এ notification দেখা/পড়া যাচাই করুন। অ্যাডমিনের notice প্রকাশ নিজে থেকেই notification তৈরি করবে—এমন ধরে নেবেন না; `/admin/notifications` এবং সংশ্লিষ্ট domain event থেকে প্রত্যাশিত notification তৈরি হয়েছে কি না যাচাই করুন।
24. Admin browser-এ `/admin/staff`-এ QA teacher-এর একটি নিরীহ পরিচিতি-ফিল্ড পরিবর্তন করে save করুন। Teacher browser-এ `/teacher/profile` ও dashboard refresh করে পরিবর্তনটি এসেছে কি না দেখুন।

## ৫. প্রত্যাশিত ফল ও সমস্যা খুঁজে দেখার তালিকা

| লক্ষণ | অ্যাডমিনে প্রথমে যা যাচাই করবেন |
|---|---|
| শিক্ষক লগইন হচ্ছে কিন্তু সব পেজ ফাঁকা | user-এর `TEACHER` role, portal account, এবং Staff রেকর্ডের সঙ্গে account link; `/admin/staff` |
| Dashboard/classes/attendance-এ section নেই | শিক্ষাবর্ষ active কি না; assignment active এবং section যুক্ত কি না; class-teacher assignment আছে কি না; `/admin/academic/teacher-assignments`, `/admin/academic/class-teachers` |
| Student list/attendance-এ শিক্ষার্থী নেই | enrollment-এর বছর, section এবং `Active` status; `/admin/students/enrollments` |
| Routine নেই বা দিনের chart শূন্য | active year, শিক্ষক-সহ routine slot, slot-এর section/subject, কর্মদিবস ও period; `/admin/academic/class-routines`, `/admin/academic/school-schedule` |
| পরীক্ষায় marks-entry subject নেই | পরীক্ষার class/year, exam subject, teacher assignment-এর section/subject এবং `canEnterMarks`, deadline/lock/result publish status |
| Teacher results ফাঁকা | সব marks save হয়েছে কি না; admin result process ও publish করেছেন কি না; ভুল exam/year/status filter আছে কি না |
| ছুটির দিনের attendance save হচ্ছে না | weekly holiday/academic event বন্ধ দিবস কি না—এটি প্রত্যাশিত block; কেবল QA calendar-এ কর্মদিবস দিয়ে positive test করুন |
| Notice/resource দেখা যাচ্ছে না | notice publish/audience; resource-এর class filter/type; দুই browser-এ সঠিক account/portal এবং refresh |

**পরীক্ষা শেষ হলে:** শুধুমাত্র এই টেস্টে তৈরি QA notice, resource, routine, exam, enrollment ও test records সরান/নিষ্ক্রিয় করুন—আগে থেকে থাকা বা production ডেটা নয়।

## ৬. পেজ ও বাস্তবায়নের রেফারেন্স

- Teacher navigation ও route list: `src/components/layout/portal/portal-nav.data.ts`
- Teacher page implementation: `src/features/teacher/components/`
- Admin-এর academic setup/data flow: `docs/academic-routine-data-flow.md`
- Admin digital-education resource page: `app/admin/digital-education/resources/page.tsx`
