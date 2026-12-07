"""
Vandalia Lanes — SQLite Database Layer
Manages:
  1. Active database (data/vandalia_active.db):
     - active_events, site_settings, admin_auth, admin_sessions,
       guest_reviews, google_reviews_cache, contact_messages, notification_logs
  2. Archived database (data/vandalia_archived.db):
     - archived_events (automatically populated once an active event finishes)
"""

from __future__ import annotations

import hashlib
import json
import os
import re
import secrets
import sqlite3
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
ACTIVE_DB_PATH = DATA_DIR / "vandalia_active.db"
ARCHIVE_DB_PATH = DATA_DIR / "vandalia_archived.db"

DEFAULT_ADMIN_PASSWORD = os.environ.get("VANDALIA_ADMIN_PASSWORD", "VandaliaAdmin2024!")

DEFAULT_MENU = [
    {
        "id": "burgers",
        "filterKey": "burgers",
        "title": "Burgers with Fries",
        "note": "All burgers served with fries unless noted",
        "items": [
            {
                "name": "Hamburger",
                "price": "$8.00",
                "desc": "Classic hand-pattied burger with L, T, O, P.",
                "addons": ["Add Cheese +$0.50", "Swiss +$1.00", "Extra Patty +$2.00", "Add Egg +$1.00"],
            },
            {
                "name": "Bacon Cheeseburger",
                "price": "$10.00",
                "desc": "Crispy bacon and melted American cheese.",
                "badge": "Popular",
            },
            {
                "name": "Mushroom Swiss",
                "price": "$9.50",
                "desc": "Sauteed mushrooms topped with melted Swiss cheese.",
            },
            {
                "name": "Patty Melt on Rye",
                "price": "$9.00",
                "desc": "Savory grilled burger patty and melted cheese on toasted rye.",
            },
            {
                "name": "Pork Burger",
                "price": "$8.00",
                "desc": "Seasoned hometown pork burger served with L, T, O, P.",
                "addons": ["Add Cheese +$0.50", "Swiss +$1.00"],
            },
            {
                "name": "Hamburger (No Fries)",
                "price": "$6.50",
                "desc": "Just the burger with L, T, O, P.",
            },
        ],
    },
    {
        "id": "sandwiches",
        "filterKey": "sandwiches",
        "title": "Sandwiches with Fries",
        "note": "Served hot with golden fries",
        "items": [
            {
                "name": "Chicken Breast",
                "price": "$9.00",
                "desc": "Choice of Grilled or Fried chicken breast with L, T, O, P.",
                "addons": ["Add Cheese +$0.50", "Swiss +$1.00"],
            },
            {
                "name": "Fish Sandwich",
                "price": "$9.00",
                "desc": "Crispy fish fillet served with L, T, O, P.",
            },
            {
                "name": "1/2 Pork Tenderloin",
                "price": "$9.00",
                "desc": "Served on Texas Toast or a Bun with L, T, O, P.",
                "badge": "Local Hit",
            },
            {
                "name": "Club Sandwich",
                "price": "$10.00",
                "desc": "Stacked high with bacon, ham, and turkey on toasted bread.",
            },
            {
                "name": "BLT",
                "price": "$8.00",
                "desc": "Crispy bacon, fresh lettuce, and tomato on Texas Toast.",
            },
            {
                "name": "Chili Dogs with Cheese",
                "price": "$8.00",
                "desc": "Hearty chili dogs smothered in melted cheese.",
            },
        ],
    },
    {
        "id": "baskets",
        "filterKey": "baskets-kids",
        "title": "Baskets with Fries",
        "note": "Choose Fried, BBQ, or Buffalo Style",
        "items": [
            {
                "name": "2-Piece Chicken Strips",
                "price": "$7.00",
                "desc": "Two tender chicken strips — Fried, BBQ, or Buffalo style — with fries.",
            },
            {
                "name": "4-Piece Chicken Strips",
                "price": "$12.00",
                "desc": "Four tender chicken strips — Fried, BBQ, or Buffalo style — with fries.",
            },
        ],
    },
    {
        "id": "kids",
        "filterKey": "baskets-kids",
        "title": "Kids Menu with Fries",
        "note": "Great for young bowlers",
        "items": [
            {"name": "Kids Cheeseburger", "price": "$6.00", "desc": "Served with a side of fries."},
            {"name": "Kids Hot Dog", "price": "$6.00", "desc": "Served with a side of fries."},
            {"name": "6-Piece Chicken Nuggets", "price": "$6.00", "desc": "Served with a side of fries."},
            {"name": "Grilled Cheese", "price": "$6.00", "desc": "Melted American cheese on toasted bread with fries."},
        ],
    },
    {
        "id": "omelettes",
        "filterKey": "breakfast",
        "title": "Breakfast — Omelettes",
        "note": "Served with Hashbrowns & Toast (6:30 a.m. - 11:00 a.m. when operating)",
        "items": [
            {
                "name": "Denver Omelette",
                "price": "$9.00",
                "desc": "Ham, onions, bell pepper, and cheese. Served with hashbrowns and toast.",
            },
            {
                "name": "Veggie Omelette",
                "price": "$8.00",
                "desc": "Onions, bell peppers, mushrooms, cheese, and tomato with hashbrowns and toast.",
            },
            {
                "name": "Farmers Omelette",
                "price": "$10.00",
                "desc": "Loaded with ham, bacon, sausage, cheese, and onion with hashbrowns and toast.",
                "badge": "Hearty",
            },
        ],
    },
    {
        "id": "breakfast-favorites",
        "filterKey": "breakfast",
        "title": "Breakfast — Plates, Pancakes & More",
        "note": "Cooked fresh in our diner kitchen",
        "items": [
            {
                "name": "Vandalia Special",
                "price": "$7.50",
                "desc": "2 eggs, choice of sausage, bacon, or ham, hashbrowns, and toast or biscuit.",
                "addons": ["Add 2 Pancakes +$2.00"],
                "badge": "Signature",
            },
            {
                "name": "Breakfast Bowl",
                "price": "$8.50",
                "desc": "Your choice of 2 eggs, hashbrowns, choice of sausage, bacon, or ham, and cheese. Served with toast.",
            },
            {"name": "Mini Stack Pancakes", "price": "$3.00", "desc": "Fluffy golden griddle pancakes."},
            {"name": "Full Stack Pancakes", "price": "$5.00", "desc": "A generous full stack of fluffy griddle pancakes."},
            {"name": "French Toast", "price": "$4.00", "desc": "Golden griddled French toast."},
            {
                "name": "Breakfast Burrito",
                "price": "$5.00",
                "desc": "Choice of ham, bacon, sausage, or chorizo with eggs, hashbrowns, and salsa.",
            },
            {
                "name": "Biscuits & Gravy (1 or 2)",
                "price": "$3 / $5",
                "desc": "Warm biscuits topped with homestyle country gravy — single ($3.00) or double ($5.00).",
            },
        ],
    },
    {
        "id": "breakfast-alacarte",
        "filterKey": "breakfast",
        "title": "Breakfast — A La Carte",
        "note": "Build your own morning plate",
        "items": [
            {"name": "Egg (1)", "price": "$1.00", "desc": "Cooked to order."},
            {"name": "2pc Bacon", "price": "$1.50", "desc": "Two crisp strips of bacon."},
            {"name": "2pc Sausage", "price": "$1.50", "desc": "Two savory breakfast sausage links or patties."},
            {"name": "Toast", "price": "$1.00", "desc": "Warm buttered toast."},
            {"name": "Oatmeal", "price": "$3.00", "desc": "Warm bowl of homestyle oatmeal."},
            {"name": "Biscuit", "price": "$1.00", "desc": "Fresh warm biscuit."},
        ],
    },
    {
        "id": "specials-drinks",
        "filterKey": "specials",
        "title": "Weekly Specials, Catering & Drinks",
        "note": "Call (573) 828-7731 for daily availability & party spreads",
        "items": [
            {
                "name": "Friday Fish Fry",
                "price": "$10.00",
                "desc": "Our famous Friday special: two golden fillets served with your choice of two sides.",
                "badge": "Fan Favorite",
            },
            {
                "name": "Hometown Dinner Plates",
                "price": "$10 - $12",
                "desc": "Rotating homestyle comfort dinners such as stuffed peppers, BBQ chicken, mashed potatoes & gravy, green beans, and hot biscuits.",
                "image": "assets/images/dinner-plate.jpg",
            },
            {
                "name": "Party Catering & Taco Bar",
                "price": "Custom",
                "desc": "Hot buffet spreads and taco bars available for booked parties and group gatherings.",
                "image": "assets/images/party-spread.jpg",
            },
            {"name": "Coffee", "price": "$1.50", "desc": "Freshly brewed hot diner coffee."},
            {"name": "Orange Juice", "price": "$2.00", "desc": "Chilled glass of orange juice."},
            {"name": "Milk", "price": "$1.50", "desc": "Cold glass of milk."},
            {
                "name": "Cold Bottled & Canned Drinks",
                "price": "Ask Bar",
                "desc": "Ice-cold sodas, seltzers, and domestic beers stocked in our cooler.",
                "image": "assets/images/cold-drinks.jpg",
            },
        ],
    },
]

