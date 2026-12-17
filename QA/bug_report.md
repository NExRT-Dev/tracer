# QA Bug Report — Network Latency Checker

## Bug Reports

### Bug ID:
BUG-001

### Bug Title:
One server with an invalid URL stops the whole server list from loading

### Module:
Backend (also affects Frontend)

### Severity:
High

### Priority:
High

### Environment:
- Operating System: Windows
- Browser: Google Chrome
- Application Version: main, commit eff6a37

### Preconditions:
Backend is running on port 8000 and frontend on port 5173.

### Steps to Reproduce:
1. Open backend/servers.json.
2. Add an entry with all required fields but an invalid URL, for example: "id": "bad", "name": "Bad Server", "region": "TEST", "url": "not-a-url".
3. Save the file and click "Re-run test" in the app.

### Expected Result:
The invalid entry is skipped with a warning. The valid servers still load and are tested.

### Actual Result:
No servers load. The app shows "Could not load server list. Invalid server entry "bad": invalid "url"." The valid servers (Nepal, Singapore, United States) are missing.

### Possible Cause:
The backend (api/services.py) only checks that the URL is not empty, so it accepts "not-a-url". The frontend (serverService.js) then rejects the whole list because of that one entry.

### Evidence:
screenshots/BUG-001.png

### Related Test Case:
TC-008

### Status:
Closed (fixed and retested on 17 December 2026)

### Retest Result:
Pass, tested on main, commit edd5527. The invalid entry was skipped with a warning in the browser Console, and the 3 valid servers loaded with 15/15 attempts. Note: the backend still returns the invalid entry; the frontend skips it.

### Retest Evidence:
screenshots/BUG-001-retest-1.png, screenshots/BUG-001-retest-2.png

### Assigned To:
Dhanraj Magar
Note for frontend: consider skipping an invalid entry instead of rejecting the whole list.

---

### Bug ID:
BUG-002

### Bug Title:
Server names are hidden when the results table is scrolled sideways on mobile

### Module:
Frontend

### Severity:
Low

### Priority:
Low

### Environment:
- Operating System: Windows
- Browser: Google Chrome (DevTools, iPhone SE view, 375 x 667)
- Application Version: main, commit eff6a37

### Preconditions:
The latency test has finished and results are shown.

### Steps to Reproduce:
1. Open the app in a mobile view (iPhone SE).
2. Scroll down to the Server Results table.
3. Scroll the table sideways to see Median, Max, Jitter, Loss and Status.

### Expected Result:
The user can still see which server each row belongs to.

### Actual Result:
The server names scroll out of view, so it is hard to tell which values belong to which server.

### Suggestion:
Keep the Server column fixed while the table scrolls.

### Evidence:
screenshots/TC-021-2.png, screenshots/TC-021-3.png, screenshots/TC-021-4.png

### Related Test Case:
TC-021

### Status:
Closed (fixed and retested on 17 December 2026)

### Retest Result:
Pass, tested on main, commit edd5527. Server names stay visible while the table scrolls sideways on iPhone SE, iPhone 16 Pro Max and Samsung Galaxy A55 (Chrome DevTools phone view).

### Retest Evidence:
screenshots/BUG-002-retest.png, screenshots/BUG-002-retest-iphone16.png, screenshots/BUG-002-retest-samsung.png

### Assigned To:
Arya Khanal

---

### Bug ID:
BUG-003

### Bug Title:
"Best Jitter" card does not show the lowest jitter

### Module:
Frontend

### Severity:
Low

### Priority:
Low

### Environment:
- Operating System: Windows
- Browser: Google Chrome
- Application Version: pull request #14, commit c4442d7

### Preconditions:
Backend is running on port 8000 and frontend on port 5173.

### Steps to Reproduce:
1. Open the app and click "Run test".
2. Compare the "Best Jitter" card with the Jitter column in the results table.
3. If they match, run the test again. The bug only shows when the nearest server does not have the lowest jitter.

### Expected Result:
The card shows the lowest jitter in the table.

### Actual Result:
The card shows the jitter of the nearest server. Example 1: the card showed 7.7 ms, but Nepal had 3.3 ms. Example 2: the card showed 7.0 ms, but United States had 6.1 ms.

### Possible Cause:
SummaryCards.jsx uses the jitter of the nearest server (nearest.stats.jitter) instead of finding the lowest jitter.

### Suggestion:
Rename the card to "Nearest Server Jitter", or show the lowest jitter.

### Evidence:
screenshots/BUG-003-1.png, screenshots/BUG-003-2.png, screenshots/TC-045-ipad.png

### Related Test Case:
TC-048

### Status:
Open (reported in the review of pull request #14)

### Retest Result:
Not retested yet

### Assigned To:
Arya Khanal

---

## Severity Guidelines

| Severity | Description |
|---|---|
| Critical | Application crashes or core functionality is unusable. |
| High | Important functionality produces incorrect results. |
| Medium | Feature behaves incorrectly but a workaround exists. |
| Low | Minor visual or usability issue. |

## Bug Tracking Notes
- Report only reproducible issues where possible.
- Include clear steps to reproduce.
- Attach screenshots or error messages.
- Retest after the developer fixes the issue.
- Update the bug status after retesting.