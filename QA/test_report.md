# Final QA Test Report — Network Latency Checker

## 1. Project Information
- **Project:** Network Latency Checker
- **Testing Role:** QA Intern
- **Tester:** Padma Aangmu Lama
- **Testing Period:** 16-17 December 2026
- **Application Version:** main, commit eff6a37

## 2. Testing Summary
- Total Test Cases: 28
- Passed: 27
- Failed: 1 (TC-008)
- Blocked: 0
- Not Executed: 0

## 3. Testing Activities

| Testing Type | Test Cases | Passed | Failed |
|---|---|---|---|
| Functional Testing | TC-001 to TC-005 | 5 | 0 |
| API Testing | TC-006 to TC-008, TC-023 to TC-025 | 5 | 1 |
| Edge Case Testing | TC-009 to TC-013 | 5 | 0 |
| Unit Testing | TC-014 to TC-020 | 7 | 0 |
| Usability Testing | TC-021 | 1 | 0 |
| Compatibility Testing | TC-022 | 1 | 0 |
| Configuration and Network Testing | TC-026 to TC-028 | 3 | 0 |

All 27 automated unit tests passed, including one added by QA for packet loss.

## 4. Acceptance Criteria

| Requirement | Result |
|---|---|
| Adding a server through JSON requires no code changes | Pass (TC-026) |
| Unreachable servers do not crash the application | Pass (TC-009, TC-010) |
| Unreachable servers are ranked last | Pass (TC-009) |
| The same server is picked as nearest across repeated runs | Pass (TC-004, 5 out of 5 runs with simulated delays) |
| Statistics unit tests pass | Pass (TC-014 to TC-020) |

## 5. Defect Summary
- Critical Bugs: 0
- High Bugs: 1
- Medium Bugs: 0
- Low Bugs: 1

| Bug | Title | Severity | Status |
|---|---|---|---|
| BUG-001 | One server with an invalid URL stops the whole server list from loading | High | Open |
| BUG-002 | Server names are hidden when the results table is scrolled sideways on mobile | Low | Open |

## 6. Major Findings
- The main features work: server list, latency measurement, ranking, nearest server and re-run.
- Offline, slow and missing servers are handled without crashing.
- BUG-001 breaks the requirement that malformed entries are skipped. One wrong URL in servers.json hides all valid servers.
- The README has setup steps for the backend but not for the frontend, including the VITE_API_BASE_URL setting in frontend/.env.

## 7. Retesting Results
No fixes have been retested yet. BUG-001 and BUG-002 will be retested after the developers fix them.

## 8. Test Environment
- Operating System: Windows
- Browsers: Google Chrome, Mozilla Firefox, Microsoft Edge, Brave
- Tools: Postman, Vitest, Chrome DevTools
- Servers: local Django servers on ports 8000 to 8003

## 9. Known Limitations
- All servers ran on one computer, so the results do not show real distances between countries.
- Without simulated delays, the nearest server can change between runs because the local servers have almost the same speed.
- Safari was not tested because it is not available on Windows.
- Mobile testing used the Chrome DevTools phone view, not a real phone.
- Adding a custom server from the UI (stretch goal) was covered by unit tests only, not by manual testing.

## 10. Final Conclusion
All five acceptance criteria passed and the application is ready for demonstration. BUG-001 should be fixed and retested before release.

## 11. Attachments
- Test cases: QA/test_cases.md
- Bug reports: QA/bug_report.md
- Screenshots: QA/screenshots