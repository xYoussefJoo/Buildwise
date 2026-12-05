# Dev Workshop: desk research (2026-12-05)

**Idea tested:** "Daily Diff", a 15–20 minute daily drill. Each day the learner gets a realistic 100–200 line AI-written PR with 1–3 planted defects, explains them, fixes them, proves the fix with a test, and gets a score. It is aimed at junior TS/React/Node developers.
**Method:** web research only (survey report pages, company blogs and pricing pages, Hacker News via the Algolia API, dev.to via its API). Every HN and dev.to quote in `quotes.csv` was checked word-for-word against the source text through the APIs. Company-blog quotes were checked against the page HTML.
**Files:** `quotes.csv` (70 rows), `competitors.csv` (20 rows), this report.

---

## What the evidence says

1. **Strong: juniors use AI the most, so they are exposed the most.** In the Stack Overflow 2025 survey, 55.5% of early-career developers (1–5 years) use AI daily, against 47.1% of all respondents. GitHub reports "nearly 80% of new developers on GitHub use Copilot in their first week" (Octoverse 2025).
2. **Strong: developers distrust AI output, and checking it costs real time.** In SO 2025, 46% distrust AI accuracy and 33% trust it. 66% cite "almost right, but not quite" and 45.2% say debugging AI code takes more time. In SO 2026, only 6.6% would trust AI for important decisions. DORA 2025: 30% have little or no trust in AI-generated code. Code-level studies agree: CodeRabbit found 1.7× more issues per AI-co-authored PR, and Veracode found security flaws in 45% of AI code-generation tests.
3. **Medium-Strong: there is measured evidence that AI slows skill formation, and the biggest gap is in debugging.** In Anthropic's RCT (Jan 2026, 52 mostly junior engineers), the AI group scored 50% against 67% for the control group, and the largest gap was on debugging questions. Self-reports point the same way (SO 2025: 20% feel less confident in their own problem-solving; SO 2026: 17% avoid AI over "losing job skills"). However, most of the voice-of-customer quotes come from **seniors describing juniors**. First-person junior complaints exist but are fewer (about 11 of 70 rows).
4. **Strong: hiring is moving toward "review and fix AI-written code".** First-party statements say so: Canva (Jun 2025) replaced its CS-fundamentals screen with an AI-assisted round that checks whether candidates can "identify and fix issues in AI-generated code". Sierra (Apr 2026) gives candidates "a draft PR from a colleague… review and improve it". Jane Street (Nov 2026) puts more weight on "verifying the quality, structure, and intention of code". HackerRank (Oct 2025) and CodeSignal (Nov 2025) now ship scored code-review assessments. Google is reported to be piloting a code-comprehension round with planted flaws for L3/L4 roles (May 2026); this is from secondary sources only.
5. **Weak (and partly negative): willingness to pay for developer practice is under pressure.** Codecrafters paused new content in May 2026 because "people love it" never became "people pay for it". Independent web-dev educators report revenue down 50% or more, some to zero. Boot.dev is still growing, but only by "low double digit percent". Employer learning budgets exist but are hard to unlock and tend to go to incumbent catalogs.
6. **Partial competition, crowded at the free and indie end.** SharpSkill (daily review challenge, "AI writes your code. We teach you to understand it."), AI Crimes (spot the bug an AI wrote), Code Review Lab, Debugit, and open-source drill sets already exist. In enterprise, Secure Code Warrior sells "AI Challenges" for reviewing AI code. No product found combines full PR-sized diffs, fix plus test proof, and a caught/missed/false-alarm/time score for TS full-stack. The indie launches got almost no traction (1–5 HN points each).
7. **Medium: the junior market is shrinking.** In SignalFire 2025, new grads make up 7% of Big Tech hires and under 6% of startup hires, with Big Tech new-grad hiring down over 50% from 2019. Bootcamp enrollment and operators have contracted as well. Pain per junior is high, but there are fewer employed juniors and fewer bootcamp cohorts to sell to.
8. **Medium: there is real disconfirming evidence.** Field experiments covering 4,867 developers found Copilot raised completed tasks by about 26%, with the largest gains for less-experienced developers. Many developers say AI is an excellent tutor, and that "juniors have always struggled".

---

## 1. PAIN: do juniors ship AI code they don't understand or miss AI bugs?

