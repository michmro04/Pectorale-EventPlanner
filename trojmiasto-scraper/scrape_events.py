import json
import re
import sys
import time
from datetime import date, timedelta
from functools import lru_cache
from pathlib import Path
from urllib.parse import urljoin

from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright

# Current date in format YYYY-MM-DD
CURRENT_DATE = (date.today().strftime("%Y-%m-%d"))
URL = f"https://www.trojmiasto.pl/imprezy/o1,0,dzien,{CURRENT_DATE},miasto,gda%C5%84sk.html"
EVENT_SELECTOR = ".event__item__container"
FIELDS = [
    ("Title", ".event__item__title"),
    ("Hour", ".event__item__date__hour"),
    ("Address", ".event__item__location"),
    ("Description", ".event__item__title__name"),
    ("Offers", ".event__item__offers"),
    ("Category", ".event__item__category"),
    ("Tags", "qwerty"),
]


def scrape_website(url: str) -> str:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            page = browser.new_page()
            page.goto(url, wait_until="domcontentloaded")

            previous_count = -1
            unchanged = 0
            for _ in range(50):
                page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
                page.wait_for_timeout(1200)

                count = page.locator(EVENT_SELECTOR).count()
                if count == previous_count:
                    unchanged += 1
                    if unchanged >= 3:
                        break
                else:
                    previous_count = count
                    unchanged = 0

            return page.content()
        finally:
            browser.close()

def extract_event_data(
    html: str,
) -> list[dict[str, str | tuple[float, float] | None]]:
    soup = BeautifulSoup(html, "html.parser")
    rows = []

    for event in soup.select(EVENT_SELECTOR):
        row = {}
        for label, field_selector in FIELDS:
            
            if label == "Address":
                location_element = event.select_one(f"{field_selector} a")
                location_href = (
                    location_element.get("href") if location_element else None
                )
                address = (
                    get_address_from_location(urljoin(URL, location_href))
                    if location_href
                    else ""
                )
                row["Address"] = address
                row["Coordinates"] = None
                continue

            if label == "Description":
                article_element = event.select_one(f"{field_selector} a")
                article_href = (
                    article_element.get("href") if article_element else None
                )
                description = (
                    get_description_from_article(urljoin(URL, article_href))
                    if article_href
                    else ""
                )
                row["Description"] = description
                continue

            values = [
                element.get_text(" ", strip=True)
                for element in event.select(field_selector)
            ]
            row[label] = "; ".join(values)
        rows.append(row)
    return rows

def generate_json(
    events: list[dict[str, str | tuple[float, float] | None]],
    output_path: Path,
) -> None:
    with output_path.open("w", encoding="utf-8") as json_file:
        json.dump(events, json_file, ensure_ascii=False, indent=2)

def clean_addresses_and_find_coordinates(output_path: Path) -> None:
    with output_path.open("r", encoding="utf-8") as json_file:
        events = json.load(json_file)

    for event in events:
        address = event.get("Address")
        if isinstance(address, str):
            event["Address"] = re.sub(r"\([^)]*\)", "", address).strip()

    generate_json(events, output_path)

    for event in events:
        address = event.get("Address")
        if isinstance(address, str) and address and not event.get("Coordinates"):
            event["Coordinates"] = location_to_coordinates(address)
            generate_json(events, output_path)

def get_address_from_location(location_url: str) -> str:
    import requests

    response = requests.get(location_url)
    response.raise_for_status()
    soup = BeautifulSoup(response.text, "html.parser")
    address_element = soup.select_one(".objectAddress__link")
    return address_element.get_text(" ", strip=True) if address_element else ""

def get_description_from_article(article_url: str) -> str:
    import requests

    response = requests.get(article_url)
    response.raise_for_status()
    soup = BeautifulSoup(response.text, "html.parser")
    description_element = soup.select_one("#article-content")
    return description_element.get_text(" ", strip=True) if description_element else ""

@lru_cache(maxsize=256)
def location_to_coordinates(address: str) -> tuple[float, float] | None:
    import requests

    time.sleep(1)
    api_url = "https://nominatim.openstreetmap.org/search"
    params = {
        "q": address,
        "format": "jsonv2",
        "limit": 1,
        "countrycodes": "pl",
    }
    for attempt in range(2):
        try:
            response = requests.get(
                api_url,
                params=params,
                headers={"User-Agent": "PectoraleEventPlanner/1.0"},
                timeout=(5, 30),
            )
            break
        except requests.exceptions.Timeout:
            if attempt == 1:
                print(
                    f"Warning: geocoding timed out for {address!r}; "
                    "coordinates will be null.",
                    file=sys.stderr,
                )
                return None
            time.sleep(2)

    response.raise_for_status()
    data = response.json()

    if data:
        lat = float(data[0]["lat"])
        lon = float(data[0]["lon"])
        return lat, lon
    return None

def main() -> None:
    html = scrape_website(URL)
    events = extract_event_data(html)

    output_path = Path(__file__).with_name("events.json")
    generate_json(events, output_path)
    print(f"Saved {len(events)} events and addresses to {output_path}")
    clean_addresses_and_find_coordinates(output_path)

    with output_path.open("r", encoding="utf-8") as json_file:
        events = json.load(json_file)

    for index, event in enumerate(events, start=1):
        print(f"Event {index}:")
        for label, _ in FIELDS:
            print(f"  {label}: {event[label] or '(not found)'}")
        print(f"  Coordinates: {event['Coordinates'] or '(not found)'}")
        print()
    print(f"Updated coordinates in {output_path}")

if __name__ == "__main__":
    main()