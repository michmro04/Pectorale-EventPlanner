import json
from pathlib import Path


events_file = Path(__file__).with_name("events.json")

with events_file.open(encoding="utf-8") as file:
    events = json.load(file)

categories = []
for event in events:
    category = event["Category"]
    if category not in categories:
        categories.append(category)

print(categories)
