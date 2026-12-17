
import json
import logging
import socket
import ipaddress
import time
import requests

from pathlib import Path
from urllib.parse import urlsplit

logger = logging.getLogger(__name__)

SERVERS_FILE = Path(__file__).resolve().parent.parent / "servers.json"

ATTEMPTS_PER_SERVER = 5
REQUEST_TIMEOUT_SECONDS = 3


def get_servers():
    try:
        with open(SERVERS_FILE, "r") as file:
            servers = json.load(file)

    except (FileNotFoundError, json.JSONDecodeError):
        logger.warning("servers.json is missing or contains invalid JSON")
        return []

    if not isinstance(servers, list):
        logger.warning("Server configuration must be a JSON list")
        return []

    valid_servers = []

    for server in servers:
        if not isinstance(server, dict):
            logger.warning("Skipping malformed server entry")
            continue

        required_fields = ["id", "name", "region", "url"]

        if not all(
            isinstance(server.get(field), str) and server[field].strip()
            for field in required_fields
        ):
            logger.warning("Skipping malformed server: %s", server)
            continue

        valid_servers.append(server)

    return valid_servers


def validate_public_domain(url):
    """
    Validate a URL and reject local, private, or reserved IP addresses.
    """

    if not isinstance(url, str) or not url.strip():
        raise ValueError("A URL is required.")

    try:
        parsed_url = urlsplit(url.strip())
        hostname = parsed_url.hostname
        port = parsed_url.port

    except ValueError:
        raise ValueError("Invalid URL.")

    if parsed_url.scheme not in ("http", "https"):
        raise ValueError("Only HTTP and HTTPS URLs are allowed.")

    if not hostname:
        raise ValueError("A valid domain name is required.")

    if parsed_url.username or parsed_url.password:
        raise ValueError("URLs containing credentials are not allowed.")

    if port not in (None, 80, 443):
        raise ValueError("Only ports 80 and 443 are allowed.")

    hostname = hostname.rstrip(".").lower()

    if (
        hostname == "localhost"
        or hostname.endswith((".localhost", ".local", ".internal"))
    ):
        raise ValueError("Local and internal hostnames are not allowed.")

    try:
        ip = ipaddress.ip_address(hostname)
        addresses = [ip]

    except ValueError:
        try:
            results = socket.getaddrinfo(
                hostname,
                port or (443 if parsed_url.scheme == "https" else 80),
                type=socket.SOCK_STREAM,
            )

            addresses = [
                ipaddress.ip_address(result[4][0])
                for result in results
            ]

        except socket.gaierror:
            raise ValueError("Unable to resolve this domain.")

    if not addresses:
        raise ValueError("Domain has no valid IP address.")

    for address in addresses:
        if not address.is_global:
            raise ValueError(
                "Private or reserved IP addresses are not allowed."
            )

    return True


def probe_once(url, attempt_number):
    """
    Perform one HTTP request and measure response time.
    """

    try:
        validate_public_domain(url)

        start_time = time.perf_counter()

        response = requests.get(
            url,
            timeout=(REQUEST_TIMEOUT_SECONDS, REQUEST_TIMEOUT_SECONDS),
            allow_redirects=False,
            stream=True,
            verify=True,
        )

        response_time = (time.perf_counter() - start_time) * 1000

        result = {
            "attempt": attempt_number,
            "success": response.status_code < 400,
            "status_code": response.status_code,
            "response_time_ms": round(response_time, 2),
            "error": None,
        }

        response.close()

        return result

    except requests.exceptions.Timeout:
        return {
            "attempt": attempt_number,
            "success": False,
            "status_code": None,
            "response_time_ms": None,
            "error": "Request timed out.",
        }

    except requests.exceptions.SSLError:
        return {
            "attempt": attempt_number,
            "success": False,
            "status_code": None,
            "response_time_ms": None,
            "error": "SSL certificate verification failed.",
        }

    except requests.exceptions.RequestException:
        return {
            "attempt": attempt_number,
            "success": False,
            "status_code": None,
            "response_time_ms": None,
            "error": "Unable to connect to the domain.",
        }

    except ValueError as error:
        return {
            "attempt": attempt_number,
            "success": False,
            "status_code": None,
            "response_time_ms": None,
            "error": str(error),
        }


def probe_domain(url, attempts=ATTEMPTS_PER_SERVER):
    """
    Perform multiple HTTP monitoring attempts for a domain.
    """

    results = []

    for attempt_number in range(1, attempts + 1):
        result = probe_once(url, attempt_number)
        results.append(result)

    successful_attempts = sum(
        1 for result in results if result["success"]
    )

    failed_attempts = attempts - successful_attempts

    return {
        "url": url,
        "total_attempts": attempts,
        "successful_attempts": successful_attempts,
        "failed_attempts": failed_attempts,
        "results": results,
    }
