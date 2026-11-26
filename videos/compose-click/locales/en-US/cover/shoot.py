"""Export YouTube thumbnails: 1920x1080 PNG for archive, JPG under YouTube's 2 MB limit for upload."""
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

d = Path(__file__).parent
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge"); pg = b.new_page(viewport={"width": 1920, "height": 3400})
    pg.goto((d / "cover.html").as_uri()); pg.evaluate("document.fonts.ready"); pg.wait_for_timeout(300)
    for k in "ABC":
        png = d / f"youtube_{k}.png"
        pg.locator(f"#yt{k}").screenshot(path=str(png))
        Image.open(png).convert("RGB").save(d / f"youtube_{k}.jpg", quality=90, optimize=True)
    b.close()