DEFAULT_GALLERY = [
    {
        "url": "assets/images/community-group.jpg",
        "title": "Group & Youth Nights",
        "caption": "Teams, schools, and birthday parties right on the lanes",
    },
    {
        "url": "assets/images/exterior-sign.jpg",
        "title": "1201 Highway P",
        "caption": "Our welcoming front entrance in Vandalia, MO",
    },
    {
        "url": "assets/images/dinner-plate.jpg",
        "title": "Homestyle Dinner Plates",
        "caption": "Scratch-made comfort specials ($10-$12)",
    },
    {
        "url": "assets/images/bbq-chicken.jpg",
        "title": "BBQ Chicken & Sides",
        "caption": "Savory specials fresh from the kitchen",
    },
    {
        "url": "assets/images/party-spread.jpg",
        "title": "Party Catering & Taco Bars",
        "caption": "Custom hot food spreads for private events",
    },
    {
        "url": "assets/images/cold-drinks.jpg",
        "title": "Ice-Cold Cooler",
        "caption": "Refreshing drinks to pair with your games",
    },
]

DEFAULT_SITE_SETTINGS: dict[str, Any] = {
    "scheduling_coming_soon": "true",
    "reviews_coming_soon": "true",
    "status_banner": "Private Parties & Booked Events Welcome — Call or check Facebook for latest open-play status",
    "booking_notice": "Vandalia Lanes has been listed as closed until further notice for general walk-ins while operating for booked parties and private events. Submitting a request saves it directly to our active schedule and alerts our team.",
    "special_banner_title": "Famous $10 Friday Fish Fry & Daily Dinner Plates ($10–$12)",
    "special_banner_desc": "Enjoy two crispy fillets with two sides every Friday Fish Fry, plus rotating comfort dinner plates, BBQ chicken, party taco bars, and weekend breakfast (6:30 a.m. – 11:00 a.m. when operating).",
    "owners_title": "Local Ownership & Hospitality",
    "owners_bio": "Vandalia Lanes is locally owned and operated by dedicated Vandalia community members who reopened the center and kitchen in 2024 with a passion for keeping small-town recreation and homestyle cooking alive.",
    "owners_quote": "From hosting neighborhood birthday parties and youth nights to flipping fresh burgers and brewing hot coffee at 6:30 a.m., the owners take pride in greeting every guest like family.",
    "hours_mon_thu": "11:00 AM - 9:00 PM",
    "hours_fri_sat": "11:00 AM - 10:00 PM",
    "hours_sun": "12:00 PM - 6:00 PM",
    "hours_breakfast": "6:30 AM - 11:00 AM",
    "lane_rate_per_hour": "20.00",
    "shoe_rental_rate": "3.00",
    "company_email": "wb1075@rallstech.com",
    "company_phone_sms": "+15738287731",
    "sms_gateway_email": "",
    "smtp_host": "",
    "smtp_port": "587",
    "smtp_user": "",
    "smtp_pass": "",
    "smtp_from": "",
    "twilio_account_sid": "",
    "twilio_auth_token": "",
    "twilio_from_number": "",
    "google_places_api_key": "",
    "google_place_id": "",
    "google_reviews_url": "https://www.google.com/search?kgmid=%2Fg%2F11w9lgc_43",
    "menu_json": json.dumps(DEFAULT_MENU),
    "gallery_json": json.dumps(DEFAULT_GALLERY),
}