**Figures**
- In the Anthropic RCT (2026-01-29), the AI-assisted learners scored 17 points lower on a comprehension quiz (50% vs 67%) "with the largest gap in debugging". The authors warn that "productivity benefits may come at the cost of skills necessary to validate AI-written code if junior engineers' skill development has been stunted by using AI." https://www.anthropic.com/research/AI-assistance-coding-skills
- SO 2025: 20% say AI made them less confident in their own problem-solving. https://survey.stackoverflow.co/2025/ai
- SO 2026: 17% of those who avoid AI cite "concern over losing job skills". https://survey.stackoverflow.co/2026/ai
- JetBrains Dev Ecosystem 2025 (24,534 respondents) listed "negative effect on coding and development skills" as a top concern for 11%, behind code quality (23%) and the AI's limited understanding of complex code (18%). These figures come from InfoWorld, 2025-10-22, because the JetBrains blog returned 403: https://www.infoworld.com/article/4077352/85-of-developers-use-ai-regularly-jetbrains-survey.html
- Amazon: the FT (via HN, 2026-03-10) reported a roughly 6-hour outage tied to an erroneous deployment, followed by senior sign-off on AI-assisted changes. The policy detail is unverified (FT is paywalled, and an HN commenter said the meeting was routine). https://news.ycombinator.com/item?id=47323017

**How people phrase it.** The recurring phrases are "black box", "can't explain", "the AI suggested it, it worked", "plug my feedback into an LLM", "solution seekers, not problem solvers", "learned very little", and "too much code to review".

**Best quotes**
- Junior, under 1 year: "now I'm in this LLM loop where everyone is expected to use AI, yet it gives me nothing in terms of real experience, and people don't want to teach anyone anymore." https://news.ycombinator.com/item?id=50210502 (2026-10-23)
- Junior TS/React developer, 7 months, Vietnam: "I wasn't building with AI as a tool; I was letting AI build while I watched. The code was a black box…" https://dev.to/mahou_anisphia/when-ai-makes-you-forget-how-to-code-5cii (2025-12-26)
- Engineer on a new-grad teammate: "author a PR with 400 lines of code in just one afternoon. The changes were clean, all tests were passing… Then all of a sudden production had a memory leak." https://dev.to/adioof/the-ai-native-junior-cant-debug-and-were-pretending-thats-fine-4f8j (2026-08-09)
- Reviewer: "I spend way too much time explaining AI generated code to the developer who "wrote" it." https://news.ycombinator.com/item?id=47888494 (2026-04-24)

**How common?** The topic is constant on HN. For example, "Am I getting old, or is working with AI juniors becoming a nightmare?" (49 comments) and "AI is making junior devs useless" both drew long threads. A dev.to author notes "four near-identical posts" on skill atrophy in Mar–May 2026. Desk research cannot measure prevalence within the segment. Reddit (r/cscareerquestions, r/ExperiencedDevs), where most junior first-person posts live, could not be accessed.

## 2. MARKET SIGNAL: surveys

