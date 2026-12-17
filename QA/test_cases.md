# QA Test Cases — Network Latency Checker

## Test Case Format
- **Test Case ID:**
- **Test Scenario:**
- **Preconditions:**
- **Test Steps:**
- **Expected Result:**
- **Actual Result:**
- **Status:** Executed and retested


---

## 1. Functional Testing

### TC-001: Application Loads
- Test Steps: Open the application in a browser.
- Expected Result: Application loads without errors.
- Actual Result: Application loaded, 15/15 attempts completed, no errors in the Console.
- Evidence: screenshots/TC-001.png
- Status: Pass

### TC-002: Fetch Server List
- Test Steps: Open the application and observe the server list.
- Expected Result: Configured servers are displayed correctly.
- Actual Result: Nepal, Singapore and United States displayed with the correct region and URL.
- Evidence: screenshots/TC-003-results-2.png
- Status: Pass

### TC-003: Latency Measurement
- Test Steps: Start the latency test.
- Expected Result: The application measures and displays latency for each server.
- Actual Result: Min, median, max, jitter and loss displayed for all 3 servers. 15/15 attempts completed.
- Evidence: screenshots/TC-003-results-1.png, screenshots/TC-003-results-2.png
- Status: Pass

### TC-004: Nearest Server Identification
- Preconditions: Temporary delays added in servers.json (Singapore 200 ms, United States 500 ms).
- Test Steps: Run the test 5 times with multiple reachable servers.
- Expected Result: The server with the lowest median latency is marked as Nearest in every run.
- Actual Result: Nepal was marked Nearest in all 5 runs. Medians in the first run: Nepal 25.1 ms, Singapore 209.6 ms, United States 513.8 ms.
- Evidence: screenshots/TC-004.png
- Status: Pass

### TC-005: Re-run Test
- Test Steps: Click the Re-run button.
- Expected Result: A new latency test starts and results are updated.
- Actual Result: Button changed to "Testing..." and the results updated (United States 95.1 ms to Singapore 41.5 ms).
- Evidence: screenshots/TC-001.png (before), screenshots/TC-005.png (after)
- Status: Pass

## 2. API Testing

### TC-006: GET /api/servers
- Test Steps: Send a GET request to /api/servers using Postman.
- Expected Result: Returns HTTP 200 and a valid JSON array of servers.
- Actual Result: HTTP 200 in 111 ms. JSON array with 3 servers (Nepal, Singapore, United States).
- Evidence: screenshots/TC-006.png
- Status: Pass

### TC-007: GET /ping
- Test Steps: Send a GET request to /ping.
- Expected Result: Returns HTTP 200 with a successful response and Cache-Control: no-store.
- Actual Result: HTTP 200 in 101 ms. Body {"ok": true}, Cache-Control: no-store.
- Evidence: screenshots/TC-007.png
- Status: Pass

### TC-008: Invalid Server Configuration
- Test Steps: (a) Add an entry with missing fields to servers.json. (b) Add an entry with an invalid URL ("not-a-url"). Run the test each time.
- Expected Result: Malformed entries are skipped with a warning; the application does not crash.
- Actual Result (first run, 16 December): (a) Entry was skipped with a warning and the 3 valid servers loaded. (b) Entry was not skipped; the whole server list failed to load.
- Retest Result (17 December, after the fix): (b) Entry was skipped with a Console warning and the 3 valid servers loaded.
- Evidence: screenshots/TC-008-1.png (a), screenshots/BUG-001.png (b), screenshots/BUG-001-retest-1.png, screenshots/BUG-001-retest-2.png
- Related Bug: BUG-001 (Closed)
- Status: Pass (failed on first run)

### TC-023: Simulated Delay
- Test Steps: Send a GET request to /ping?delay=500.
- Expected Result: Returns HTTP 200 after about 500 ms.
- Actual Result: HTTP 200 in 548 ms. Body {"ok": true}.
- Evidence: screenshots/TC-023.png
- Status: Pass

### TC-024: Simulated Server Error
- Test Steps: Send a GET request to /ping?error=true.
- Expected Result: Returns HTTP 503 with an error message.
- Actual Result: HTTP 503. Body {"error": "Simulated server error"}.
- Evidence: screenshots/TC-024.png
- Status: Pass

### TC-025: Invalid Delay Value
- Test Steps: Send a GET request to /ping?delay=abc.
- Expected Result: Returns HTTP 400 with an error message.
- Actual Result: HTTP 400. Body {"error": "Invalid delay"}.
- Evidence: screenshots/TC-025.png
- Status: Pass

