"""Render an asteroid scanner from the profile's public contribution calendar."""

from collections import Counter
from datetime import date, timedelta
from html.parser import HTMLParser
from pathlib import Path
from random import Random
from urllib.request import Request, urlopen

from PIL import Image, ImageDraw, ImageFont


LOGIN = "Aadishah17"
ASSETS = Path(__file__).resolve().parents[1] / "assets"
WIDTH, HEIGHT = 960, 296
GRID_X, GRID_Y, STEP = 66, 130, 16
ROW_STEP = 17
SHIP_Y = 102
LEVEL_COLORS = ("#273355", "#625bb2", "#7189ff", "#72e5f0", "#ffca76")
TEXT = "#f0f3ff"
MUTED = "#acb9da"
ACCENT = "#88edee"
SMALL = ImageFont.load_default(size=13)
TITLE = ImageFont.load_default(size=25)
NUMERAL = ImageFont.load_default(size=22)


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
        points.append((day, level, week, GRID_Y + row * ROW_STEP))
    return points


def x_for_week(week):
    return GRID_X + week * STEP


def make_background(points, total, busiest_week):
    image = Image.new("RGB", (WIDTH, HEIGHT))
    draw = ImageDraw.Draw(image)
    for y in range(HEIGHT):
        fade = 1 - y / (HEIGHT - 1)
        draw.line((0, y, WIDTH, y), fill=(9 + int(16 * fade), 13 + int(10 * fade), 28 + int(26 * fade)))
    for offset in (0, 20, 40):
        bounds = (-212 - offset, -169 - offset, 420 + offset, 305 + offset)
        draw.arc(bounds, 285, 356, fill="#31315c")

    draw.rounded_rectangle((18, 70, WIDTH - 19, 251), 10, fill="#0b1026", outline="#28365a")
    stars = Random(17)
    for _ in range(170):
        x, y = stars.randrange(30, WIDTH - 30), stars.randrange(94, 246)
        draw.point((x, y), fill="#1e2a4b")

    for index, label in enumerate(("Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat")):
        y = GRID_Y + index * ROW_STEP
        draw.text((28, y), label, anchor="lm", font=SMALL, fill=MUTED)
        draw.line((55, y, WIDTH - 33, y), fill="#131e39")

    for day, _, week, _ in points:
        if day.day != 1:
            continue
        x = x_for_week(week)
        draw.text((x, 80), day.strftime("%b").upper(), anchor="ma", font=SMALL, fill=MUTED)
        draw.line((x - 8, 115, x - 8, 239), fill="#26334f")

    first, last = points[0][0], points[-1][0]
    first_label = f"{first:%b} {first.day}, {first:%Y}"
    last_label = f"{last:%b} {last.day}, {last:%Y}"
    draw.text((24, 13), "Contribution Asteroids", font=TITLE, fill=TEXT)
    draw.text((25, 45), f"{first_label} to {last_label}", font=SMALL, fill=MUTED)
    for x, value, label in ((561, str(total), "ACTIVE DAYS"), (679, f"{busiest_week}/7", "BUSIEST WEEK")):
        draw.line((x - 12, 18, x - 12, 55), fill="#3d446d")
        draw.text((x, 10), value, font=NUMERAL, fill=TEXT)
        draw.text((x, 41), label, font=SMALL, fill=MUTED)

    draw.text((25, 270), "DAILY CONTRIBUTIONS", anchor="lm", font=SMALL, fill=MUTED)
    draw.text((180, 270), "LESS", anchor="lm", font=SMALL, fill=MUTED)
    for level, color in enumerate(LEVEL_COLORS):
        draw_asteroid(draw, 229 + level * 17, 270, level, color, level)
    draw.text((311, 270), "MORE", anchor="lm", font=SMALL, fill=MUTED)
    draw.text((WIDTH - 25, 270), f"@{LOGIN}", anchor="rm", font=SMALL, fill=MUTED)
    draw.rounded_rectangle((1, 1, WIDTH - 2, HEIGHT - 2), 15, outline="#384772")
    return image


