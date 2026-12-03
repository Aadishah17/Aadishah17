"""Render a spaceship flyby from the profile's public contribution calendar."""

from datetime import date, timedelta
from html.parser import HTMLParser
from pathlib import Path
from random import Random
from urllib.request import Request, urlopen

from PIL import Image, ImageDraw, ImageFont


LOGIN = "Aadishah17"
ASSETS = Path(__file__).resolve().parents[1] / "assets"
WIDTH, HEIGHT = 920, 225
GRID_X, GRID_Y, STEP = 31, 96, 16
SHIP_Y = 76
LEVEL_COLORS = ("#1b2a45", "#577db2", "#559fff", "#8ce5ff", "#ffca68")
TEXT = "#ecf5ff"
MUTED = "#a2b5d6"
SMALL = ImageFont.load_default(size=13)
HUD = ImageFont.load_default(size=16)


class CalendarParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.days = {}

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if tag != "td" or "ContributionCalendar-day" not in attrs.get("class", "").split():
            return
        if "data-date" in attrs and "data-level" in attrs:
            day = date.fromisoformat(attrs["data-date"])
            level = int(attrs["data-level"])
            if level not in range(len(LEVEL_COLORS)) or day in self.days:
                raise ValueError("Unexpected GitHub contribution calendar cell")
            self.days[day] = level


def load_calendar():
    request = Request(
        f"https://github.com/users/{LOGIN}/contributions",
        headers={"User-Agent": "Aadishah17-contribution-art", "Accept": "text/html"},
    )
    with urlopen(request, timeout=25) as response:
        parser = CalendarParser()
        parser.feed(response.read().decode("utf-8"))
    days = sorted(parser.days)
    if not 360 <= len(days) <= 373 or (days[-1] - days[0]).days != len(days) - 1:
        raise ValueError("Expected a full, contiguous year of GitHub contribution cells")
    return [(day, parser.days[day]) for day in days]


def plot_points(days):
    first = days[0][0]
    sunday = first - timedelta(days=(first.weekday() + 1) % 7)
    points = []
    for day, level in days:
        week, row = divmod((day - sunday).days, 7)
        points.append((day, level, week, GRID_Y + row * STEP))
    return points


def x_for_week(week):
    return GRID_X + week * STEP


def make_background(points):
    image = Image.new("RGB", (WIDTH, HEIGHT), "#081225")
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((1, 1, WIDTH - 2, HEIGHT - 2), 15, outline="#2a4269")
    stars = Random(17)
    for _ in range(125):
        x, y = stars.randrange(18, WIDTH - 18), stars.randrange(58, 201)
        draw.point((x, y), fill="#314974")
    draw.line((22, 44, WIDTH - 22, 44), fill="#263e65")
    draw.text((23, 15), f"@{LOGIN.upper()}  /  LAST 12 MONTHS", font=HUD, fill=TEXT)
    for day, _, week, _ in points:
        if day.day <= 7 and day.weekday() == 6:
            draw.text((x_for_week(week) - 5, 51), day.strftime("%b").upper(), font=SMALL, fill=MUTED)
    draw.text((23, 199), "DAILY ACTIVITY", font=SMALL, fill=MUTED)
    draw.text((130, 199), "LESS", font=SMALL, fill=MUTED)
    for level, color in enumerate(LEVEL_COLORS):
        x = 168 + level * 14
        draw.rounded_rectangle((x, 202, x + 9, 211), 2, fill=color)
    draw.text((240, 199), "MORE", font=SMALL, fill=MUTED)
    draw.text((WIDTH - 23, 199), points[-1][0].isoformat(), anchor="ra", font=SMALL, fill=MUTED)
    return image


def draw_asteroid(draw, x, y, level, color):
    if level == 0:
        draw.rounded_rectangle((x - 3, y - 3, x + 3, y + 3), 2, fill=color)
        return
    size = 4 + level // 2
    draw.polygon(
        [(x - size, y + 1), (x - size + 2, y - size), (x + 2, y - size),
         (x + size, y - 2), (x + size - 1, y + size - 2), (x - 1, y + size)],
        fill=color,
    )


def draw_ship(draw, x, firing):
    draw.line((x - 19, SHIP_Y, x - 8, SHIP_Y), fill="#f3a752", width=2)
    draw.polygon(
        [(x - 8, SHIP_Y - 7), (x + 3, SHIP_Y - 4), (x + 12, SHIP_Y),
         (x + 3, SHIP_Y + 4), (x - 8, SHIP_Y + 7), (x - 5, SHIP_Y)],
        fill="#91dcff",
    )
    draw.ellipse((x - 1, SHIP_Y - 2, x + 3, SHIP_Y + 1), fill="#264770")
    if firing:
        draw.ellipse((x - 2, SHIP_Y + 6, x + 2, SHIP_Y + 9), fill="#ffca68")


def render(points):
    background = make_background(points)
    active_weeks = {week for _, level, week, _ in points if level}
    total = sum(level > 0 for _, level, _, _ in points)
    final_week = points[-1][2]

    def frame(ship_week, cleared_before, firing=False, show_progress=True):
        image = background.copy()
        draw = ImageDraw.Draw(image)
        x = x_for_week(ship_week)
        cleared = sum(level > 0 and week < cleared_before for _, level, week, _ in points)
        counter = f"DAYS CLEARED  {cleared:03d}/{total:03d}" if show_progress else f"{total} ACTIVE DAYS"
        draw.text((WIDTH - 23, 15), counter, anchor="ra", font=HUD, fill=TEXT)
        if firing:
            draw.line((x, SHIP_Y + 9, x, GRID_Y + 6 * STEP + 3), fill="#4d87bb", width=3)
            draw.line((x, SHIP_Y + 9, x, GRID_Y + 6 * STEP + 3), fill="#a6eaff")
        for _, level, week, y in points:
            cell_x = x_for_week(week)
            hit = level and firing and week == ship_week
            color = "#344f72" if level and week < cleared_before else LEVEL_COLORS[level]
            draw_asteroid(draw, cell_x, y, level, "#fff1bd" if hit else color)
            if hit:
                for dx, dy in ((-7, -3), (7, -4), (6, 5)):
                    draw.point((cell_x + dx, y + dy), fill="#ffca68")
        draw_ship(draw, x, firing)
        return image

    frames = [frame(0, 0)]
    timing = [1050]
    for week in range(final_week + 1):
        frames.append(frame(week, week, firing=week in active_weeks))
        timing.append(120 if week in active_weeks else 70)
    frames.append(frame(final_week, final_week + 1))
    timing.append(1150)
    frame(0, 0, show_progress=False).save(ASSETS / "contribution-asteroids.png", optimize=True)
    frames[0].save(
        ASSETS / "contribution-asteroids.gif", save_all=True, append_images=frames[1:],
        duration=timing, loop=0, optimize=True,
    )
    print(f"Rendered {len(points)} calendar days, including {total} active days.")


if __name__ == "__main__":
    render(plot_points(load_calendar()))
