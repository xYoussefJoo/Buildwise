# Founding cohort sign-up form

Build this as a Google Form. Each `###` is one question; the code name in backticks becomes the column name in the scores workbook (`Members` sheet). Question text is in English with an Arabic line under it.

## Form intro (paste at the top)

> **Buildwise founding cohort.** 9 weeks of practice on the judgment behind the code: system design, choosing the database and tools, troubleshooting, and learning from your mistakes.
> - **Dates:** placement on 2027-01-04, then weekly from 2027-01-11 to 2027-03-07. Weeks 5–8 fall during Ramadan and are lighter (2–3 hours).
> - **Time:** about 3–4 hours a week, plus an optional live call on Saturdays.
> - **Language:** calls and chat in Arabic; materials in English.
> - **Price:** the cohort is free. At the end you'll be offered early access to the app.
> - **Missing weeks:** if you miss two weeks in a row, we'll check in once, then move you to "audit" (you can still watch, but you won't be scored).
>
> البرنامج مجاني. لو غبت أسبوعين ورا بعض، هنكلمك مرة، وبعدها هتتحول لـ "audit" (تتابع من غير تقييم).

## Questions

### `name`
Full name. / الاسم بالكامل. *(Required, short answer)*

### `email`
Email. We'll send the GitHub invite here. / الإيميل. *(Required, email)*

### `phone_instapay`
Phone number (WhatsApp). Optional; only used if you buy early access at the end. / رقم الموبايل (اختياري). *(Optional, short answer)*

### `angle`
Which describes you best right now? / إيه اللي بيوصفك دلوقتي؟ *(Required, one choice)*
- A: I have a developer job / شغال مطور
- B: I'm looking for a developer job / بدوّر على شغل

### `years`
Years of professional (or serious project) experience. / عدد سنين الخبرة. *(Required, number 0–10)*

### `can_build_small_web_app`
Can you build a small web app on your own (a few pages, a database, deployed)? / تقدر تبني web app صغير لوحدك؟ *(Required, Yes / No)*
If "No", show: "This cohort assumes you can already code. We'll let you know about beginner options."

### `track`
Which track do you want for the code exercises? / تحب تتمرن بأنهي track؟ *(Required, one choice)*
- TypeScript
- .NET

"TypeScript" means TypeScript / Node (Express, React). ".NET" means C# / .NET (ASP.NET Core). Keep the option text exactly as written: it's copied into the scores workbook.

The design, data and tools weeks are the same for everyone; only the code exercises (Daily Diffs, the incident drill, placement) differ by track. If your stack is something else, pick the one closer to it.
أسابيع التصميم والداتابيز واحدة للكل، الفرق بس في تمارين الكود. لو بتشتغل بلغة تانية، اختار الأقرب ليها.

### `stack`
Which language and framework do you work in most? / بتشتغل بأنهي لغة و framework أكتر؟ *(Required, one choice + "Other")*
- TypeScript / JavaScript (Node, React…)
- C# / .NET
- Python (Django, FastAPI…)
- Java / Kotlin (Spring…)
- PHP (Laravel…)
- Other: ___

### `goal`
What do you want to be able to do after these 9 weeks? / عايز تبقى قادر تعمل إيه بعد 9 أسابيع؟ *(Required, paragraph)*

### `commit_3_4h`
Can you commit about 3–4 hours a week from 2027-01-04 to 2027-03-07 (2–3 hours during Ramadan)? / تقدر تلتزم بـ 3–4 ساعات في الأسبوع؟ *(Required, Yes / No)*

### `heard_from`
Where did you hear about Buildwise? / عرفت Buildwise منين؟ *(Optional, one choice + "Other")*
- A friend or colleague
- LinkedIn
- A Facebook group
- A Discord server
- A meetup (EgyptJS, Cairo Software Architects, .NET…)
- A university club (GDG on Campus…)
- Other: ___

### `consent_reuse`
I agree that my anonymised submissions and mistake logs may be reused as Buildwise content.
بوافق إن حلولي وسجل أخطائي يتستخدموا من غير اسمي كمحتوى لـ Buildwise.
*(Required; must be checked to join)*

### `consent_named`
I agree to be featured by name as a "best submission".
بوافق إن اسمي يتذكر لو حلي اتختار كأفضل حل.
*(Optional, Yes / No)*

### `consent_claude`
I agree that my work may be sent to Claude, anonymised, for a first-pass score. If I decline, a person scores it by hand.
بوافق إن شغلي يتبعت لـ Claude من غير اسمي عشان يدي تقييم مبدئي. لو رفضت، حد هيقيّمه بإيده.
*(Optional, Yes / No)*

## Form footer

> Call recordings stay inside the group and are deleted after the cohort.
> تسجيلات المكالمات بتفضل جوه الجروب وبتتمسح بعد ما الدفعة تخلص.