## 3. Edge Case Testing

### TC-009: Unreachable Server
- Test Steps: Make one configured server unavailable and run the test. Then stop the fastest server (Nepal) as well and run it again.
- Expected Result: Server is marked Unreachable and ranked last.
- Actual Result: Stopped servers were marked Unreachable with N/A values and 100% loss, and ranked below the working servers. The app did not crash.
- Evidence: screenshots/TC-009.png, screenshots/TC-009-2.png
- Status: Pass

### TC-010: All Servers Unavailable
- Test Steps: Make all configured servers unavailable.
- Expected Result: Application handles failures without crashing.
- Actual Result: App showed "No nearest server could be determined", 0/3 reachable, Nearest Server: None. No crash.
- Evidence: screenshots/TC-010.png
- Status: Pass

### TC-011: Slow Server Response
- Preconditions: United States set to a 4000 ms delay in servers.json.
- Test Steps: Run the test with the delayed server.
- Expected Result: Requests over 3 seconds time out; other servers are not affected.
- Actual Result: United States was marked Unreachable with 100% loss. Nepal and Singapore finished without waiting for it.
- Evidence: screenshots/TC-011-1.png (during), screenshots/TC-011-2.png (finished)
- Status: Pass

### TC-012: Empty Server List
- Test Steps: Set servers.json to an empty list and run the test.
- Expected Result: Application displays an appropriate empty-state message.
- Actual Result: App showed "No servers configured". No crash.
- Evidence: screenshots/TC-012.png
- Status: Pass

### TC-013: Equal Latency
- Test Steps: Run the ranking unit test with two servers that both have a 50 ms median.
- Expected Result: Ranking handles the tie consistently.
- Actual Result: Tied servers are ranked by name in alphabetical order (Bangalore before Tokyo).
- Evidence: screenshots/unit-tests-01.png
- Status: Pass

## 4. Statistics Unit Testing

### TC-014: Odd Number Median
- Input: [10, 30, 20]
- Expected Result: 20
- Actual Result: 20
- Evidence: screenshots/unit-tests-01.png
- Status: Pass

### TC-015: Even Number Median
- Input: [10, 20, 30, 40]
- Expected Result: 25
- Actual Result: 25
- Evidence: screenshots/unit-tests-01.png
- Status: Pass

### TC-016: Minimum and Maximum
- Input: [8, 3, 12]
- Expected Result: Minimum = 3, Maximum = 12
- Actual Result: Minimum = 3, Maximum = 12
- Evidence: screenshots/unit-tests-01.png
- Status: Pass

### TC-017: Packet Loss
- Input: 2 failed requests out of 5.
- Expected Result: 40% packet loss
- Actual Result: 40% packet loss
- Evidence: screenshots/TC-017.png
- Status: Pass

### TC-018: All Samples Failed
- Input: All 5 requests fail.
- Expected Result: Server is treated as unreachable; no invalid latency statistics are displayed.
- Actual Result: Status is Unreachable, loss is 100%, and min, median, max and jitter are empty (null).
- Evidence: screenshots/unit-tests-01.png
- Status: Pass

### TC-019: Single Successful Sample
- Input: One successful sample of 42 ms.
- Expected Result: Median = 42
- Actual Result: Median = 42, jitter is not available (null).
- Evidence: screenshots/unit-tests-01.png
- Status: Pass

### TC-020: Jitter Calculation
- Input: [100, 80, 90]
- Expected Result: 15 (average difference between consecutive samples)
- Actual Result: 15
- Evidence: screenshots/unit-tests-01.png
- Status: Pass

---

## 5. Usability and Compatibility Testing

### TC-021: Mobile and Device Responsiveness
- Test Steps: Open the application in Chrome DevTools at phone and tablet sizes: iPhone SE (375 px), iPhone 16 Pro Max (440 px), Samsung Galaxy A55 (360 px) and iPad Pro 13 (1032 px). Also open it in a normal laptop window.
- Expected Result: Content remains readable and usable.
- Actual Result: Content is readable and usable on all sizes. On phones the results table scrolls sideways; on the iPad the whole table fits. Server names were hidden while scrolling on the first run; after the fix they stay visible.
- Evidence: screenshots/TC-021-1.png to TC-021-4.png, screenshots/TC-021-ipad.png, screenshots/BUG-002-retest.png, screenshots/BUG-002-retest-iphone16.png, screenshots/BUG-002-retest-samsung.png
- Related Bug: BUG-002 (Closed)
- Status: Pass

