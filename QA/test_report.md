# Final QA Test Report — Network Latency Checker

## 1. Project Information
- **Project:** Network Latency Checker
- **Testing Role:** QA Intern
- **Tester:** Padma Aangmu Lama
- **Testing Period:** 16-17 December 2026

| Round | What was tested | Version |
|---|---|---|
| Round 1 | Full application | main, commit eff6a37 |
| Round 1 retest | Fixes for BUG-001 and BUG-002 | main, commit edd5527 |
| Round 2 | New server-side probe API (pull request #10) | commit 11884b3 |

## 2. Testing Summary

| | Round 1 (after retest) | Round 2 | Total |
|---|---|---|---|
| Test Cases | 28 | 7 | 35 |
| Passed | 28 | 7 | 35 |
| Failed | 0 | 0 | 0 |

In the first run of Round 1, TC-008 failed. It passed after BUG-001 was fixed. After those fixes, only TC-008, TC-021 and the unit tests were run again.

## 3. Testing Activities

| Testing Type | Test Cases | Passed | Failed |
|---|---|---|---|
| Functional Testing | TC-001 to TC-005 | 5 | 0 |
| API Testing | TC-006 to TC-008, TC-023 to TC-025 | 6 | 0 |
| Edge Case Testing | TC-009 to TC-013 | 5 | 0 |
| Unit Testing | TC-014 to TC-020 | 7 | 0 |
| Usability and Device Testing | TC-021 | 1 | 0 |
| Browser Compatibility Testing | TC-022 | 1 | 0 |
| Configuration and Network Testing | TC-026 to TC-028 | 3 | 0 |
| Server-Side Probe API Testing | TC-029 to TC-033, TC-035, TC-036 | 7 | 0 |

## 4. Acceptance Criteria

| Requirement | Result |
|---|---|
| Adding a server through JSON requires no code changes | Pass (TC-026) |
| Unreachable servers do not crash the application | Pass (TC-009, TC-010) |
| Unreachable servers are ranked last | Pass (TC-009) |
| The same server is picked as nearest across repeated runs | Pass (TC-004, 5 out of 5 runs with simulated delays) |
| Statistics unit tests pass | Pass (TC-014 to TC-020) |

## 5. Defect Summary

| Bug | Title | Severity | Status |
|---|---|---|---|
| BUG-001 | One server with an invalid URL stops the whole server list from loading | High | Closed |
| BUG-002 | Server names are hidden when the results table is scrolled sideways on mobile | Low | Closed |

Open bugs: 0

## 6. Retesting and Regression Results

| Check | Result | Evidence |
|---|---|---|
| BUG-001 retest | Pass: the invalid server is skipped and the 3 valid servers load | BUG-001-retest-1.png, BUG-001-retest-2.png |
| BUG-002 retest | Pass: server names stay visible on 3 phone sizes | BUG-002-retest.png, BUG-002-retest-iphone16.png, BUG-002-retest-samsung.png |
| Unit tests after the Round 1 fixes | Pass: 28 out of 28 | regression-unit-tests-1.png, regression-unit-tests-2.png |
| Existing endpoints after the probe API was added | Pass: /api/servers and /ping still work | TC-036-1.png, TC-036-2.png |

## 7. Recommendations
- **Invalid URLs in servers.json:** /api/servers still returns entries with an invalid URL such as "not-a-url" (checked again in Round 2). The frontend skips them, but the project brief asks the backend to do this.
- **Address of the new endpoint:** it must be called as /api/probe/ with the final slash. Without it, the server returns an error. /api/servers does not use a final slash, so the two should be made consistent.
- **Skipped server message:** when a server is skipped, the warning appears only in the browser Console, not on the page.
- **Server addresses:** all three servers in servers.json use port 8000, so they are the same server. Separate addresses are needed for a meaningful comparison.
- **Before real use:** turn off Django DEBUG mode, replace the SECRET_KEY that is in the repository, and set the allowed hosts.
- **README:** add setup steps for the frontend, including the VITE_API_BASE_URL setting, and describe the new endpoint.

## 8. Test Environment
- Operating System: Windows
- Browsers: Google Chrome, Mozilla Firefox, Microsoft Edge, Brave
- Device sizes (Chrome DevTools): iPhone SE, iPhone 16 Pro Max, Samsung Galaxy A55, iPad Pro 13
- Tools: Postman, Vitest, Chrome DevTools
- Servers: local Django servers (ports 8000 to 8003 in Round 1, port 8000 in the retest and Round 2)

## 9. Known Limitations
- All servers ran on one computer, so the results do not show real distances between countries.
- Without simulated delays, the nearest server can change between runs because the local servers have almost the same speed.
- The new probe API measures response time from the backend server, not from the user's device. It is not connected to the frontend yet, so it was tested only in Postman.
- Safari was not tested because it is not available on Windows.
- Phones and tablets were simulated in Chrome DevTools, not tested on real devices.
- Adding a custom server from the UI (stretch goal) was covered by unit tests only, not by manual testing.

## 10. Final Conclusion
All 35 recorded test cases and all five acceptance criteria pass, and both reported bugs are closed. The application is ready for demonstration. The recommendations in section 7 should be completed before real company use.

## 11. Attachments
- Test cases: QA/test_cases.md
- Bug reports: QA/bug_report.md
- Screenshots: QA/screenshots