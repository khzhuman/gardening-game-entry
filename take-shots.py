"""Take the four KEBUN SENJA screenshots with Playwright (headless Chromium).

Reads shots.json in the repo root, opens each ?shot= scene at 1280x720,
waits for window.__shotReady, and saves a JPEG (quality lowered until it
fits the 256 KiB cap). Assumes `node serve.ts --port 8000` is already
serving game/ on localhost.
"""
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parent
SHOTS = json.loads((REPO / "shots.json").read_text())
OUT = REPO / "screenshots"
OUT.mkdir(exist_ok=True)

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width": 1280, "height": 720})
    page_errors = []
    page.on("pageerror", lambda err: page_errors.append(str(err)))
    for shot in SHOTS:
        page_errors.clear()
        page.goto(f"http://localhost:8000/{shot['query']}", wait_until="load")
        page.wait_for_function("window.__shotReady === true", timeout=15000)
        page.wait_for_timeout(300)
        quality = 85
        while True:
            path = OUT / shot["name"]
            page.screenshot(path=str(path), type="jpeg", quality=quality)
            size = path.stat().st_size
            print(f"{shot['name']}: {size} bytes (quality {quality})")
            if size <= 262144 or quality <= 40:
                break
            quality -= 10
        # Surface any page errors for this scene.
        if page_errors:
            print(f"PAGE ERRORS {shot['name']}: {page_errors}", file=sys.stderr)
    browser.close()
print("done")