### TC-022: Browser Compatibility
- Test Steps: Open the application in Chrome, Firefox, and Safari where available. Edge and Brave were also checked.
- Expected Result: Core features work consistently.
- Actual Result: Chrome, Firefox, Edge and Brave all showed 3/3 reachable servers and 15/15 attempts. Safari was not tested because it is not available on Windows.
- Evidence: screenshots/TC-003-results-1.png (Chrome), TC-022-firefox-1.png, TC-022-firefox-2.png, TC-022-edge-1.png, TC-022-edge-2.png, TC-022-brave-1.png, TC-022-brave-2.png
- Status: Pass

---

## 6. Configuration and Network Testing

### TC-026: Server Added
- Test Steps: Add a 4th server (India) to servers.json and run the test.
- Expected Result: The new server appears in the results with no code changes.
- Actual Result: India appeared in the results as Reachable. 4 servers shown, no code changed.
- Evidence: screenshots/TC-026.png
- Status: Pass

### TC-027: Server Removed
- Test Steps: Remove the 4th server from servers.json and run the test.
- Expected Result: The removed server no longer appears in the results.
- Actual Result: India was gone. Only the 3 original servers were shown.
- Evidence: screenshots/TC-027.png
- Status: Pass

### TC-028: Slow Network
- Test Steps: Set Chrome DevTools network throttling to 3G and run the test.
- Expected Result: The application stays usable and completes without crashing.
- Actual Result: All 15 attempts completed with 0% loss. Medians rose to about 2040 ms. No crash.
- Evidence: screenshots/TC-028-1.png, screenshots/TC-028-2.png
- Status: Pass

---

## 7. Server-Side Probe API Testing (Round 2)

Tested with Postman on pull request #10, commit 11884b3. Endpoint: POST /api/probe/

### TC-029: Probe a Public Website
- Test Steps: Send {"url": "https://google.com"}, then {"url": "https://github.com/"}.
- Expected Result: Returns HTTP 200 with 5 attempts and a response time for each.
- Actual Result: HTTP 200 for both. 5 successful and 0 failed attempts. Google returned status 301 (redirect) and GitHub returned 200.
- Evidence: screenshots/TC-029-01.png, screenshots/TC-029-2.png
- Status: Pass

### TC-030: Missing URL
- Test Steps: Send a request without a "url" value.
- Expected Result: Returns HTTP 400 with an error message.
- Actual Result: HTTP 400. Message: "This field is required."
- Evidence: screenshots/TC-030.png
- Status: Pass

### TC-031: Invalid URL
- Test Steps: Send {"url": "not-a-url"}.
- Expected Result: Returns HTTP 400 with an error message.
- Actual Result: HTTP 400. Message: "Unable to resolve this domain."
- Evidence: screenshots/TC-031.png
- Status: Pass

### TC-032: Private Address Blocked
- Test Steps: Send {"url": "http://127.0.0.1"}.
- Expected Result: The request is rejected, so the tool cannot reach internal addresses.
- Actual Result: HTTP 400. Message: "Private or reserved IP addresses are not allowed."
- Evidence: screenshots/TC-032.png
- Status: Pass

### TC-033: Page Not Found
- Test Steps: Send {"url": "https://www.google.com/this-page-does-not-exist"}.
- Expected Result: Returns HTTP 200 and counts all 5 attempts as failed.
- Actual Result: HTTP 200. 0 successful and 5 failed attempts, with status_code 404.
- Evidence: screenshots/TC-033.png
- Status: Pass

### TC-035: Expired Security Certificate
- Test Steps: Send {"url": "https://expired.badssl.com"}.
- Expected Result: All attempts fail with a clear certificate error.
- Actual Result: HTTP 200. 5 failed attempts. Error: "SSL certificate verification failed."
- Evidence: screenshots/TC-035.png
- Status: Pass

### TC-036: Existing Endpoints Still Work
- Test Steps: Send GET /api/servers and GET /ping after the new endpoint was added.
- Expected Result: Both return HTTP 200 with the same data as before.
- Actual Result: Both returned HTTP 200. /api/servers returned 3 servers and /ping returned {"ok": true}.
- Evidence: screenshots/TC-036-1.png, screenshots/TC-036-2.png
- Status: Pass

---

## 8. Frontend Update Testing (Round 3)

Tested in the browser on pull request #14, commit c4442d7.

### TC-037: Page Loads Without Starting the Test
- Test Steps: Open the application and do not click anything.
- Expected Result: The servers are listed and the test does not start by itself.
- Actual Result: "Ready with 3 servers" was shown. The gauge showed READY and all values were N/A.
- Evidence: screenshots/TC-037-1.png, screenshots/TC-037-2.png
- Status: Pass

