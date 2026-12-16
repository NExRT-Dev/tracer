import json
import logging
from pathlib import Path

logger = logging.getLogger(__name__)

SERVERS_FILE = Path(__file__).resolve().parent.parent / "servers.json"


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