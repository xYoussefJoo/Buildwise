# Signup, course choice, and browser verification

The installed global Playwright CLI can drive a named browser session and execute JavaScript callbacks with `playwright-cli -s=bw15 run-code --filename <file>`. It requires access to the Playwright browser profile under the user AppData directory.

Run the integrated fresh-account journey with:

```powershell
powershell -NoProfile -File tools/browser-qa/run-bw15.ps1
```

The runner automatically skips occupied and Windows-excluded TCP ports, chooses free isolated ports (starting near 5188 for the API and 3188 for Web), creates a fresh SQLite database under the OS temporary directory, explicitly clears inherited invite, test-link, and staff-roster fixture variables for the child API process, and creates two unique synthetic password accounts through the public signup flow. It does not create or read a test-link sink. It launches the API via `dotnet exec <Buildwise.Api.dll>` and Next.js directly via `node <next-cli>` with hidden windows, configures Playwright CLI output and profile directories inside the temporary run folder, waits for API and web readiness, and stops only the exact child PIDs it started and owns (never killing unrelated processes by port or touching the user's database). Screenshots and sanitized service logs are stored under the reported temporary run directory. Passwords are generated in the browser run and are not stored in the repository or screenshots.

The journey covers guest redirection, signup, safe profile/cookie responses, duplicate and invalid credentials, immediate Courses access without placement or consent, first lesson completion, switching between both courses, lesson progress after reload and logout/login, inline preferences when starting the first challenge, owner denial to the second learner, a separately opened module deep link, draft recovery and stale-tab conflicts, idempotent submission replay, responsive viewports, keyboard navigation with visible focus, and console errors. Screenshots include sign-in, signup, Courses, lesson, legacy course, and mobile review views. Performance output includes cold and five-sample warm timings and response bytes for `/`, `/sign-in`, `/sign-up`, and authenticated `/app/roadmap`, five warm catalog/module API samples, duplicate paths, journey response bytes, and layout shift.

For the production browser journey, build the API in Release configuration and build the Web app first, then run:

```powershell
dotnet build app/src/Api/Buildwise.Api.csproj -c Release --no-restore --nologo
npm --prefix app/src/Web run build
powershell -NoProfile -File tools/browser-qa/run-bw15.ps1 -Production
```

`-Production` launches the already built Release API assembly and uses `npm run start`; it does not build either project. Set `BUILDWISE_WEB_ORIGIN` to the exact local Web origin for browser-origin checks; the runner sets it to `http://127.0.0.1:3188`. The journey records signup-to-Courses, course-selection-to-lesson, and direct-route timings, API request timings, response counts and bytes, duplicate request paths, layout-shift delta, viewport overflow, and browser errors. It never sets `BUILDWISE_TEST_INVITES`, `BUILDWISE_TEST_LINK_SINK`, or `BUILDWISE_ENABLE_TEST_LINKS`.
