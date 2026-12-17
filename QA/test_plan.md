# QA Test Plan — Network Latency Checker

## 1. Project Overview
The Network Latency Checker measures HTTP response times from the user's browser to multiple configured servers. It identifies the nearest server based on the lowest median latency.

## 2. Testing Objectives
- Verify that the application loads and works correctly.
- Ensure server information is fetched successfully.
- Verify latency measurements and calculations.
- Confirm that the nearest server is identified correctly.
- Ensure unreachable servers do not crash the application.
- Identify and document defects.

## 3. Scope of Testing

### Functional Testing
- Fetch and display the server list.
- Measure latency for each server.
- Display minimum, median, maximum, jitter, and packet loss.
- Highlight the nearest server.
- Re-run latency tests.

### API Testing
- Verify `GET /api/servers`.
- Verify `GET /ping`.
- Check response status codes, headers, and response bodies.
- Test delayed and failed responses.

### Edge Case Testing
- Server unavailable.
- All servers unavailable.
- Empty server list.
- Slow server response.
- Invalid server configuration.
- Equal latency between servers.

### Usability and Compatibility Testing
- Check application layout and navigation.
- Test on Chrome, Firefox, and Safari where available.
- Check mobile responsiveness.

## 4. Testing Tools
- Postman — API testing.
- Vitest — Unit testing.
- Playwright — End-to-end testing.
- Chrome DevTools — Network and manual testing.
- GitHub — Bug tracking and collaboration.

## 5. Test Environment
- Operating System: Windows
- Browser: Google Chrome
- Code Editor: Visual Studio Code
- Testing Environment: Local development environment

## 6. Entry Criteria
- Frontend and backend code are pushed to the shared repository.
- Application setup instructions are available.
- Required API endpoints are implemented.

## 7. Exit Criteria
- All planned test cases have been executed.
- Critical and high-severity bugs are resolved or reported.
- Acceptance criteria are verified.
- Final QA report is prepared.

## 8. Deliverables
- Test Plan
- Test Cases
- Bug Report
- Final QA Test Report