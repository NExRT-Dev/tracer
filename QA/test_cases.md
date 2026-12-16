# QA Test Cases — Network Latency Checker

## Test Case Format
- **Test Case ID:**
- **Test Scenario:**
- **Preconditions:**
- **Test Steps:**
- **Expected Result:**
- **Actual Result:**
- **Status:** Not Executed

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
- Test Steps: Test the application with a malformed server entry in the configuration.
- Expected Result: Malformed entries are skipped with a warning; the application does not crash.
- Status: Not Executed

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
- Test Steps: Make one configured server unavailable and run the test.
- Expected Result: Server is marked Unreachable and ranked last.
- Status: Not Executed

### TC-010: All Servers Unavailable
- Test Steps: Make all configured servers unavailable.
- Expected Result: Application handles failures without crashing.
- Status: Not Executed

### TC-011: Slow Server Response
- Test Steps: Test a server with an artificially delayed response.
- Expected Result: Timeout or delayed response is handled correctly.
- Status: Not Executed

### TC-012: Empty Server List
- Test Steps: Test with an empty server configuration.
- Expected Result: Application displays an appropriate empty-state message.
- Status: Not Executed

### TC-013: Equal Latency
- Test Steps: Test two servers with equal median latency.
- Expected Result: Ranking handles the tie consistently without incorrectly identifying a faster server.
- Status: Not Executed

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

### TC-021: Mobile Responsiveness
- Test Steps: Open the application at a mobile viewport size.
- Expected Result: Content remains readable and usable.

### TC-022: Browser Compatibility
- Test Steps: Open the application in Chrome, Firefox, and Safari where available.
- Expected Result: Core features work consistently.

---

## Execution Note
All test cases will be executed after the frontend and backend code are available. Actual results, evidence, and statuses will be recorded during testing.