def draw_asteroid(draw, x, y, level, color, variant):
    if level == 0:
        draw.rounded_rectangle((x - 2, y - 2, x + 2, y + 2), 1, fill=color)
        return
    size = 4 + (level + 1) // 2
    offset = variant % 3 - 1
    if level == 4:
        draw.ellipse((x - 7, y - 7, x + 7, y + 7), outline="#7a5b41")
    draw.polygon(
        [(x - size, y + offset), (x - size + 2, y - size + 1), (x + offset, y - size),
         (x + size, y - 2), (x + size - 1, y + size - 2), (x - 2, y + size)],
        fill=color,
    )
    draw.line((x - size + 2, y - 2, x + offset, y - size + 2), fill="#0b1026")


def draw_ship(draw, x, scanning):
    draw.line((x - 23, SHIP_Y, x - 8, SHIP_Y), fill="#b273e1", width=2)
    draw.line((x - 15, SHIP_Y, x - 7, SHIP_Y), fill="#ffc487", width=2)
    draw.polygon(
        [(x - 8, SHIP_Y - 8), (x + 1, SHIP_Y - 3), (x + 12, SHIP_Y),
         (x + 1, SHIP_Y + 3), (x - 8, SHIP_Y + 8), (x - 5, SHIP_Y)],
        fill="#e4e6ff",
    )
    draw.line((x - 4, SHIP_Y + 2, x + 6, SHIP_Y), fill=ACCENT, width=2)
    draw.line((x - 2, SHIP_Y - 1, x + 2, SHIP_Y - 1), fill="#434775", width=2)
    if scanning:
        draw.point((x, SHIP_Y + 7), fill=ACCENT)


def render(points):
    active_days = Counter(week for _, level, week, _ in points if level)
    total = sum(active_days.values())
    final_week = points[-1][2]
    background = make_background(points, total, max(active_days.values(), default=0))
    grid_bottom = GRID_Y + 6 * ROW_STEP + 7

    def frame(week, *, phase="scan"):
        image = background.copy()
        draw = ImageDraw.Draw(image)
        scanning = phase == "scan"
        moving = phase in ("scan", "flyby")
        x = x_for_week(week) - (STEP // 2 if phase == "flyby" else 0)

        if scanning:
            draw.rectangle((x - 7, SHIP_Y + 11, x + 7, grid_bottom), fill="#152a46")
            draw.line((x, SHIP_Y + 9, x, grid_bottom), fill="#446583")
        for day, level, day_week, y in points:
            cell_x = x_for_week(day_week)
            if level and scanning and day_week == week:
                draw.line((cell_x - 7, y, cell_x + 7, y), fill=ACCENT)
            draw_asteroid(draw, cell_x, y, level, LEVEL_COLORS[level], day.toordinal())

        draw.rounded_rectangle((801, 17, WIDTH - 24, 53), 7, fill="#101b34", outline="#3f5478")
        if moving:
            label = f"SCAN    {week + 1:02d} / {final_week + 1:02d}"
            draw_ship(draw, x, scanning)
            draw.line((811, 54, 811 + round(113 * (week + 1) / (final_week + 1)), 54), fill=ACCENT, width=2)
        else:
            label = "SCAN COMPLETE" if phase == "complete" else "YEAR AT A GLANCE"
        draw.text((869, 34), label, anchor="mm", font=SMALL, fill=ACCENT)
        return image

    frames = [frame(0, phase="overview")]
    timing = [850]
    for week in range(final_week + 1):
        frames.extend((frame(week, phase="flyby"), frame(week)))
        timing.extend((40, 110 if active_days[week] else 60))
    frames.append(frame(final_week, phase="complete"))
    timing.append(1450)
    frames[0].save(ASSETS / "contribution-asteroids.png", optimize=True)

    # A shared palette keeps stationary pixels the same color between frames.
    sample = Image.new("RGB", (WIDTH, HEIGHT * 3))
    for index, sample_frame in enumerate((frames[0], frames[2], frames[-1])):
        sample.paste(sample_frame, (0, HEIGHT * index))
    palette = sample.quantize(colors=192)
    gif_frames = [image.quantize(palette=palette, dither=Image.Dither.NONE) for image in frames]
    gif_frames[0].save(
        ASSETS / "contribution-asteroids.gif", save_all=True, append_images=gif_frames[1:],
        duration=timing, loop=0, optimize=True,
    )
    print(f"Rendered {len(points)} calendar days, including {total} active days.")


if __name__ == "__main__":
    render(plot_points(load_calendar()))