DEFAULT_REVIEWS = [
    {
        "name": "Melissa R.",
        "rating": 5,
        "category": "Food & Diner",
        "date_label": "Google Review",
        "source": "google",
        "text": "The $10 Friday Fish Fry is hands-down one of the best deals in town. Two big fillets, hot sides, and super friendly folks running the counter!",
    },
    {
        "name": "Derek H.",
        "rating": 5,
        "category": "Private Party",
        "date_label": "Google Review",
        "source": "google",
        "text": "Booked lanes here for our daughter's birthday party and it was awesome. Having the whole family together with burgers, chicken strips, and bowling made it effortless.",
    },
    {
        "name": "Brenda K.",
        "rating": 5,
        "category": "Food & Diner",
        "date_label": "Google Review",
        "source": "google",
        "text": "Stopped in for the Vandalia Special breakfast and coffee. Everything came out piping hot, generous portions, and you can't beat the hometown prices.",
    },
    {
        "name": "Cody W.",
        "rating": 5,
        "category": "Bowling",
        "date_label": "Google Review",
        "source": "google",
        "text": "Love the classic 8-lane feel and the Hall of Fame wall. Clean seating, good lanes, and a half pork tenderloin sandwich between games hits the spot.",
    },
    {
        "name": "Tanya L.",
        "rating": 4,
        "category": "Atmosphere",
        "date_label": "Google Review",
        "source": "google",
        "text": "Such a warm, welcoming small-town spot. Everyone treats you like a neighbor. Definitely recommend calling ahead to book a party or check hours!",
    },
    {
        "name": "Greg S.",
        "rating": 5,
        "category": "Food & Diner",
        "date_label": "Google Review",
        "source": "google",
        "text": "The Bacon Cheeseburger, stuffed pepper dinner plate, and BBQ chicken are legit homestyle diner food — fresh, generous, and served hot.",
    },
]