| Source (date) | Usage | Trust / friction |
|---|---|---|
| SO 2024 (https://survey.stackoverflow.co/2024/ai) | 76% using or planning; 62% using | 43% trust accuracy; 45% of pros say AI is bad at complex tasks |
| SO 2025 (https://survey.stackoverflow.co/2025/ai) | 84% using or planning; 50.6% of pros daily; **55.5% of early-career devs daily** | 46% distrust vs 33% trust; 66% "almost right, but not quite"; **45.2% "debugging AI-generated code is more time-consuming"** |
| SO 2026, >30k respondents, pub. 2026-10-06 (https://survey.stackoverflow.co/2026/ai, press: https://stackoverflow.co/company/press/archive/stack-overflow-annual-developer-survey-ai-trust-conditional/) | 73% use AI daily; 31% of daily users spend 4+ h/day | 48% trust AI only "when they can easily validate"; **6.6%** trust it for important decisions; 64% use AI for debugging/refactoring |
| DORA 2025, ~5,000 respondents, 2025-09-24 (https://cloud.google.com/blog/products/ai-machine-learning/announcing-the-2025-dora-report) | 90% use AI at work; >80% feel more productive | **30% little or no trust** in AI code; AI adoption "continue[s] to have a negative relationship with software delivery stability" |
| GitHub Octoverse 2025, 2025-10-28 (https://blog.github.com/news-insights/octoverse/octoverse-a-new-developer-joins-github-every-second-as-ai-leads-typescript-to-1/) | ~80% of new devs use Copilot in week one; **TypeScript is the #1 language** (Aug 2025) | 72.6% of Copilot code-review users say it improved their effectiveness |
| JetBrains 2025 (see above) / 2026 (28,945 respondents; blog 403, https://blog.jetbrains.com/research/2026/11/state-of-developer-ecosystem-2026/) | 85% regular use (2025); in 2026 "more than half of employed developers use AI agents in over 60% of their tasks" (via daily.dev summary) | code quality is the top concern (23%, 2025) |
| METR RCT, 2025-07-10 (https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/) | 16 experienced OSS devs | 19% slower with AI, but they believed they were 20% faster |

Code-level studies: CodeRabbit (Dec 2025) found 10.83 issues per AI-co-authored PR against 6.45 for human-only PRs. Logic and correctness issues were +75%, and excessive I/O about 8× more common (https://www.coderabbit.ai/blog/state-of-ai-vs-human-code-generation-report). Veracode 2025 found security flaws in 45% of AI code-generation tests, with XSS failures in 86% of cases (https://www.veracode.com/resources/analyst-reports/2025-genai-code-security-report/). These failure categories (logic, security, perf/N+1, error handling) match the Daily Diff's planned defect types.

## 3. HIRING SIGNAL: interview changes (first-party where possible)

- **Canva** (blog, 2025-06-11): AI-Assisted Coding replaced the CS Fundamentals screen for BE/FE/ML roles. Graders ask "Can they identify and fix issues in AI-generated code?" Weak candidates "lacked the judgment to… identify when its suggestions were suboptimal." https://www.canva.dev/blog/engineering/yes-you-can-use-ai-in-our-interviews/
- **Sierra** (blog, 2026-04-22): removed coding and algorithm interviews. Candidates get "a draft PR from a colleague… Their job is to review and improve it." https://sierra.ai/blog/the-ai-native-interview
- **Jane Street** (blog, 2026-11-02): "less code-writing… focusing on… verifying the quality, structure, and intention of code". Most rounds remain without LLMs. https://blog.janestreet.com/software-engineering-interviews-are-changing-a-little/
- **Shopify** (Farhan Thawar, Pragmatic Engineer, 2025-07-02): "look at the code and say, oh yeah, there's a line that's wrong." https://newsletter.pragmaticengineer.com/p/how-ai-is-changing-software-engineering
- **HackerRank** (release notes, Oct 2025): auto-scored Code Review questions, because "reviewing AI-generated code is becoming a critical skill". https://www.hackerrank.com/release/oct-2025 . **CodeSignal** launched a Code Review Assessment in Nov 2025 and agentic assessments in Apr 2026 (support page 403; per search results https://support.codesignal.com/hc/en-us/articles/36742200714007-Product-Updates-November-2025).
- **Coinbase** published "Interviewing Engineers in the AI Era" (repo-based debug and review questions, per search snippet). The page returned 403, so it is unverified. https://www.coinbase.com/blog/interviewing-engineers-in-the-ai-era-lessons-from-a-year-of-rebuilding
- **Meta** AI-enabled coding round (Oct 2025) and **Google** code-comprehension pilot for L3/L4 with Gemini and planted flaws (May 2026, VP Recruiting Brian Ong quoted). Both are **secondary sources only**. The Meta careers prep page did not mention the round when fetched.
- **Counter-signal:** Anthropic's candidate guidance (2025-07-10) says live interviews are "all you–no AI assistance unless we indicate otherwise." https://www.anthropic.com/candidate-ai-guidance . Unaided rounds still exist almost everywhere alongside the new ones.

What this means for positioning: "interview prep for the AI-assisted / code-review round" ties the product to getting hired, which is the most reliable thing developers pay for (see Q4).

## 4. WILLINGNESS TO PAY

- **Price anchors** (see `competitors.csv`): LeetCode $35/mo or $159/yr. Codecademy Pro $19.99/mo. Boot.dev $59/mo or $399/yr. Frontend Masters/Master.dev $39/mo, or teams at $24.50/seat/mo. HTB Academy $30–95/mo. Educative about $59/mo or $149–199/yr. The planned $15/mo individual price sits at the low end. The planned $30/seat team price is above Frontend Masters' team rate.
- **Strong negative signal:** Codecrafters (YC S22) paused new challenges on 2026-05-22: "the gap between "people love it" and "people pay for it at the scale a startup needs" has turned out to be one we couldn't close." https://codecrafters.io/blog/pausing-new-challenges . In "The death of web development education" (2026-09-14), Axel Rauschmayer says his book income went from a living "(2024) to zero (2026)". Josh Comeau: "Revenue down 50%+… People switching to LLMs." https://molily.de/web-dev-education/
- **Survivor signal:** Boot.dev's founder reports 2026 revenue up "low double digit percent" (vs nearly 2× in 2025) and credits "high quality human content". https://news.ycombinator.com/item?id=49927638
- **Who pays:** developers pay themselves when the purchase is tied to getting a job ("leetcode premium was worth it!", https://news.ycombinator.com/item?id=43696711). Employer budgets exist but are gatekept: "promptly denied citing I should use our Udemy subscription" (https://news.ycombinator.com/item?id=40029575); "hard to justify" a team Codecrafters plan even with a champion (https://news.ycombinator.com/item?id=48247114); budgets "won't even cover a single conference" (https://news.ycombinator.com/item?id=50703024). Codecrafters tells users to expense it from "AI budget", which suggests where team money now sits.
- **Substitution risk:** a developer can tell Claude Code to generate exercises and grade them. "It worked surprisingly well." https://news.ycombinator.com/item?id=48246233
- **Bootcamps:** 2U, Turing School and others closed between 2023 and 2025, and enrollment is reportedly down about 30% (secondary: https://scrimbaguide.tech/blog/coding-bootcamps-closing-2026/). Per-cohort deals would be selling into a shrinking channel.

## 5. COMPETITORS

| Name | Price (ind / team) | Core job | AI tutor | Trains review/debug | Gap vs Daily Diff |
|---|---|---|---|---|---|
| SharpSkill daily (sharpskill.dev/en/daily) | daily free; paid plans (page 404) | daily snippet review, 20+ stacks | ? | **Yes** | snippets, no fix+test, no measured score seen |
| AI Crimes (solveaicrimes.com) | free; paid semantic judging | spot the bug in AI-written code, TS included | partial (Claude judges) | **Yes** | snippets; 1 HN point |
| Code Review Lab | freemium; team plan (prices not shown) | secure code review (372 challenges) | no | Yes (security) | security only, no AI-PR framing |
| Debugit / You Broke Prod | free / ? | JS fix-to-pass / incident game | no | Yes (debug) | tiny; no review step |
| ai-bug-hunt, CodeSight (GitHub) | free OSS | planted-defect drills in AI code; Claude-graded review | CodeSight yes | Yes | shows the mechanic is easy to copy |
| Secure Code Warrior | quote-only | enterprise secure coding, incl. "AI Challenges" | ? | Yes (security, AI code) | enterprise compliance, not a daily habit for juniors |
| CodeSignal / HackerRank | Cosmo+ $24.99/mo; employer quotes | assessments incl. **code review** | Cosmo | assessment, not training | could add practice cheaply |
| LeetCode | $35/mo, $159/yr | algorithms, interview prep | ? | No | owns the daily habit and interview budget |
| Exercism | free (Insiders from $10/mo) | language fluency + mentoring | yes (Insiders) | you get reviewed, you don't review | — |
| Codecrafters | ~$19/mo (hidden) | build-your-own-X | no | No | paused new content |
| Boot.dev | $59/mo, $399/yr | backend curriculum | yes ("Boots") | No | beginners |
| Frontend Masters / Master.dev | $39/mo, $390/yr; team $24.50/seat/mo | video courses | no | No | passive |
| Educative | ~$59/mo; ~$149–199/yr | courses + AI mock interviews | yes | partial | no review drills |
| Codecademy | Plus $14.99, Pro $19.99/mo | beginner courses | yes | No | beginners |
| HTB Academy / PortSwigger WSA | $30–95/mo / free | offensive security labs (WSA has 7 LLM-attack labs) | ? / no | No (exploit, not review) | sets the bar for "security hole" defects |

**Is there a direct competitor? Partial.** Several products already sell or give away "spot the bug in AI-written code", and one of them does it daily: SharpSkill (https://sharpskill.dev/en/daily), AI Crimes (https://solveaicrimes.com), Code Review Lab (https://www.codereviewlab.com/), and Secure Code Warrior AI Challenges for enterprise security. None found does the full loop: a 100–200 line PR, explaining in plain words, fixing it, proving the fix with a test, and getting a caught/missed/false-alarm/time score, with TS full-stack defect types (N+1, races, a11y, fake tests). The gap is real but narrow, and easy to copy. The low traction of the indie launches suggests "spot the bug" alone does not pull users.

## Disconfirming evidence

- **Juniors gain the most from AI:** Cui, Demirer et al. ran three field RCTs with 4,867 developers and found +26.08% completed tasks, "significantly larger" for less experienced developers (Management Science, 2026). https://www.mertdemirer.com/Papers/Demirer_AI_productivity.pdf
- **"Juniors always struggled":** "in my 20 years of experience—junior devs have always struggled to code well… It's not a new problem." https://dev.to/thatsoftwaredude/its-not-ai-junior-developers-have-always-struggled-to-code-26gc (2025-03-03). Also "Stack overflow is making junior devs useless" was said before (https://news.ycombinator.com/item?id=47207489).
- **AI as tutor:** "AI is an incredible teaching tool" (https://news.ycombinator.com/item?id=47207425). "These tools actually make me more interested in CS fundamentals" (https://news.ycombinator.com/item?id=47394495). A junior: "I find the instantaneous thinking easier now" (https://news.ycombinator.com/item?id=48812892).
- **Juniors can be the better AI reviewers:** a senior's AI bugs "were caught by the two most junior people on the team" (https://dev.to/rudratosh/i-let-ai-write-my-code-for-a-month-the-junior-devs-caught-what-it-broke-i-didnt-be2). This cuts both ways: the skill is trainable, but "juniors can't review" is not universal.
- **Motivation, not tooling:** "maybe they were never going to be good developers in the first place even without AI" (https://news.ycombinator.com/item?id=43075441). The juniors who most need the drill may be the least likely to practise daily.
- **The pain may sit with seniors and orgs, not juniors:** much of the voice of customer comes from overloaded reviewers. They might buy an AI review bot (CodeRabbit, Copilot review) rather than training.
- **Market and WTP headwinds:** Codecrafters paused, educator revenue is collapsing, bootcamps are closing, and new-grad hiring is down (https://www.signalfire.com/blog/signalfire-state-of-talent-report-2025).
- **Models keep improving.** The planted-defect content has to stay realistic as AI output changes. Several HN posts report that newer models fix bugs better than they do.

## What desk research cannot answer

- Whether **this segment** (0–3 yr TS/React/Node, employed) will pay $15/mo out of pocket, and whether their managers would pay $30/seat. No public data separates them.
- Whether juniors will **come back daily** to a 15–20 minute review drill. No retention data was found for comparable products. Their low HN traction is a warning, not proof.
- Whether juniors feel the pain themselves or only seniors do. Reddit, where most junior first-person posts live, could not be accessed, and HN skews senior.
- Whether a measured score (caught / missed / false alarms / time) motivates people or feels like an exam. Whether managers would use it as a team metric.
- Whether employers would take the score as a hiring signal, and whether bootcamps (a shrinking channel) have budget per cohort.
- How realistic the planted defects must be before experienced developers respect them.

## Sharpened interview questions

1. "Tell me about the last time a reviewer or an incident caught something in code an AI wrote for you. What was it, and what happened next?" This checks that the pain is first-person and recent, not opinion.
2. "When you get a 150-line AI diff today, what do you actually do before you commit? Walk me through yesterday." This gives a baseline of review behaviour and shows whether 15 minutes fits the day.
3. "Have you had, or are you preparing for, an interview round where you review or fix AI-generated code (like Canva's, Meta's or Google's)? How did you prepare?" This tests whether the hiring hook is real for them.
4. "What learning or practice products have you paid for in the last 12 months, with whose money, and what made you cancel?" Anchor on behaviour: LeetCode, Boot.dev, Frontend Masters, Codecrafters.
5. "If your manager had to approve this from a learning budget, what would they need to see? What do they already pay for (Udemy, Pluralsight, Secure Code Warrior)?" This maps the team buyer and the incumbent to displace.
6. "Why wouldn't you just ask Claude to generate buggy PRs for you to review?" This tests the DIY substitute and whether curated, scored content is worth paying for.
7. "Here is a sample Daily Diff (show one). Do it now." Measure the time taken, what they caught, and whether they would want tomorrow's. This tests engagement and the scoring format directly.
8. For leads: "How much reviewer time per week goes into explaining or redoing juniors' AI-written PRs? Would a measured improvement in junior catch rate change what you'd pay for?" This tests team ROI.

## Pages that could not be accessed or verified

Reddit (blocked for this tool, both search and fetch). The JetBrains blog (403; 2025 figures taken from InfoWorld). The LeetCode subscribe page (403; price from third parties). The Coinbase interview blog (403). The CodeSignal support page (403). Ars Technica (blocked) and the FT (paywalled) for the Amazon story. The HTB Academy pricing page (404). The SharpSkill pricing page (404). Code Review Lab pricing (did not render). The Frontend Masters/Master.dev join page (timed out). The Educative pricing page (no prices in page text). The Meta prep page did not mention the AI round. Google's pilot is from secondary sources only. Boot.dev's pricing page showed EGP prices for our region; USD prices come from third parties. X/LinkedIn were not searched directly.

## Sources

Surveys and studies
- Stack Overflow Developer Survey 2024 AI: https://survey.stackoverflow.co/2024/ai
- Stack Overflow Developer Survey 2025 AI: https://survey.stackoverflow.co/2025/ai ; learning: https://survey.stackoverflow.co/2025/developers
- Stack Overflow Developer Survey 2026 AI: https://survey.stackoverflow.co/2026/ai ; press release (2026-10-06): https://stackoverflow.co/company/press/archive/stack-overflow-annual-developer-survey-ai-trust-conditional/
- DORA 2025 announcement (2025-09-24): https://cloud.google.com/blog/products/ai-machine-learning/announcing-the-2025-dora-report
- GitHub Octoverse 2025 (2025-10-28): https://blog.github.com/news-insights/octoverse/octoverse-a-new-developer-joins-github-every-second-as-ai-leads-typescript-to-1/
- JetBrains Dev Ecosystem 2025 via InfoWorld (2025-10-22): https://www.infoworld.com/article/4077352/85-of-developers-use-ai-regularly-jetbrains-survey.html ; 2026 summary: https://daily.dev/posts/state-of-developer-ecosystem-2026-key-findings-g6nmtabou
- Anthropic, AI assistance and coding skills (2026-01-29): https://www.anthropic.com/research/AI-assistance-coding-skills
- METR (2025-07-10): https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/
- CodeRabbit AI vs human code (Dec 2025): https://www.coderabbit.ai/blog/state-of-ai-vs-human-code-generation-report
- Veracode 2025 GenAI Code Security: https://www.veracode.com/resources/analyst-reports/2025-genai-code-security-report/
- Cui, Demirer et al., field experiments: https://www.mertdemirer.com/Papers/Demirer_AI_productivity.pdf
- SignalFire State of Tech Talent 2025: https://www.signalfire.com/blog/signalfire-state-of-talent-report-2025
- Microsoft Research/CMU, GenAI and critical thinking (CHI 2025): https://www.microsoft.com/en-us/research/publication/the-impact-of-generative-ai-on-critical-thinking-self-reported-reductions-in-cognitive-effort-and-confidence-effects-from-a-survey-of-knowledge-workers/

Hiring
- Canva (2025-06-11): https://www.canva.dev/blog/engineering/yes-you-can-use-ai-in-our-interviews/
- Sierra (2026-04-22): https://sierra.ai/blog/the-ai-native-interview
- Jane Street (2026-11-02): https://blog.janestreet.com/software-engineering-interviews-are-changing-a-little/
- Shopify / Pragmatic Engineer (2025-07-02): https://newsletter.pragmaticengineer.com/p/how-ai-is-changing-software-engineering
- HackerRank Oct 2025 release: https://www.hackerrank.com/release/oct-2025
- CodeSignal Nov 2025 updates (not opened, 403): https://support.codesignal.com/hc/en-us/articles/36742200714007-Product-Updates-November-2025
- Anthropic candidate AI guidance (2025-07-10): https://www.anthropic.com/candidate-ai-guidance
- Meta AI-enabled round (secondary): https://www.hellointerview.com/blog/meta-ai-enabled-coding ; Google pilot (secondary): https://customcareer.miami.edu/blog/2026/05/14/googles-ai-assisted-coding-interview-2026-guide/

Willingness to pay and market
- Codecrafters pause (2026-05-22): https://codecrafters.io/blog/pausing-new-challenges ; HN thread: https://news.ycombinator.com/item?id=48245728
- The death of web development education (2026-09-14): https://molily.de/web-dev-education/ ; HN: https://news.ycombinator.com/item?id=49927100
- Bootcamp closures (secondary): https://scrimbaguide.tech/blog/coding-bootcamps-closing-2026/

Competitors: all URLs in `competitors.csv` (checked 2026-12-05).
Voice of customer: all 70 URLs in `quotes.csv`. Key threads: https://news.ycombinator.com/item?id=50210502 , https://news.ycombinator.com/item?id=47888068 , https://news.ycombinator.com/item?id=47206663 , https://news.ycombinator.com/item?id=43074852 , https://news.ycombinator.com/item?id=47394291 , https://news.ycombinator.com/item?id=47323017
