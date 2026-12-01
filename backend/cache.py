import time


class SimpleCache:
    def __init__(self):
        self.data = {}

    def get(self, key):
        if key not in self.data:
            return None

        entry = self.data[key]
        if time.time() > entry["expires"]:
            del self.data[key]
            return None

        return entry["value"]

    def set(self, key, value, ttl_seconds):
        self.data[key] = {
            "value": value,
            "expires": time.time() + ttl_seconds,
        }
