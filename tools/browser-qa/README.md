# BW-015 browser verification

The installed global Playwright CLI can drive a named browser session and execute JavaScript callbacks with `playwright-cli -s=bw15 run-code --filename <file>`. It requires access to the Playwright browser profile under the user AppData directory.

Run the integrated journey script with:

```powershell
powershell -NoProfile -File tools/browser-qa/run-bw15.ps1
```

The runner refuses to use occupied ports 3000 or 5080, creates a fresh SQLite database under the OS temporary directory, uses synthetic invited accounts, waits for API and web readiness by polling requests, and stops its child processes on exit. It stores screenshots and sanitized logs under the reported temporary run directory. The synthetic sign-in token is removed in the cleanup step.