### TC-038: Test a Public Domain
- Test Steps: Add google.com and click "Run test".
- Expected Result: google.com is tested through the backend and shows real results.
- Actual Result: 4/4 servers reachable and 20/20 attempts completed. google.com had a median of 381.0 ms and was ranked last.
- Evidence: screenshots/TC-038-1.png, screenshots/TC-038-2.png, screenshots/TC-038-3.png
- Status: Pass

### TC-039: Remove a Domain
- Test Steps: Click "Remove" next to google.com and run the test again.
- Expected Result: Only google.com is removed.
- Actual Result: google.com was removed. The 3 configured servers stayed and were tested.
- Evidence: screenshots/TC-039-1.png, screenshots/TC-039-2.png
- Status: Pass

### TC-040: Domain That Does Not Exist
- Test Steps: Add this-site-does-not-exist-12345.com and run the test.
- Expected Result: The app does not crash and the domain is ranked last.
- Actual Result: The domain showed Unreachable with 100% loss and was ranked last. The other servers worked. The reason, "Unable to resolve this domain.", is only shown on hover.
- Evidence: screenshots/TC-040-1.png, screenshots/TC-040-2.png
- Status: Pass

### TC-041: Input Validation
- Test Steps: Try to add an empty value, "my site.com", "ftp://google.com", and google.com twice.
- Expected Result: Each one is rejected with a clear message.
- Actual Result: All 4 were rejected with the correct message. google.com was listed only once.
- Evidence: screenshots/TC-041-1.png to screenshots/TC-041-4.png
- Status: Pass

### TC-042: Backend Is Off
- Test Steps: Stop the backend and click "Run test".
- Expected Result: A clear error is shown and the app does not crash.
- Actual Result: "Backend is not connected — cannot run test" was shown. The gauge showed OFF and no old results were displayed.
- Evidence: screenshots/TC-042-1.png, screenshots/TC-042-2.png
- Status: Pass

### TC-043: Recovery After the Backend Restarts
- Test Steps: Start the backend again and click "Retry backend".
- Expected Result: The servers load again and added domains are kept.
- Actual Result: "Ready with 4 servers" was shown, including google.com. The test did not start by itself.
- Evidence: screenshots/TC-043.png
- Status: Pass

### TC-044: Light and Dark Mode
- Test Steps: Switch to light mode, check the page, then refresh.
- Expected Result: Everything is readable and the choice is remembered.
- Actual Result: All text was readable and the page stayed in light mode after the refresh.
- Evidence: screenshots/TC-044-1.png to screenshots/TC-044-4.png
- Status: Pass

### TC-045: Phone and Tablet Layout
- Test Steps: Open the app as iPhone SE and iPad Pro 13 in Chrome DevTools. Slide the table sideways on the phone.
- Expected Result: Nothing is cut off and server names stay visible.
- Actual Result: The layout fits both screens. Server names stayed visible, so BUG-002 is still fixed.
- Evidence: screenshots/TC-045-1.png to screenshots/TC-045-4.png, screenshots/TC-045-ipad.png
- Status: Pass

### TC-046: Unit Tests
- Test Steps: Run "npm.cmd test" in the frontend folder.
- Expected Result: All unit tests pass.
- Actual Result: 25 out of 25 tests passed in 4 files.
- Evidence: screenshots/TC-046.png
- Status: Pass

### TC-047: Add Your Own Server From the Page
- Test Steps: Add localhost:8000 while the backend is running on it, then run the test.
- Expected Result: The server is tested, or the form explains that it is not allowed.
- Actual Result: The form accepted it, but it showed Unreachable with 100% loss. Reason on hover: "Only ports 80 and 443 are allowed."
- Evidence: screenshots/TC-047.png
- Status: Needs clarification (asked in the review of pull request #14)

### TC-048: Results Match the Summary Cards
- Test Steps: Run the test and compare the gauge and cards with the results table.
- Expected Result: All values match the table.
- Actual Result: The gauge, Best Server and Reachable were correct. Best Jitter showed 7.7 ms, but the lowest jitter in the table was 3.3 ms.
- Evidence: screenshots/BUG-003-1.png, screenshots/BUG-003-2.png
- Status: Fail (BUG-003)

---

## Execution Note
- Round 1: TC-001 to TC-028 were executed on 16-17 December 2026. Safari was not available for testing.
- Round 2: TC-029 to TC-033, TC-035 and TC-036 were executed on 17 December 2026. The number TC-034 is not used.
- Round 3: TC-037 to TC-048 were executed on 18 December 2026.
