"# tracer" 
Goal

Build a tool that measures network latency from the user's device to each server in a configurable list and identifies the nearest (lowest-latency) server.

Shared contract (agree on this together in the first 30 minutes)
GET /api/servers returns [{ "id": "sg", "name": "Singapore", "region": "APAC", "url": "https://sg.example.com" }]
GET /ping returns 200 with a tiny body (e.g. {"ok":true}), Cache-Control: no-store, CORS enabled
The server list comes from servers.json, so adding a server needs no code change
The frontend measures latency by timing GET {url}/ping?t=<timestamp> for each server
Backend intern
Create servers.json with at least 3 entries (localhost ports or mock servers are fine).
Build GET /api/servers to read the config.
Build GET /ping with no-store caching and CORS headers.
Validate the config: skip malformed entries and log a warning instead of crashing.
Add failure simulation (e.g. /ping?delay=500, plus a way to return errors) so QA and frontend can test slow and dead servers.
Write a README section on how to run the backend and how to add a server.

Done when: the endpoints respond correctly, and a server added to the JSON shows up in the API after a restart.

Frontend intern
Fetch the server list from /api/servers.
Probe all servers in parallel: 5 samples each, discard the first (DNS/TLS warm-up), 3-second timeout per request.
Put the stats logic (min, median, max, jitter, loss %) in a separate module. QA will unit test it.
Render a results table with a progress indicator, and mark the lowest-median server as "Nearest".
Show unreachable servers as "Unreachable" and rank them last.
Add a "Re-run test" button.

Done when: the table populates for all servers, the nearest is highlighted, and a dead server doesn't break anything.

Technical notes: browsers can't send ICMP pings, so time HTTP requests instead. Use cache: 'no-store' and a cache-busting query string. Use the median, not the average.

QA intern
Write a short test plan in the first hour (functional, edge-case, usability).
Unit tests for the stats logic: median with odd and even sample counts, jitter, all samples failed, a single sample, ranking with ties.
API tests for /api/servers and /ping: status codes, headers, response time, malformed config.
Manual test cases: server added, server removed, server offline, slow server, empty server list, throttled network (DevTools).
Cross-browser check (Chrome, Firefox, Safari) and a mobile viewport check.
Log bugs with steps to reproduce, expected vs. actual, severity, and a screenshot.

Done when: a test report with pass/fail per case is delivered and all bugs are logged.

Final deliverables (team)
One Git repo with backend, frontend, and tests
README with setup steps and how to add a server
QA report with test results and bug log
A 5-minute demo at the end of the day
Acceptance criteria
Adding a server to servers.json makes it appear in the results with no code changes
An unreachable server doesn't crash the tool and is ranked last
The same server is picked as nearest across repeated runs
All stats unit tests pass
Stretch goals (only if finished early)
Cache the result for the session
Latency graph over time
Let users add a custom server from the UI


Backend Setup – Django
1. Requirements
Python 3
pip
2. Install dependencies

Open the project terminal and navigate to the backend directory:

bash
cd backend


Create a virtual environment:

bash
python3 -m venv venv


Activate it on macOS/Linux:

bash
source venv/bin/activate


Install dependencies:

bash
pip install -r requirements.txt

3. Run the backend

Start Django:

bash
python manage.py runserver


Backend address:

http://127.0.0.1:8000

4. Available API endpoints
Method	Endpoint	     Description
GET	    /api/servers	 Returns configured servers
GET	    /ping	         Checks backend availability
GET	    /ping?delay=500	 Simulates a 500 ms delay
GET	    /ping?error=true Simulates HTTP 503
GET	    /ping?delay=abc	 Tests invalid delay handling

5. Server configuration
Server information is stored in backend/servers.json.

Each server must contain:

id
name
region
url

Example:

json
[
  {
    "id": "sg",
    "name": "Singapore",
    "region": "APAC",
    "url": "http://localhost:8002"
  },
  {
    "id": "np",
    "name": "Nepal",
    "region": "APAC",
    "url": "http://localhost:8001"
  },
  {
    "id": "us",
    "name": "United States",
    "region": "NA",
    "url": "http://localhost:8003"
  }
]

6. How to add a server
Open backend/servers.json.
Add another server object with the required fields.
Save the JSON file.
Restart the backend.
Visit http://127.0.0.1:8000/api/servers.

The new server will appear in the API response without changing Python code.

7. Test the ping endpoint

Open:

http://127.0.0.1:8000/ping

Expected response:

json
{
  "ok": true
}


The ping endpoint returns Cache-Control: no-store.

8. Notes
The current server URLs are local development placeholders.
CORS is enabled for local development.
Malformed server entries are skipped and logged.
The delay and error parameters are provided for frontend and QA testing.