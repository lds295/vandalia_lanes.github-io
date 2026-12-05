"""
Vandalia Lanes — Web & API Server
Run with: python server.py
Default URL: http://localhost:5000
Hidden Admin Login URL: http://localhost:5000/admin-login
"""

from __future__ import annotations

import base64
import json
import mimetypes
import os
import re
import secrets
import urllib.parse
from http import cookies
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

import db
import notifications

BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = BASE_DIR / "assets" / "images" / "uploads"
SESSION_COOKIE_NAME = "vl_admin_session"
GUEST_COOKIE_NAME = "vl_guest_id"
PUBLIC_SETTING_KEYS = {
    "scheduling_coming_soon",
    "reviews_coming_soon",
    "status_banner",
    "booking_notice",
    "special_banner_title",
    "special_banner_desc",
    "owners_title",
    "owners_bio",
    "owners_quote",
    "hours_mon_thu",
    "hours_fri_sat",
    "hours_sun",
    "hours_breakfast",
    "lane_rate_per_hour",
    "shoe_rental_rate",
    "company_email",
    "google_reviews_url",
    "menu_json",
    "gallery_json",
}


class VandaliaHandler(BaseHTTPRequestHandler):
    server_version = "VandaliaLanes/2.0"

    def log_message(self, format: str, *args: Any) -> None:
        # Clean concise console log
        print(f"[{self.log_date_time_string()}] {self.command} {self.path} -> {args[1] if len(args) > 1 else ''}")

    def _get_cookie(self, name: str) -> str | None:
        raw_cookie = self.headers.get("Cookie")
        if not raw_cookie:
            return None
        jar = cookies.SimpleCookie()
        try:
            jar.load(raw_cookie)
        except Exception:
            return None
        morsel = jar.get(name)
        return morsel.value if morsel else None

    def _get_session_token(self) -> str | None:
        return self._get_cookie(SESSION_COOKIE_NAME)

    def _get_guest_token(self) -> str:
        return self._get_cookie(GUEST_COOKIE_NAME) or ""

    def _is_admin(self) -> bool:
        return db.validate_admin_session(self._get_session_token())

    def _read_json(self) -> dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0") or 0)
        if length <= 0:
            return {}
        raw = self.rfile.read(length)
        try:
            return json.loads(raw.decode("utf-8"))
        except json.JSONDecodeError:
            return {}

    def _send_json(self, status: int, data: Any, extra_headers: list[tuple[str, str]] | None = None) -> None:
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        if extra_headers:
            for k, v in extra_headers:
                self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def _send_file(self, file_path: Path, no_cache: bool = False) -> None:
        if not file_path.is_file():
            self.send_error(404, "Not Found")
            return
        mime, _ = mimetypes.guess_type(str(file_path))
        content = file_path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", mime or "application/octet-stream")
        self.send_header("Content-Length", str(len(content)))
        if no_cache:
            self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(content)

    # ------------------------------------------------------------------
    # GET Routes
    # ------------------------------------------------------------------
    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        qs = urllib.parse.parse_qs(parsed.query)

        # Hidden Admin Login Route (no links to this on the public site)
        if path in ("/admin-login", "/admin-login/"):
            self._send_file(BASE_DIR / "admin-login.html", no_cache=True)
            return

        # Public API: site content, menu, gallery & active announcements
        if path == "/api/site-data":
            all_settings = db.get_all_settings()
            public = {k: all_settings.get(k, "") for k in PUBLIC_SETTING_KEYS}
            try:
                menu = json.loads(public.pop("menu_json", "[]"))
            except json.JSONDecodeError:
                menu = db.DEFAULT_MENU
            try:
                gallery = json.loads(public.pop("gallery_json", "[]"))
            except json.JSONDecodeError:
                gallery = db.DEFAULT_GALLERY
            announcements = db.list_active_announcements()
            self._send_json(
                200,
                {"settings": public, "menu": menu, "gallery": gallery, "announcements": announcements},
            )
            return

        # Public API: reviews (auto-synced Google Reviews + guest reviews)
        if path == "/api/reviews":
            force = qs.get("refresh", ["0"])[0] == "1" and self._is_admin()
            google_data = notifications.fetch_google_reviews(force_refresh=force)
            guest_reviews = db.list_guest_reviews()
            self._send_json(
                200,
                {
                    "google": google_data,
                    "guest_reviews": guest_reviews,
                },
            )
            return

        # Public API: live 8-lane availability for a date/time/duration
        if path == "/api/availability":
            ev_date = qs.get("date", [""])[0].strip()
            ev_time = qs.get("time", ["3:00 PM"])[0].strip()
            ev_dur = qs.get("duration", ["2 Hours"])[0].strip()
            if not ev_date:
                self._send_json(400, {"error": "Date is required."})
                return
            self._send_json(200, db.get_date_availability(ev_date, ev_time, ev_dur))
            return

        # Guest Cookie-Scoped Active Schedules (No Login Page — Cookie Only)
        if path == "/api/my-bookings":
            token = self._get_guest_token()
            if not token:
                self._send_json(200, {"has_cookie": False, "bookings": []})
                return
            self._send_json(200, {"has_cookie": True, "bookings": db.list_guest_active_events(token)})
            return

        # Admin Auth Check
        if path == "/api/admin/me":
            self._send_json(200, {"authenticated": self._is_admin()})
            return

        # Admin Protected GET Routes
        if path == "/api/admin/events":
            if not self._is_admin():
                self._send_json(401, {"error": "Unauthorized"})
                return
            self._send_json(200, db.list_all_events())
            return

        if path == "/api/admin/settings":
            if not self._is_admin():
                self._send_json(401, {"error": "Unauthorized"})
                return
            settings = db.get_all_settings()
            try:
                menu = json.loads(settings.get("menu_json", "[]"))
            except json.JSONDecodeError:
                menu = db.DEFAULT_MENU
            try:
                gallery = json.loads(settings.get("gallery_json", "[]"))
            except json.JSONDecodeError:
                gallery = db.DEFAULT_GALLERY
            self._send_json(200, {"settings": settings, "menu": menu, "gallery": gallery})
            return

        if path == "/api/admin/announcements":
            if not self._is_admin():
                self._send_json(401, {"error": "Unauthorized"})
                return
            self._send_json(200, {"announcements": db.list_all_announcements()})
            return

        if path == "/api/admin/messages":
            if not self._is_admin():
                self._send_json(401, {"error": "Unauthorized"})
                return
            self._send_json(200, {"messages": db.list_contact_messages()})
            return

        if path == "/api/admin/notifications":
            if not self._is_admin():
                self._send_json(401, {"error": "Unauthorized"})
                return
            self._send_json(200, {"logs": db.list_notification_logs(40)})
            return

        # Static File Serving (block access to python/db/env/admin-login direct if needed)
        if path == "/" or path == "":
            self._send_file(BASE_DIR / "index.html", no_cache=True)
            return

        safe_rel = path.lstrip("/")
        if any(safe_rel.startswith(p) for p in ("data/", ".git/", ".env", "__pycache__")) or safe_rel.endswith((".py", ".db")):
            self.send_error(403, "Forbidden")
            return

        target = (BASE_DIR / safe_rel).resolve()
        if not str(target).startswith(str(BASE_DIR.resolve())) or not target.is_file():
            self.send_error(404, "Not Found")
            return

        self._send_file(target)

    # ------------------------------------------------------------------
    # POST Routes
    # ------------------------------------------------------------------
    def do_POST(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        body = self._read_json()

        # Accept Cookies -> Issue Persistent Guest Token Cookie (No Login Needed)
        if path == "/api/cookies/accept":
            existing_token = self._get_guest_token()
            token = existing_token or ("G-" + db.secrets.token_urlsafe(18))
            cookie_val = f"{GUEST_COOKIE_NAME}={token}; Path=/; HttpOnly; SameSite=Lax; Max-Age={180 * 86400}"
            self._send_json(
                200,
                {"accepted": True},
                extra_headers=[("Set-Cookie", cookie_val)],
            )
            return

        # Create Bowl Time Booking -> Required validation + Anti-spam + 8-Lane Cap + Receipts
        if path == "/api/bookings":
            ev_date = str(body.get("date", "")).strip()
            ev_time = str(body.get("time", "3:00 PM")).strip()
            ev_dur = str(body.get("duration", "2 Hours")).strip()
            guest_name = str(body.get("guestName", "")).strip()
            guest_phone = str(body.get("guestPhone", "")).strip()
            guest_email = str(body.get("guestEmail", "")).strip()
            lanes_req = max(1, min(8, int(body.get("lanes", 2) or 2)))

            if not ev_date or not guest_name or not guest_phone or not guest_email:
                self._send_json(400, {"error": "Date, name, phone number, and email address are all required."})
                return
            if len(re.sub(r"\D", "", guest_phone)) < 10:
                self._send_json(400, {"error": "Please enter a valid 10-digit phone number for your text receipt."})
                return
            if "@" not in guest_email or "." not in guest_email.split("@")[-1]:
                self._send_json(400, {"error": "Please enter a valid email address for your receipt."})
                return

            guest_token = self._get_guest_token()

            # 1. Anti-spam & duplicate booking guard
            spam_err = db.check_booking_spam(guest_phone, guest_token, ev_date, ev_time)
            if spam_err:
                self._send_json(429, {"error": spam_err})
                return

            # 2. Hard 8-lane concurrent capacity check
            booked_now = db.get_overlapping_booked_lanes(ev_date, ev_time, ev_dur)
            remaining = max(0, db.TOTAL_LANES - booked_now)
            if lanes_req > remaining:
                if remaining == 0:
                    msg = f"All 8 lanes are already booked for {ev_time} on {ev_date}. Please select a different time or date."
                else:
                    msg = f"Only {remaining} of 8 lanes remain available for {ev_time} ({ev_dur}). Please lower your lane count or pick another time."
                self._send_json(409, {"error": msg, "remaining_lanes": remaining})
                return

            extra_headers = []
            if not guest_token and body.get("cookiesAccepted"):
                guest_token = "G-" + secrets.token_urlsafe(18)
                extra_headers.append(
                    ("Set-Cookie", f"{GUEST_COOKIE_NAME}={guest_token}; Path=/; HttpOnly; SameSite=Lax; Max-Age={180 * 86400}")
                )
            booking = db.create_booking(body, guest_token=guest_token)
            notify_result = notifications.notify_company_of_booking(booking)
            self._send_json(201, {"booking": booking, "notifications": notify_result}, extra_headers=extra_headers)
            return

        # Admin Create Announcement (New Food, Temporary Closure, etc.)
        if path == "/api/admin/announcements":
            if not self._is_admin():
                self._send_json(401, {"error": "Unauthorized"})
                return
            if not str(body.get("title", "")).strip() or not str(body.get("message", "")).strip():
                self._send_json(400, {"error": "Title and message are required."})
                return
            ann = db.create_announcement(body)
            self._send_json(201, {"announcement": ann})
            return

        # Admin Upload Food / Gallery / Announcement Image
        if path == "/api/admin/upload-image":
            if not self._is_admin():
                self._send_json(401, {"error": "Unauthorized"})
                return
            data_url = str(body.get("dataUrl", ""))
            m = re.match(r"^data:image/(jpeg|jpg|png|webp|gif);base64,(.+)$", data_url, re.IGNORECASE | re.DOTALL)
            if not m:
                self._send_json(400, {"error": "Please upload a valid JPG, PNG, WEBP, or GIF image."})
                return
            ext = "jpg" if m.group(1).lower() in ("jpeg", "jpg") else m.group(1).lower()
            try:
                raw_bytes = base64.b64decode(m.group(2))
            except Exception:
                self._send_json(400, {"error": "Invalid image data."})
                return
            if len(raw_bytes) > 5 * 1024 * 1024:
                self._send_json(400, {"error": "Image must be under 5 MB."})
                return
            UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
            filename = f"menu-{secrets.token_hex(6)}.{ext}"
            (UPLOAD_DIR / filename).write_bytes(raw_bytes)
            self._send_json(201, {"url": f"assets/images/uploads/{filename}"})
            return

        # Post Guest Review
        if path == "/api/reviews":
            name = str(body.get("name", "")).strip()
            text = str(body.get("text", "")).strip()
            rating = int(body.get("rating", 5))
            category = str(body.get("category", "Food & Diner")).strip()
            if not name or len(text) < 8:
                self._send_json(400, {"error": "Please provide your name and a short review."})
                return
            review = db.add_guest_review(name, rating, category, text)
            self._send_json(201, {"review": review})
            return

        # Contact Message
        if path == "/api/contact":
            name = str(body.get("name", "")).strip()
            contact = str(body.get("contact", "")).strip()
            topic = str(body.get("topic", "General Question")).strip()
            message = str(body.get("message", "")).strip()
            if not name or not contact or not message:
                self._send_json(400, {"error": "All fields are required."})
                return
            saved = db.save_contact_message(name, contact, topic, message)
            self._send_json(201, {"message": saved})
            return

        # Hidden Admin Login (Single Account, Password Only, Remember Me Cookie)
        if path == "/api/admin/login":
            password = str(body.get("password", ""))
            remember = bool(body.get("remember", True))
            if not db.check_admin_password(password):
                self._send_json(401, {"error": "Incorrect password. Please try again."})
                return
            days = 30 if remember else 1
            token = db.create_admin_session(remember_days=days)
            max_age = days * 86400
            cookie_val = f"{SESSION_COOKIE_NAME}={token}; Path=/; HttpOnly; SameSite=Lax; Max-Age={max_age}"
            self._send_json(
                200,
                {"authenticated": True, "redirect": "/"},
                extra_headers=[("Set-Cookie", cookie_val)],
            )
            return

        # Admin Logout
        if path == "/api/admin/logout":
            db.revoke_admin_session(self._get_session_token())
            cookie_val = f"{SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0"
            self._send_json(200, {"authenticated": False}, extra_headers=[("Set-Cookie", cookie_val)])
            return

        # Admin Change Password
        if path == "/api/admin/change-password":
            if not self._is_admin():
                self._send_json(401, {"error": "Unauthorized"})
                return
            current_pw = str(body.get("currentPassword", ""))
            new_pw = str(body.get("newPassword", ""))
            if not db.check_admin_password(current_pw):
                self._send_json(400, {"error": "Current password is incorrect."})
                return
            if len(new_pw) < 6:
                self._send_json(400, {"error": "New password must be at least 6 characters."})
                return
            db.change_admin_password(new_pw)
            self._send_json(200, {"ok": True, "message": "Admin password updated successfully!"})
            return

        # Admin Test Email & SMS Notification
        if path == "/api/admin/test-notification":
            if not self._is_admin():
                self._send_json(401, {"error": "Unauthorized"})
                return
            sample = {
                "id": "VL-TEST-001",
                "event_type": "Private Party / Birthday",
                "event_date": "2026-12-12",
                "event_time": "5:00 PM",
                "duration": "2 Hours",
                "lanes": 3,
                "bowlers": 12,
                "food": ["Burgers & Baskets", "Friday Fish Fry"],
                "guest_name": "Sample Guest",
                "guest_phone": "(573) 555-0199",
                "guest_email": "guest@example.com",
                "notes": "Test notification triggered from Vandalia Lanes Admin Panel.",
            }
            result = notifications.notify_company_of_booking(sample)
            self._send_json(200, {"ok": True, "result": result})
            return

        # Admin Manual Archive / Restore
        if path.startswith("/api/admin/events/") and path.endswith("/archive"):
            if not self._is_admin():
                self._send_json(401, {"error": "Unauthorized"})
                return
            event_id = path.split("/")[4]
            ok = db.archive_event_manual(event_id, reason=str(body.get("reason", "Archived by Admin")))
            self._send_json(200 if ok else 404, {"ok": ok})
            return

        if path.startswith("/api/admin/events/") and path.endswith("/restore"):
            if not self._is_admin():
                self._send_json(401, {"error": "Unauthorized"})
                return
            event_id = path.split("/")[4]
            ok = db.restore_archived_event(event_id)
            self._send_json(200 if ok else 404, {"ok": ok})
            return

        self._send_json(404, {"error": "Endpoint not found"})

    # ------------------------------------------------------------------
    # PUT / PATCH / DELETE Routes (Admin Only)
    # ------------------------------------------------------------------
    def do_PUT(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        body = self._read_json()

        if path == "/api/admin/settings":
            if not self._is_admin():
                self._send_json(401, {"error": "Unauthorized"})
                return
            updated = db.update_settings(body)
            self._send_json(200, {"ok": True, "settings": updated})
            return

        self._send_json(404, {"error": "Endpoint not found"})

    def do_PATCH(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        body = self._read_json()

        if path.startswith("/api/admin/events/"):
            if not self._is_admin():
                self._send_json(401, {"error": "Unauthorized"})
                return
            event_id = path.split("/")[4]
            ok = db.update_active_event(event_id, body)
            self._send_json(200 if ok else 404, {"ok": ok})
            return

        self._send_json(404, {"error": "Endpoint not found"})

    def do_DELETE(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        if path.startswith("/api/admin/events/"):
            if not self._is_admin():
                self._send_json(401, {"error": "Unauthorized"})
                return
            event_id = path.split("/")[4]
            ok = db.delete_event(event_id)
            self._send_json(200 if ok else 404, {"ok": ok})
            return

        if path.startswith("/api/admin/announcements/"):
            if not self._is_admin():
                self._send_json(401, {"error": "Unauthorized"})
                return
            ann_id = path.split("/")[4]
            ok = db.delete_announcement(ann_id)
            self._send_json(200 if ok else 404, {"ok": ok})
            return

        self._send_json(404, {"error": "Endpoint not found"})


def run_server() -> None:
    db.init_databases()
    moved = db.auto_archive_past_events()
    port = int(os.environ.get("PORT", "5000"))
    host = os.environ.get("HOST", "0.0.0.0")
    httpd = ThreadingHTTPServer((host, port), VandaliaHandler)
    print(f"Vandalia Lanes server running on http://localhost:{port}")
    print(f"Hidden Admin Login URL: http://localhost:{port}/admin-login")
    print(f"SQLite Active DB  : {db.ACTIVE_DB_PATH}")
    print(f"SQLite Archive DB : {db.ARCHIVE_DB_PATH}")
    if moved:
        print(f"Auto-archived {moved} completed event(s) on startup.")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down Vandalia Lanes server.")
        httpd.server_close()


if __name__ == "__main__":
    run_server()