def get_active_conn() -> sqlite3.Connection:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(ACTIVE_DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def get_archive_conn() -> sqlite3.Connection:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(ARCHIVE_DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def hash_password(password: str, salt: str | None = None) -> tuple[str, str]:
    if salt is None:
        salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
    return salt, dk.hex()


def verify_password(password: str, salt: str, expected_hash: str) -> bool:
    _, candidate = hash_password(password, salt)
    return secrets.compare_digest(candidate, expected_hash)


def parse_event_window(event_date: str, event_time: str, duration: str) -> tuple[str, str]:
    """Compute (start_iso, end_iso) timestamps for overlap & auto-archive checks."""
    hours = 2
    m = re.search(r"(\d+)", duration or "")
    if m:
        hours = max(1, min(12, int(m.group(1))))

    try:
        start_dt = datetime.strptime(f"{event_date} {event_time.strip()}", "%Y-%m-%d %I:%M %p")
    except ValueError:
        try:
            start_dt = datetime.strptime(event_date, "%Y-%m-%d").replace(hour=15, minute=0)
        except ValueError:
            start_dt = datetime.now() + timedelta(days=1)

    end_dt = start_dt + timedelta(hours=hours)
    return start_dt.isoformat(timespec="seconds"), end_dt.isoformat(timespec="seconds")


def parse_event_end_iso(event_date: str, event_time: str, duration: str) -> str:
    return parse_event_window(event_date, event_time, duration)[1]


TOTAL_LANES = 8
STANDARD_TIME_SLOTS = ["11:00 AM", "1:00 PM", "3:00 PM", "5:00 PM", "6:30 PM", "8:00 PM"]


def get_overlapping_booked_lanes(event_date: str, event_time: str, duration: str, exclude_id: str | None = None) -> int:
    """
    Compute the peak number of lanes already booked during [start, end)
    across all non-cancelled active events. Never lets overlapping bookings exceed 8 lanes.
    """
    auto_archive_past_events()
    req_start, req_end = parse_event_window(event_date, event_time, duration)
    if not req_start or not req_end:
        return 0

    with get_active_conn() as conn:
        rows = conn.execute(
            """
            SELECT id, event_date, event_time, duration, event_end_iso, lanes, status
            FROM active_events
            WHERE status != 'Cancelled' AND event_date = ?
            """,
            (event_date,),
        ).fetchall()

    # Sweep-line over overlapping intervals to find peak concurrent lanes
    points: list[tuple[str, int]] = []
    for r in rows:
        if exclude_id and r["id"] == exclude_id:
            continue
        r_start, r_end = parse_event_window(r["event_date"], r["event_time"], r["duration"])
        # Overlap exists iff r_start < req_end and r_end > req_start
        if r_start < req_end and r_end > req_start:
            ov_start = max(r_start, req_start)
            ov_end = min(r_end, req_end)
            lanes = int(r["lanes"] or 0)
            points.append((ov_start, lanes))
            points.append((ov_end, -lanes))

    # Sort by timestamp; process departures (-lanes) before arrivals (+lanes) at exact same boundary
    points.sort(key=lambda x: (x[0], x[1]))
    running = 0
    peak = 0
    for _, delta in points:
        running += delta
        if running > peak:
            peak = running
    return min(TOTAL_LANES, peak)


def get_date_availability(event_date: str, selected_time: str = "3:00 PM", duration: str = "2 Hours") -> dict[str, Any]:
    booked_selected = get_overlapping_booked_lanes(event_date, selected_time, duration)
    slots: dict[str, dict[str, int]] = {}
    for slot in STANDARD_TIME_SLOTS:
        b = get_overlapping_booked_lanes(event_date, slot, duration)
        slots[slot] = {"booked": b, "remaining": max(0, TOTAL_LANES - b)}
    return {
        "total_lanes": TOTAL_LANES,
        "date": event_date,
        "time": selected_time,
        "duration": duration,
        "booked_lanes": booked_selected,
        "remaining_lanes": max(0, TOTAL_LANES - booked_selected),
        "slots": slots,
    }


def check_booking_spam(guest_phone: str, guest_token: str, event_date: str, event_time: str) -> str | None:
    """Return an error string if this looks like duplicate/spam booking, else None."""
    digits = re.sub(r"\D", "", guest_phone or "")
    cutoff_recent = (datetime.now() - timedelta(seconds=60)).isoformat(timespec="seconds")
    cutoff_window = (datetime.now() - timedelta(minutes=15)).isoformat(timespec="seconds")

    with get_active_conn() as conn:
        # 1. Exact duplicate slot by same phone
        rows = conn.execute(
            "SELECT guest_phone, created_at, event_date, event_time, guest_token FROM active_events WHERE status != 'Cancelled'"
        ).fetchall()

    recent_by_user = 0
    for r in rows:
        r_digits = re.sub(r"\D", "", r["guest_phone"] or "")
        same_person = (digits and r_digits == digits) or (guest_token and r["guest_token"] == guest_token)
        if not same_person:
            continue
        if r["event_date"] == event_date and r["event_time"] == event_time:
            return "You already have an active appointment scheduled for this exact date and time."
        if r["created_at"] >= cutoff_recent:
            return "Please wait a moment before scheduling another appointment."
        if r["created_at"] >= cutoff_window:
            recent_by_user += 1

    if recent_by_user >= 3:
        return "Too many appointments scheduled in a short time. Please call (573) 828-7731 for multiple group bookings."
    return None


def init_databases() -> None:
    with get_active_conn() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS active_events (
                id TEXT PRIMARY KEY,
                created_at TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'Pending Confirmation',
                event_type TEXT NOT NULL,
                event_date TEXT NOT NULL,
                event_time TEXT NOT NULL,
                duration TEXT NOT NULL,
                event_end_iso TEXT NOT NULL,
                lanes INTEGER NOT NULL,
                bowlers INTEGER NOT NULL,
                food_json TEXT NOT NULL DEFAULT '[]',
                guest_name TEXT NOT NULL,
                guest_phone TEXT NOT NULL,
                guest_email TEXT NOT NULL DEFAULT '',
                notes TEXT NOT NULL DEFAULT '',
                admin_notes TEXT NOT NULL DEFAULT '',
                guest_token TEXT NOT NULL DEFAULT '',
                shoe_rentals INTEGER NOT NULL DEFAULT 0,
                estimated_total REAL NOT NULL DEFAULT 0.0
            );

            CREATE TABLE IF NOT EXISTS site_settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS admin_auth (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                password_salt TEXT NOT NULL,
                password_hash TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS admin_sessions (
                token TEXT PRIMARY KEY,
                created_at TEXT NOT NULL,
                expires_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS guest_reviews (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                rating INTEGER NOT NULL,
                category TEXT NOT NULL,
                date_label TEXT NOT NULL,
                source TEXT NOT NULL DEFAULT 'website',
                text TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS google_reviews_cache (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                fetched_at TEXT NOT NULL,
                rating REAL,
                total_ratings INTEGER,
                reviews_json TEXT NOT NULL DEFAULT '[]'
            );

            CREATE TABLE IF NOT EXISTS contact_messages (
                id TEXT PRIMARY KEY,
                created_at TEXT NOT NULL,
                name TEXT NOT NULL,
                contact TEXT NOT NULL,
                topic TEXT NOT NULL,
                message TEXT NOT NULL,
                is_read INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS notification_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                created_at TEXT NOT NULL,
                booking_id TEXT NOT NULL,
                channel TEXT NOT NULL,
                recipient TEXT NOT NULL,
                status TEXT NOT NULL,
                subject TEXT NOT NULL DEFAULT '',
                body_preview TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS announcements (
                id TEXT PRIMARY KEY,
                created_at TEXT NOT NULL,
                type TEXT NOT NULL DEFAULT 'General Announcement',
                title TEXT NOT NULL,
                message TEXT NOT NULL,
                image_url TEXT NOT NULL DEFAULT '',
                affected_dates TEXT NOT NULL DEFAULT '',
                adjusted_hours TEXT NOT NULL DEFAULT '',
                expires_at TEXT NOT NULL,
                priority TEXT NOT NULL DEFAULT 'featured',
                cta_type TEXT NOT NULL DEFAULT 'auto'
            );
            """
        )

        # Migrate existing active_events columns if DB was created earlier
        existing_cols = {r[1] for r in conn.execute("PRAGMA table_info(active_events)").fetchall()}
        if "guest_token" not in existing_cols:
            conn.execute("ALTER TABLE active_events ADD COLUMN guest_token TEXT NOT NULL DEFAULT ''")
        if "shoe_rentals" not in existing_cols:
            conn.execute("ALTER TABLE active_events ADD COLUMN shoe_rentals INTEGER NOT NULL DEFAULT 0")
        if "estimated_total" not in existing_cols:
            conn.execute("ALTER TABLE active_events ADD COLUMN estimated_total REAL NOT NULL DEFAULT 0.0")

        ann_cols = {r[1] for r in conn.execute("PRAGMA table_info(announcements)").fetchall()}
        if "priority" not in ann_cols:
            conn.execute("ALTER TABLE announcements ADD COLUMN priority TEXT NOT NULL DEFAULT 'featured'")
        if "cta_type" not in ann_cols:
            conn.execute("ALTER TABLE announcements ADD COLUMN cta_type TEXT NOT NULL DEFAULT 'auto'")

        # Seed single admin account if not present
        row = conn.execute("SELECT id FROM admin_auth WHERE id = 1").fetchone()
        if not row:
            salt, pw_hash = hash_password(DEFAULT_ADMIN_PASSWORD)
            conn.execute(
                "INSERT INTO admin_auth (id, password_salt, password_hash, updated_at) VALUES (1, ?, ?, ?)",
                (salt, pw_hash, datetime.now().isoformat(timespec="seconds")),
            )

        # Seed default settings (do not overwrite existing customizations)
        for k, v in DEFAULT_SITE_SETTINGS.items():
            conn.execute(
                "INSERT OR IGNORE INTO site_settings (key, value) VALUES (?, ?)",
                (k, str(v)),
            )

        # Seed default community reviews if table is empty
        rev_count = conn.execute("SELECT COUNT(*) FROM guest_reviews").fetchone()[0]
        if rev_count == 0:
            now_iso = datetime.now().isoformat(timespec="seconds")
            for r in DEFAULT_REVIEWS:
                conn.execute(
                    """
                    INSERT INTO guest_reviews (name, rating, category, date_label, source, text, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (r["name"], r["rating"], r["category"], r["date_label"], r["source"], r["text"], now_iso),
                )

    with get_archive_conn() as aconn:
        aconn.executescript(
            """
            CREATE TABLE IF NOT EXISTS archived_events (
                id TEXT PRIMARY KEY,
                created_at TEXT NOT NULL,
                archived_at TEXT NOT NULL,
                archived_reason TEXT NOT NULL,
                status TEXT NOT NULL,
                event_type TEXT NOT NULL,
                event_date TEXT NOT NULL,
                event_time TEXT NOT NULL,
                duration TEXT NOT NULL,
                event_end_iso TEXT NOT NULL,
                lanes INTEGER NOT NULL,
                bowlers INTEGER NOT NULL,
                food_json TEXT NOT NULL DEFAULT '[]',
                guest_name TEXT NOT NULL,
                guest_phone TEXT NOT NULL,
                guest_email TEXT NOT NULL DEFAULT '',
                notes TEXT NOT NULL DEFAULT '',
                admin_notes TEXT NOT NULL DEFAULT '',
                guest_token TEXT NOT NULL DEFAULT '',
                shoe_rentals INTEGER NOT NULL DEFAULT 0,
                estimated_total REAL NOT NULL DEFAULT 0.0
            );
            """
        )
        arch_cols = {r[1] for r in aconn.execute("PRAGMA table_info(archived_events)").fetchall()}
        if "guest_token" not in arch_cols:
            aconn.execute("ALTER TABLE archived_events ADD COLUMN guest_token TEXT NOT NULL DEFAULT ''")
        if "shoe_rentals" not in arch_cols:
            aconn.execute("ALTER TABLE archived_events ADD COLUMN shoe_rentals INTEGER NOT NULL DEFAULT 0")
        if "estimated_total" not in arch_cols:
            aconn.execute("ALTER TABLE archived_events ADD COLUMN estimated_total REAL NOT NULL DEFAULT 0.0")


def auto_archive_past_events() -> int:
    """Move any active events whose end time has passed into the archived SQLite database."""
    now_iso = datetime.now().isoformat(timespec="seconds")
    moved = 0
    with get_active_conn() as conn, get_archive_conn() as aconn:
        past_rows = conn.execute(
            "SELECT * FROM active_events WHERE event_end_iso <= ?",
            (now_iso,),
        ).fetchall()

        for row in past_rows:
            aconn.execute(
                """
                INSERT OR REPLACE INTO archived_events (
                    id, created_at, archived_at, archived_reason, status, event_type,
                    event_date, event_time, duration, event_end_iso, lanes, bowlers,
                    food_json, guest_name, guest_phone, guest_email, notes, admin_notes
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    row["id"],
                    row["created_at"],
                    now_iso,
                    "Completed (Auto-Archived)",
                    "Completed" if row["status"] != "Cancelled" else "Cancelled",
                    row["event_type"],
                    row["event_date"],
                    row["event_time"],
                    row["duration"],
                    row["event_end_iso"],
                    row["lanes"],
                    row["bowlers"],
                    row["food_json"],
                    row["guest_name"],
                    row["guest_phone"],
                    row["guest_email"],
                    row["notes"],
                    row["admin_notes"],
                ),
            )
            conn.execute("DELETE FROM active_events WHERE id = ?", (row["id"],))
            moved += 1

    return moved


def serialize_event(row: sqlite3.Row, archived: bool = False) -> dict[str, Any]:
    data = dict(row)
    try:
        data["food"] = json.loads(data.get("food_json") or "[]")
    except json.JSONDecodeError:
        data["food"] = []
    data["archived"] = archived
    return data


def calculate_booking_cost(lanes: int, duration: str, shoe_rentals: int = 0) -> dict[str, Any]:
    settings = get_all_settings()
    lane_rate = float(settings.get("lane_rate_per_hour") or 20.0)
    shoe_rate = float(settings.get("shoe_rental_rate") or 3.0)
    hours = 2
    m = re.search(r"(\d+)", duration or "")
    if m:
        hours = max(1, min(12, int(m.group(1))))
    lane_subtotal = round(lanes * hours * lane_rate, 2)
    shoe_subtotal = round(max(0, shoe_rentals) * shoe_rate, 2)
    total = round(lane_subtotal + shoe_subtotal, 2)
    return {
        "hours": hours,
        "lane_rate": lane_rate,
        "shoe_rate": shoe_rate,
        "lane_subtotal": lane_subtotal,
        "shoe_subtotal": shoe_subtotal,
        "estimated_total": total,
    }


def create_booking(payload: dict[str, Any], guest_token: str = "") -> dict[str, Any]:
    booking_id = "VL-" + datetime.now().strftime("%m%d") + "-" + secrets.token_hex(2).upper()
    created_at = datetime.now().isoformat(timespec="seconds")
    event_date = str(payload.get("date", "")).strip()
    event_time = str(payload.get("time", "3:00 PM")).strip()
    duration = str(payload.get("duration", "2 Hours")).strip()
    event_end_iso = parse_event_end_iso(event_date, event_time, duration)
    food_list = payload.get("food") or []
    if not isinstance(food_list, list):
        food_list = []

    lanes = max(1, min(8, int(payload.get("lanes", 2))))
    bowlers = max(1, min(64, int(payload.get("bowlers", 6))))
    shoe_rentals = max(0, min(64, int(payload.get("shoeRentals", 0) or 0)))
    cost = calculate_booking_cost(lanes, duration, shoe_rentals)

    record = {
        "id": booking_id,
        "created_at": created_at,
        "status": "Pending Confirmation",
        "event_type": str(payload.get("eventType", "Private Party / Birthday")).strip(),
        "event_date": event_date,
        "event_time": event_time,
        "duration": duration,
        "event_end_iso": event_end_iso,
        "lanes": lanes,
        "bowlers": bowlers,
        "food_json": json.dumps(food_list),
        "guest_name": str(payload.get("guestName", "")).strip(),
        "guest_phone": str(payload.get("guestPhone", "")).strip(),
        "guest_email": str(payload.get("guestEmail", "")).strip(),
        "notes": str(payload.get("notes", "")).strip(),
        "admin_notes": "",
        "guest_token": guest_token,
        "shoe_rentals": shoe_rentals,
        "estimated_total": cost["estimated_total"],
    }

    with get_active_conn() as conn:
        conn.execute(
            """
            INSERT INTO active_events (
                id, created_at, status, event_type, event_date, event_time,
                duration, event_end_iso, lanes, bowlers, food_json,
                guest_name, guest_phone, guest_email, notes, admin_notes,
                guest_token, shoe_rentals, estimated_total
            ) VALUES (
                :id, :created_at, :status, :event_type, :event_date, :event_time,
                :duration, :event_end_iso, :lanes, :bowlers, :food_json,
                :guest_name, :guest_phone, :guest_email, :notes, :admin_notes,
                :guest_token, :shoe_rentals, :estimated_total
            )
            """,
            record,
        )

    record["food"] = food_list
    record["cost_breakdown"] = cost
    return record


def list_guest_active_events(guest_token: str) -> list[dict[str, Any]]:
    """Return ONLY active upcoming events belonging to this visitor's cookie token."""
    if not guest_token:
        return []
    auto_archive_past_events()
    with get_active_conn() as conn:
        rows = conn.execute(
            """
            SELECT id, created_at, status, event_type, event_date, event_time,
                   duration, lanes, bowlers, food_json, guest_name, guest_phone,
                   guest_email, notes, shoe_rentals, estimated_total
            FROM active_events
            WHERE guest_token = ?
            ORDER BY event_date ASC, event_time ASC
            """,
            (guest_token,),
        ).fetchall()
        return [serialize_event(r, archived=False) for r in rows]


def list_all_events() -> dict[str, list[dict[str, Any]]]:
    auto_archive_past_events()
    with get_active_conn() as conn:
        active = [
            serialize_event(r, archived=False)
            for r in conn.execute(
                "SELECT * FROM active_events ORDER BY event_date ASC, event_time ASC"
            ).fetchall()
        ]
    with get_archive_conn() as aconn:
        archived = [
            serialize_event(r, archived=True)
            for r in aconn.execute(
                "SELECT * FROM archived_events ORDER BY archived_at DESC"
            ).fetchall()
        ]
    return {"active": active, "archived": archived}


def archive_event_manual(event_id: str, reason: str = "Archived by Admin") -> bool:
    now_iso = datetime.now().isoformat(timespec="seconds")
    with get_active_conn() as conn, get_archive_conn() as aconn:
        row = conn.execute("SELECT * FROM active_events WHERE id = ?", (event_id,)).fetchone()
        if not row:
            return False
        aconn.execute(
            """
            INSERT OR REPLACE INTO archived_events (
                id, created_at, archived_at, archived_reason, status, event_type,
                event_date, event_time, duration, event_end_iso, lanes, bowlers,
                food_json, guest_name, guest_phone, guest_email, notes, admin_notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                row["id"],
                row["created_at"],
                now_iso,
                reason,
                row["status"],
                row["event_type"],
                row["event_date"],
                row["event_time"],
                row["duration"],
                row["event_end_iso"],
                row["lanes"],
                row["bowlers"],
                row["food_json"],
                row["guest_name"],
                row["guest_phone"],
                row["guest_email"],
                row["notes"],
                row["admin_notes"],
            ),
        )
        conn.execute("DELETE FROM active_events WHERE id = ?", (event_id,))
        return True


def restore_archived_event(event_id: str) -> bool:
    with get_active_conn() as conn, get_archive_conn() as aconn:
        row = aconn.execute("SELECT * FROM archived_events WHERE id = ?", (event_id,)).fetchone()
        if not row:
            return False
        # Push end_iso forward by 24h if already in past so it doesn't immediately re-archive
        now_iso = datetime.now().isoformat(timespec="seconds")
        end_iso = row["event_end_iso"]
        if end_iso <= now_iso:
            end_iso = (datetime.now() + timedelta(days=1)).isoformat(timespec="seconds")
        conn.execute(
            """
            INSERT OR REPLACE INTO active_events (
                id, created_at, status, event_type, event_date, event_time,
                duration, event_end_iso, lanes, bowlers, food_json,
                guest_name, guest_phone, guest_email, notes, admin_notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                row["id"],
                row["created_at"],
                "Confirmed",
                row["event_type"],
                row["event_date"],
                row["event_time"],
                row["duration"],
                end_iso,
                row["lanes"],
                row["bowlers"],
                row["food_json"],
                row["guest_name"],
                row["guest_phone"],
                row["guest_email"],
                row["notes"],
                row["admin_notes"],
            ),
        )
        aconn.execute("DELETE FROM archived_events WHERE id = ?", (event_id,))
        return True


def update_active_event(event_id: str, updates: dict[str, Any]) -> bool:
    allowed = {"status", "event_date", "event_time", "duration", "lanes", "bowlers", "admin_notes", "notes"}
    fields = {k: v for k, v in updates.items() if k in allowed}
    if not fields:
        return False

    with get_active_conn() as conn:
        row = conn.execute("SELECT * FROM active_events WHERE id = ?", (event_id,)).fetchone()
        if not row:
            return False
        new_date = fields.get("event_date", row["event_date"])
        new_time = fields.get("event_time", row["event_time"])
        new_dur = fields.get("duration", row["duration"])
        fields["event_end_iso"] = parse_event_end_iso(new_date, new_time, new_dur)

        set_clause = ", ".join(f"{k} = ?" for k in fields)
        values = list(fields.values()) + [event_id]
        conn.execute(f"UPDATE active_events SET {set_clause} WHERE id = ?", values)
        return True


def delete_event(event_id: str) -> bool:
    deleted = False
    with get_active_conn() as conn:
        cur = conn.execute("DELETE FROM active_events WHERE id = ?", (event_id,))
        if cur.rowcount > 0:
            deleted = True
    with get_archive_conn() as aconn:
        cur = aconn.execute("DELETE FROM archived_events WHERE id = ?", (event_id,))
        if cur.rowcount > 0:
            deleted = True
    return deleted


def get_all_settings() -> dict[str, str]:
    with get_active_conn() as conn:
        rows = conn.execute("SELECT key, value FROM site_settings").fetchall()
        data = dict(DEFAULT_SITE_SETTINGS)
        for r in rows:
            data[r["key"]] = r["value"]
        return data


def update_settings(updates: dict[str, Any]) -> dict[str, str]:
    with get_active_conn() as conn:
        for k, v in updates.items():
            if k in DEFAULT_SITE_SETTINGS:
                val = json.dumps(v) if isinstance(v, (dict, list)) else str(v)
                conn.execute(
                    "INSERT OR REPLACE INTO site_settings (key, value) VALUES (?, ?)",
                    (k, val),
                )
    return get_all_settings()


def check_admin_password(password: str) -> bool:
    with get_active_conn() as conn:
        row = conn.execute("SELECT password_salt, password_hash FROM admin_auth WHERE id = 1").fetchone()
        if not row:
            return False
        return verify_password(password, row["password_salt"], row["password_hash"])


def change_admin_password(new_password: str) -> None:
    salt, pw_hash = hash_password(new_password)
    with get_active_conn() as conn:
        conn.execute(
            "UPDATE admin_auth SET password_salt = ?, password_hash = ?, updated_at = ? WHERE id = 1",
            (salt, pw_hash, datetime.now().isoformat(timespec="seconds")),
        )


def create_admin_session(remember_days: int = 30) -> str:
    token = secrets.token_urlsafe(32)
    now = datetime.now()
    expires = now + timedelta(days=remember_days)
    with get_active_conn() as conn:
        conn.execute(
            "INSERT INTO admin_sessions (token, created_at, expires_at) VALUES (?, ?, ?)",
            (token, now.isoformat(timespec="seconds"), expires.isoformat(timespec="seconds")),
        )
    return token


def validate_admin_session(token: str | None) -> bool:
    if not token:
        return False
    now_iso = datetime.now().isoformat(timespec="seconds")
    with get_active_conn() as conn:
        row = conn.execute(
            "SELECT token, expires_at FROM admin_sessions WHERE token = ?",
            (token,),
        ).fetchone()
        if not row:
            return False
        if row["expires_at"] < now_iso:
            conn.execute("DELETE FROM admin_sessions WHERE token = ?", (token,))
            return False
        return True


def revoke_admin_session(token: str | None) -> None:
    if not token:
        return
    with get_active_conn() as conn:
        conn.execute("DELETE FROM admin_sessions WHERE token = ?", (token,))


def list_guest_reviews() -> list[dict[str, Any]]:
    with get_active_conn() as conn:
        rows = conn.execute("SELECT * FROM guest_reviews ORDER BY id DESC").fetchall()
        return [dict(r) for r in rows]


def add_guest_review(name: str, rating: int, category: str, text: str) -> dict[str, Any]:
    now = datetime.now()
    date_label = now.strftime("%b %d, %Y")
    with get_active_conn() as conn:
        cur = conn.execute(
            """
            INSERT INTO guest_reviews (name, rating, category, date_label, source, text, created_at)
            VALUES (?, ?, ?, ?, 'website', ?, ?)
            """,
            (name, max(1, min(5, int(rating))), category, date_label, text, now.isoformat(timespec="seconds")),
        )
        row = conn.execute("SELECT * FROM guest_reviews WHERE id = ?", (cur.lastrowid,)).fetchone()
        return dict(row)


def save_contact_message(name: str, contact: str, topic: str, message: str) -> dict[str, Any]:
    msg_id = "MSG-" + secrets.token_hex(3).upper()
    now_iso = datetime.now().isoformat(timespec="seconds")
    with get_active_conn() as conn:
        conn.execute(
            """
            INSERT INTO contact_messages (id, created_at, name, contact, topic, message)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (msg_id, now_iso, name, contact, topic, message),
        )
    return {"id": msg_id, "created_at": now_iso, "name": name, "contact": contact, "topic": topic, "message": message}


def list_contact_messages() -> list[dict[str, Any]]:
    with get_active_conn() as conn:
        rows = conn.execute("SELECT * FROM contact_messages ORDER BY created_at DESC").fetchall()
        return [dict(r) for r in rows]


def log_notification(booking_id: str, channel: str, recipient: str, status: str, subject: str, body_preview: str) -> None:
    with get_active_conn() as conn:
        conn.execute(
            """
            INSERT INTO notification_logs (created_at, booking_id, channel, recipient, status, subject, body_preview)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (datetime.now().isoformat(timespec="seconds"), booking_id, channel, recipient, status, subject, body_preview),
        )


def list_notification_logs(limit: int = 30) -> list[dict[str, Any]]:
    with get_active_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM notification_logs ORDER BY id DESC LIMIT ?",
            (limit,),
        ).fetchall()
        return [dict(r) for r in rows]


def create_announcement(payload: dict[str, Any]) -> dict[str, Any]:
    ann_id = "ANN-" + secrets.token_hex(3).upper()
    now = datetime.now()
    created_at = now.isoformat(timespec="seconds")

    expires_at = str(payload.get("expiresAt", "")).strip()
    if not expires_at:
        hours = max(1, min(24 * 90, int(payload.get("durationHours", 72) or 72)))
        expires_at = (now + timedelta(hours=hours)).isoformat(timespec="seconds")
    elif len(expires_at) == 16:  # YYYY-MM-DDTHH:MM from datetime-local
        expires_at = expires_at + ":00"

    rec = {
        "id": ann_id,
        "created_at": created_at,
        "type": str(payload.get("type", "General Announcement")).strip(),
        "title": str(payload.get("title", "")).strip(),
        "message": str(payload.get("message", "")).strip(),
        "image_url": str(payload.get("imageUrl", "")).strip(),
        "affected_dates": str(payload.get("affectedDates", "")).strip(),
        "adjusted_hours": str(payload.get("adjustedHours", "")).strip(),
        "expires_at": expires_at,
        "priority": str(payload.get("priority", "featured")).strip() or "featured",
        "cta_type": str(payload.get("ctaType", "auto")).strip() or "auto",
    }
    with get_active_conn() as conn:
        conn.execute(
            """
            INSERT INTO announcements (
                id, created_at, type, title, message, image_url,
                affected_dates, adjusted_hours, expires_at, priority, cta_type
            ) VALUES (
                :id, :created_at, :type, :title, :message, :image_url,
                :affected_dates, :adjusted_hours, :expires_at, :priority, :cta_type
            )
            """,
            rec,
        )
    return rec


def list_active_announcements() -> list[dict[str, Any]]:
    now_iso = datetime.now().isoformat(timespec="seconds")
    with get_active_conn() as conn:
        rows = conn.execute(
            """
            SELECT * FROM announcements
            WHERE expires_at > ?
            ORDER BY CASE WHEN priority = 'urgent' THEN 0 ELSE 1 END, created_at DESC
            """,
            (now_iso,),
        ).fetchall()
        return [dict(r) for r in rows]


def list_all_announcements() -> list[dict[str, Any]]:
    now_iso = datetime.now().isoformat(timespec="seconds")
    with get_active_conn() as conn:
        rows = conn.execute("SELECT * FROM announcements ORDER BY created_at DESC").fetchall()
        out = []
        for r in rows:
            d = dict(r)
            d["active"] = d["expires_at"] > now_iso
            out.append(d)
        return out


def delete_announcement(ann_id: str) -> bool:
    with get_active_conn() as conn:
        cur = conn.execute("DELETE FROM announcements WHERE id = ?", (ann_id,))
        return cur.rowcount > 0
