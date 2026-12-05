"""
Vandalia Lanes — Formatted Email, SMS Text Notifications & Google Reviews Sync
Uses only Python standard library (smtplib, email, urllib) — zero pip installs required.
"""

from __future__ import annotations

import base64
import html
import json
import re
import smtplib
import urllib.parse
import urllib.request
from datetime import datetime, timedelta
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from typing import Any

import db


def format_date_human(iso_date: str) -> str:
    try:
        dt = datetime.strptime(iso_date, "%Y-%m-%d")
        return dt.strftime("%a, %b %d, %Y")
    except ValueError:
        return iso_date or "TBD"


def build_booking_email(booking: dict[str, Any]) -> tuple[str, str, str]:
    """Return (subject, plain_text, styled_html) for a bowling schedule request."""
    nice_date = format_date_human(booking.get("event_date", ""))
    food_list = booking.get("food") or []
    food_str = ", ".join(food_list) if food_list else "None requested"
    notes = booking.get("notes") or "None"
    guest_email = booking.get("guest_email") or "Not provided"
    est_total = float(booking.get("estimated_total") or 0.0)
    shoes = int(booking.get("shoe_rentals") or 0)

    subject = f"New Bowl Time Request [{booking['id']}] — {booking['event_type']} on {nice_date}"

    plain_text = "\n".join(
        [
            "VANDALIA LANES — NEW BOWL TIME REQUEST",
            "======================================",
            f"Reference ID : {booking['id']}",
            f"Event Type   : {booking['event_type']}",
            f"Date & Time  : {nice_date} at {booking['event_time']} ({booking['duration']})",
            f"Lanes/Bowlers: {booking['lanes']} lane(s) | {booking['bowlers']} bowler(s) | {shoes} shoe rental(s)",
            f"Est. Total   : ${est_total:.2f} (Pay at the Door)",
            f"Food Interest: {food_str}",
            "",
            "GUEST CONTACT",
            "-------------",
            f"Name         : {booking['guest_name']}",
            f"Phone        : {booking['guest_phone']}",
            f"Email        : {guest_email}",
            f"Notes        : {notes}",
            "",
            "This booking has been saved to your Active Events schedule.",
        ]
    )

    e = html.escape
    styled_html = f"""<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:24px;background:#f4efe6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#17202b;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 12px 32px rgba(11,21,36,0.12);">
    <tr>
      <td style="background:linear-gradient(135deg,#0b1524,#1a304d);padding:28px 32px;border-bottom:4px solid #c82828;">
        <div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#e8be74;font-weight:700;">Vandalia Lanes &bull; 1201 Highway P</div>
        <h1 style="margin:6px 0 4px;font-size:26px;color:#ffffff;letter-spacing:0.5px;">New Bowl Time Scheduled</h1>
        <div style="display:inline-block;margin-top:8px;padding:4px 12px;border-radius:999px;background:#c82828;color:#ffffff;font-size:12px;font-weight:700;">
          Ref: {e(booking['id'])} &bull; {e(booking['event_type'])}
        </div>
      </td>
    </tr>
    <tr>
      <td style="padding:28px 32px;">
        <p style="margin:0 0 18px;font-size:15px;color:#3c4a5b;">
          A new bowling request was just submitted on the Vandalia Lanes website and saved to your <strong>Active Events</strong> schedule.
        </p>

        <table width="100%" cellpadding="0" cellspacing="0" style="background:#fcfaf6;border:1px solid #ece5d8;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="padding:12px 16px;border-bottom:1px solid #ece5d8;color:#637387;font-size:13px;width:36%;">Date &amp; Time</td>
            <td style="padding:12px 16px;border-bottom:1px solid #ece5d8;font-weight:700;font-size:14px;">{e(nice_date)} at {e(booking['event_time'])} ({e(booking['duration'])})</td>
          </tr>
          <tr>
            <td style="padding:12px 16px;border-bottom:1px solid #ece5d8;color:#637387;font-size:13px;">Lanes &amp; Bowlers</td>
            <td style="padding:12px 16px;border-bottom:1px solid #ece5d8;font-weight:700;font-size:14px;">{e(str(booking['lanes']))} Lane(s) &bull; {e(str(booking['bowlers']))} Bowler(s)</td>
          </tr>
          <tr>
            <td style="padding:12px 16px;border-bottom:1px solid #ece5d8;color:#637387;font-size:13px;">Food / Diner Interest</td>
            <td style="padding:12px 16px;border-bottom:1px solid #ece5d8;font-weight:600;font-size:14px;">{e(food_str)}</td>
          </tr>
          <tr>
            <td style="padding:12px 16px;border-bottom:1px solid #ece5d8;color:#637387;font-size:13px;">Guest Name</td>
            <td style="padding:12px 16px;border-bottom:1px solid #ece5d8;font-weight:700;font-size:14px;">{e(booking['guest_name'])}</td>
          </tr>
          <tr>
            <td style="padding:12px 16px;border-bottom:1px solid #ece5d8;color:#637387;font-size:13px;">Phone</td>
            <td style="padding:12px 16px;border-bottom:1px solid #ece5d8;font-weight:700;font-size:14px;"><a href="tel:{e(booking['guest_phone'])}" style="color:#c82828;text-decoration:none;">{e(booking['guest_phone'])}</a></td>
          </tr>
          <tr>
            <td style="padding:12px 16px;border-bottom:1px solid #ece5d8;color:#637387;font-size:13px;">Email</td>
            <td style="padding:12px 16px;border-bottom:1px solid #ece5d8;font-size:14px;">{e(guest_email)}</td>
          </tr>
          <tr>
            <td style="padding:12px 16px;color:#637387;font-size:13px;">Special Notes</td>
            <td style="padding:12px 16px;font-size:14px;">{e(notes)}</td>
          </tr>
        </table>

        <div style="margin-top:24px;text-align:center;">
          <a href="tel:{e(booking['guest_phone'])}" style="display:inline-block;padding:12px 24px;background:#c82828;color:#ffffff;font-weight:700;font-size:14px;border-radius:999px;text-decoration:none;">
            Call {e(booking['guest_name'])} to Confirm
          </a>
        </div>
      </td>
    </tr>
    <tr>
      <td style="background:#0b1524;padding:16px 32px;text-align:center;color:rgba(255,255,255,0.65);font-size:12px;">
        Vandalia Lanes &bull; 1201 Highway P, Vandalia, MO 63382 &bull; (573) 828-7731
      </td>
    </tr>
  </table>
</body>
</html>"""

    return subject, plain_text, styled_html


def build_booking_sms(booking: dict[str, Any]) -> str:
    """Return a clean, readable SMS notification for Vandalia Lanes staff."""
    nice_date = format_date_human(booking.get("event_date", ""))
    food_list = booking.get("food") or []
    food_line = f"\nFood: {', '.join(food_list)}" if food_list else ""
    notes_line = f"\nNotes: {booking['notes']}" if booking.get("notes") else ""
    est_total = float(booking.get("estimated_total") or 0.0)

    return (
        f"VANDALIA LANES BOOKING [{booking['id']}]\n"
        f"Event: {booking['event_type']}\n"
        f"When: {nice_date} @ {booking['event_time']} ({booking['duration']})\n"
        f"Group: {booking['lanes']} lane(s), {booking['bowlers']} bowler(s)\n"
        f"Est. Due at Door: ${est_total:.2f}"
        f"{food_line}\n"
        f"Guest: {booking['guest_name']} ({booking['guest_phone']})"
        f"{notes_line}"
    )


def build_guest_receipt_email(booking: dict[str, Any]) -> tuple[str, str, str]:
    """Return (subject, plain_text, styled_html) for the customer's booking receipt."""
    nice_date = format_date_human(booking.get("event_date", ""))
    cost = booking.get("cost_breakdown") or db.calculate_booking_cost(
        int(booking.get("lanes", 1)),
        str(booking.get("duration", "2 Hours")),
        int(booking.get("shoe_rentals", 0)),
    )
    est_total = float(booking.get("estimated_total") or cost["estimated_total"])
    shoes = int(booking.get("shoe_rentals") or 0)
    food_list = booking.get("food") or []
    food_str = ", ".join(food_list) if food_list else "None selected (diner menu available on site)"

    subject = f"Your Vandalia Lanes Receipt [{booking['id']}] — {nice_date} at {booking['event_time']}"

    plain_text = "\n".join(
        [
            "VANDALIA LANES — BOOKING RECEIPT",
            "================================",
            f"Hi {booking['guest_name']},",
            "",
            "Thank you for scheduling with Vandalia Lanes! Here is your appointment receipt:",
            "",
            f"Confirmation # : {booking['id']}",
            f"Event Type     : {booking['event_type']}",
            f"Date & Time    : {nice_date} at {booking['event_time']} ({booking['duration']})",
            f"Lanes & Bowlers: {booking['lanes']} lane(s) | {booking['bowlers']} bowler(s)",
            f"Lane Time Cost : ${cost['lane_subtotal']:.2f} ({booking['lanes']} lane(s) x {cost['hours']} hr(s) @ ${cost['lane_rate']:.2f}/hr)",
            f"Shoe Rentals   : ${cost['shoe_subtotal']:.2f} ({shoes} pair(s) @ ${cost['shoe_rate']:.2f})",
            f"ESTIMATED TOTAL: ${est_total:.2f}",
            f"Food Interest  : {food_str}",
            "",
            "IMPORTANT — PAY AT THE DOOR:",
            "Please pay right when you walk in the door for your scheduled appointment.",
            "No online payment is charged today.",
            "",
            "Location: 1201 Highway P, Vandalia, MO 63382",
            "Questions? Call us at (573) 828-7731.",
        ]
    )

    e = html.escape
    styled_html = f"""<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:24px;background:#f4efe6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#17202b;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 12px 32px rgba(11,21,36,0.12);">
    <tr>
      <td style="background:linear-gradient(135deg,#0b1524,#1a304d);padding:26px 32px;border-bottom:4px solid #c82828;">
        <div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#e8be74;font-weight:700;">Vandalia Lanes &bull; Booking Receipt</div>
        <h1 style="margin:6px 0 4px;font-size:25px;color:#ffffff;">You're On the Schedule!</h1>
        <div style="display:inline-block;margin-top:8px;padding:4px 12px;border-radius:999px;background:#c82828;color:#ffffff;font-size:12px;font-weight:700;">
          Confirmation #{e(booking['id'])}
        </div>
      </td>
    </tr>
    <tr>
      <td style="padding:26px 32px;">
        <p style="margin:0 0 16px;font-size:15px;color:#3c4a5b;">
          Hi <strong>{e(booking['guest_name'])}</strong>, thank you for scheduling with Vandalia Lanes! Keep this receipt for your upcoming visit.
        </p>

        <div style="background:#fff6e5;border:1px solid #e8be74;border-radius:12px;padding:14px 16px;margin-bottom:18px;font-size:14px;color:#5c3d08;">
          <strong>Pay at the Door:</strong> Payment is due <strong>right when you walk in the door</strong> for your scheduled appointment.
        </div>

        <table width="100%" cellpadding="0" cellspacing="0" style="background:#fcfaf6;border:1px solid #ece5d8;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="padding:11px 16px;border-bottom:1px solid #ece5d8;color:#637387;font-size:13px;">Event</td>
            <td style="padding:11px 16px;border-bottom:1px solid #ece5d8;font-weight:700;font-size:14px;text-align:right;">{e(booking['event_type'])}</td>
          </tr>
          <tr>
            <td style="padding:11px 16px;border-bottom:1px solid #ece5d8;color:#637387;font-size:13px;">Date &amp; Time</td>
            <td style="padding:11px 16px;border-bottom:1px solid #ece5d8;font-weight:700;font-size:14px;text-align:right;">{e(nice_date)} at {e(booking['event_time'])} ({e(booking['duration'])})</td>
          </tr>
          <tr>
            <td style="padding:11px 16px;border-bottom:1px solid #ece5d8;color:#637387;font-size:13px;">Lane Time ({booking['lanes']} lane x {cost['hours']} hr)</td>
            <td style="padding:11px 16px;border-bottom:1px solid #ece5d8;font-weight:600;font-size:14px;text-align:right;">${cost['lane_subtotal']:.2f}</td>
          </tr>
          <tr>
            <td style="padding:11px 16px;border-bottom:1px solid #ece5d8;color:#637387;font-size:13px;">Shoe Rentals ({shoes} pair)</td>
            <td style="padding:11px 16px;border-bottom:1px solid #ece5d8;font-weight:600;font-size:14px;text-align:right;">${cost['shoe_subtotal']:.2f}</td>
          </tr>
          <tr style="background:#112136;color:#ffffff;">
            <td style="padding:13px 16px;font-weight:700;font-size:15px;">Estimated Total (Due at Door)</td>
            <td style="padding:13px 16px;font-weight:800;font-size:18px;color:#e8be74;text-align:right;">${est_total:.2f}</td>
          </tr>
        </table>

        <p style="margin:18px 0 0;font-size:13px;color:#637387;">
          Need to make changes? Call us at <a href="tel:5738287731" style="color:#c82828;font-weight:700;text-decoration:none;">(573) 828-7731</a>.<br/>
          Address: 1201 Highway P, Vandalia, MO 63382
        </p>
      </td>
    </tr>
  </table>
</body>
</html>"""

    return subject, plain_text, styled_html


def build_guest_receipt_sms(booking: dict[str, Any]) -> str:
    """Return a clean SMS receipt for the customer."""
    nice_date = format_date_human(booking.get("event_date", ""))
    est_total = float(booking.get("estimated_total") or 0.0)
    return (
        f"Vandalia Lanes Receipt [{booking['id']}]\n"
        f"{booking['event_type']} on {nice_date} @ {booking['event_time']} ({booking['duration']})\n"
        f"{booking['lanes']} lane(s), {booking['bowlers']} bowler(s)\n"
        f"Est. Total: ${est_total:.2f} — Please pay right when you walk in the door.\n"
        f"1201 Hwy P, Vandalia, MO | (573) 828-7731"
    )


def _send_smtp_message(
    settings: dict[str, str],
    to_email: str,
    subject: str,
    plain_text: str,
    html_body: str | None = None,
) -> tuple[bool, str]:
    host = settings.get("smtp_host", "").strip()
    user = settings.get("smtp_user", "").strip()
    password = settings.get("smtp_pass", "").strip()
    port = int(settings.get("smtp_port") or 587)
    from_addr = settings.get("smtp_from", "").strip() or user or "noreply@vandalialanes.local"

    if not host or not user or not password:
        return False, "SMTP not configured yet (saved formatted preview in Notification Log)"

    msg = MIMEMultipart("alternative") if html_body else MIMEText(plain_text, "plain", "utf-8")
    msg["Subject"] = subject
    msg["From"] = f"Vandalia Lanes <{from_addr}>"
    msg["To"] = to_email

    if html_body:
        msg.attach(MIMEText(plain_text, "plain", "utf-8"))
        msg.attach(MIMEText(html_body, "html", "utf-8"))

    try:
        if port == 465:
            with smtplib.SMTP_SSL(host, port, timeout=12) as server:
                server.login(user, password)
                server.sendmail(from_addr, [to_email], msg.as_string())
        else:
            with smtplib.SMTP(host, port, timeout=12) as server:
                server.starttls()
                server.login(user, password)
                server.sendmail(from_addr, [to_email], msg.as_string())
        return True, "Sent via SMTP"
    except Exception as exc:
        return False, f"SMTP Error: {exc}"


def _normalize_us_phone(phone: str) -> str:
    """Convert 10-digit US phone numbers (e.g. 6232104934) into E.164 (+16232104934)."""
    raw = (phone or "").strip()
    if not raw:
        return ""
    if raw.startswith("+"):
        return "+" + re.sub(r"\D", "", raw)
    digits = re.sub(r"\D", "", raw)
    if len(digits) == 10:
        return f"+1{digits}"
    if len(digits) == 11 and digits.startswith("1"):
        return f"+{digits}"
    return raw


def _send_twilio_sms(settings: dict[str, str], to_phone: str, body: str) -> tuple[bool, str]:
    sid = settings.get("twilio_account_sid", "").strip()
    token = settings.get("twilio_auth_token", "").strip()
    from_num = _normalize_us_phone(settings.get("twilio_from_number", "").strip())
    dest_num = _normalize_us_phone(to_phone)

    if not sid or not token or not from_num:
        return False, "Twilio not configured"
    if not dest_num:
        return False, "No destination phone number"

    url = f"https://api.twilio.com/2010-04-01/Accounts/{sid}/Messages.json"
    data = urllib.parse.urlencode({"To": dest_num, "From": from_num, "Body": body}).encode("utf-8")
    req = urllib.request.Request(url, data=data, method="POST")
    auth_str = base64.b64encode(f"{sid}:{token}".encode("utf-8")).decode("ascii")
    req.add_header("Authorization", f"Basic {auth_str}")

    try:
        with urllib.request.urlopen(req, timeout=12) as resp:
            if 200 <= resp.status < 300:
                return True, "Sent via Twilio SMS"
            return False, f"Twilio HTTP {resp.status}"
    except Exception as exc:
        return False, f"Twilio Error: {exc}"


def notify_company_of_booking(booking: dict[str, Any]) -> dict[str, Any]:
    """Send formatted Email + SMS to Vandalia Lanes and record logs in SQLite."""
    settings = db.get_all_settings()
    to_email = settings.get("company_email", "wb1075@rallstech.com").strip()
    to_phone = settings.get("company_phone_sms", "+15738287731").strip()
    sms_gateway = settings.get("sms_gateway_email", "").strip()

    subject, plain_email, html_email = build_booking_email(booking)
    sms_text = build_booking_sms(booking)

    # 1. Email
    email_ok, email_status = _send_smtp_message(settings, to_email, subject, plain_email, html_email)
    db.log_notification(
        booking_id=booking["id"],
        channel="email",
        recipient=to_email,
        status="Sent" if email_ok else f"Queued/Preview ({email_status})",
        subject=subject,
        body_preview=plain_email,
    )

    # 2. SMS (Twilio primary, or free Carrier Email-to-SMS gateway fallback)
    sms_ok = False
    sms_status = ""
    if settings.get("twilio_account_sid", "").strip():
        sms_ok, sms_status = _send_twilio_sms(settings, to_phone, sms_text)
        sms_recipient = to_phone
    elif sms_gateway:
        sms_ok, sms_status = _send_smtp_message(settings, sms_gateway, f"Booking {booking['id']}", sms_text, None)
        sms_recipient = sms_gateway
    else:
        sms_status = "SMS provider not configured yet (saved formatted preview in Notification Log)"
        sms_recipient = to_phone

    db.log_notification(
        booking_id=booking["id"],
        channel="sms",
        recipient=sms_recipient,
        status="Sent" if sms_ok else f"Queued/Preview ({sms_status})",
        subject=f"SMS Alert [{booking['id']}]",
        body_preview=sms_text,
    )

    # 3. Guest Receipt Email (if guest provided email)
    guest_email = (booking.get("guest_email") or "").strip()
    guest_phone = (booking.get("guest_phone") or "").strip()
    r_subject, r_plain, r_html = build_guest_receipt_email(booking)
    r_sms_text = build_guest_receipt_sms(booking)

    guest_email_ok = False
    guest_email_status = "No guest email provided"
    if guest_email:
        guest_email_ok, guest_email_status = _send_smtp_message(settings, guest_email, r_subject, r_plain, r_html)
        db.log_notification(
            booking_id=booking["id"],
            channel="guest_email",
            recipient=guest_email,
            status="Sent" if guest_email_ok else f"Queued/Preview ({guest_email_status})",
            subject=r_subject,
            body_preview=r_plain,
        )

    # 4. Guest Receipt SMS
    guest_sms_ok = False
    guest_sms_status = "SMS provider not configured yet (receipt preview saved)"
    if guest_phone and settings.get("twilio_account_sid", "").strip():
        guest_sms_ok, guest_sms_status = _send_twilio_sms(settings, guest_phone, r_sms_text)
    if guest_phone:
        db.log_notification(
            booking_id=booking["id"],
            channel="guest_sms",
            recipient=guest_phone,
            status="Sent" if guest_sms_ok else f"Queued/Preview ({guest_sms_status})",
            subject=f"Guest Receipt SMS [{booking['id']}]",
            body_preview=r_sms_text,
        )

    return {
        "email": {"sent": email_ok, "status": email_status, "recipient": to_email, "subject": subject, "preview": plain_email},
        "sms": {"sent": sms_ok, "status": sms_status, "recipient": sms_recipient, "preview": sms_text},
        "guest_receipt_email": {"sent": guest_email_ok, "status": guest_email_status, "recipient": guest_email, "preview": r_plain},
        "guest_receipt_sms": {"sent": guest_sms_ok, "status": guest_sms_status, "recipient": guest_phone, "preview": r_sms_text},
    }


def _discover_place_id(api_key: str) -> str:
    """Auto-find Vandalia Lanes' Google Place ID if the admin only entered an API key."""
    # Try Places API (New) text search first
    try:
        req = urllib.request.Request(
            "https://places.googleapis.com/v1/places:searchText",
            data=json.dumps({"textQuery": "Vandalia Lanes 1201 Highway P Vandalia MO 63382"}).encode("utf-8"),
            method="POST",
            headers={
                "Content-Type": "application/json",
                "X-Goog-Api-Key": api_key,
                "X-Goog-FieldMask": "places.id",
            },
        )
        with urllib.request.urlopen(req, timeout=10) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        places = data.get("places") or []
        if places and places[0].get("id"):
            return str(places[0]["id"])
    except Exception:
        pass

    # Fallback: Legacy Find Place API
    try:
        qs = urllib.parse.urlencode(
            {
                "input": "Vandalia Lanes 1201 Highway P Vandalia MO 63382",
                "inputtype": "textquery",
                "fields": "place_id",
                "key": api_key,
            }
        )
        with urllib.request.urlopen(f"https://maps.googleapis.com/maps/api/place/findplacefromtext/json?{qs}", timeout=10) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        cands = data.get("candidates") or []
        if cands and cands[0].get("place_id"):
            return str(cands[0]["place_id"])
    except Exception:
        pass

    return ""


def fetch_google_reviews(force_refresh: bool = False) -> dict[str, Any]:
    """
    Auto-sync Google Reviews via Google Places API (supports both Places API New & Legacy).
    Auto-discovers Vandalia Lanes' Place ID if only the API key is configured.
    Caches in SQLite for 30 minutes so the page stays fast and always up-to-date.
    """
    settings = db.get_all_settings()
    api_key = settings.get("google_places_api_key", "").strip()
    place_id = settings.get("google_place_id", "").strip()
    google_url = settings.get("google_reviews_url", "https://www.google.com/search?kgmid=%2Fg%2F11w9lgc_43").strip()

    if not api_key:
        return {
            "configured": False,
            "google_url": google_url,
            "rating": None,
            "total_ratings": None,
            "reviews": [],
            "last_synced": None,
        }

    if not place_id:
        place_id = _discover_place_id(api_key)
        if place_id:
            db.update_settings({"google_place_id": place_id})
        else:
            return {
                "configured": True,
                "google_url": google_url,
                "rating": None,
                "total_ratings": None,
                "reviews": [],
                "error": "Could not auto-detect Place ID. Please enter your Google Place ID in Admin Settings.",
                "last_synced": None,
            }

    # Check cache
    with db.get_active_conn() as conn:
        cached = conn.execute("SELECT * FROM google_reviews_cache WHERE id = 1").fetchone()
        if cached and not force_refresh:
            try:
                fetched_dt = datetime.fromisoformat(cached["fetched_at"])
                if datetime.now() - fetched_dt < timedelta(minutes=30):
                    return {
                        "configured": True,
                        "google_url": google_url,
                        "rating": cached["rating"],
                        "total_ratings": cached["total_ratings"],
                        "reviews": json.loads(cached["reviews_json"] or "[]"),
                        "last_synced": cached["fetched_at"],
                    }
            except Exception:
                pass

    formatted: list[dict[str, Any]] = []
    rating = None
    total = None
    place_url = google_url

    # 1. Try Google Places API (New) v1
    try:
        req = urllib.request.Request(
            f"https://places.googleapis.com/v1/places/{urllib.parse.quote(place_id)}",
            headers={
                "X-Goog-Api-Key": api_key,
                "X-Goog-FieldMask": "rating,userRatingCount,googleMapsUri,reviews",
            },
        )
        with urllib.request.urlopen(req, timeout=10) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
        rating = payload.get("rating")
        total = payload.get("userRatingCount")
        place_url = payload.get("googleMapsUri") or google_url
        for i, r in enumerate(payload.get("reviews") or []):
            text_val = (r.get("text") or {}).get("text") or (r.get("originalText") or {}).get("text") or ""
            if not text_val:
                continue
            author = (r.get("authorAttribution") or {}).get("displayName") or "Google Reviewer"
            formatted.append(
                {
                    "id": f"google-v1-{i}",
                    "name": author,
                    "rating": int(r.get("rating", 5)),
                    "category": "Google Review",
                    "date_label": r.get("relativePublishTimeDescription", "Google Review"),
                    "source": "google",
                    "text": text_val,
                }
            )
    except Exception:
        # 2. Fallback to Legacy Places Details API
        try:
            query = urllib.parse.urlencode(
                {
                    "place_id": place_id,
                    "fields": "name,rating,user_ratings_total,reviews,url",
                    "reviews_sort": "newest",
                    "key": api_key,
                }
            )
            url = f"https://maps.googleapis.com/maps/api/place/details/json?{query}"
            with urllib.request.urlopen(url, timeout=10) as resp:
                payload = json.loads(resp.read().decode("utf-8"))
            result = payload.get("result") or {}
            rating = result.get("rating")
            total = result.get("user_ratings_total")
            place_url = result.get("url") or google_url
            for i, r in enumerate(result.get("reviews") or []):
                if not r.get("text"):
                    continue
                formatted.append(
                    {
                        "id": f"google-{i}-{r.get('time', i)}",
                        "name": r.get("author_name", "Google Reviewer"),
                        "rating": int(r.get("rating", 5)),
                        "category": "Google Review",
                        "date_label": r.get("relative_time_description", "Google Review"),
                        "source": "google",
                        "text": r.get("text", ""),
                    }
                )
        except Exception as exc:
            return {
                "configured": True,
                "google_url": google_url,
                "rating": None,
                "total_ratings": None,
                "reviews": [],
                "error": str(exc),
                "last_synced": None,
            }

    now_iso = datetime.now().isoformat(timespec="seconds")
    with db.get_active_conn() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO google_reviews_cache (id, fetched_at, rating, total_ratings, reviews_json)
            VALUES (1, ?, ?, ?, ?)
            """,
            (now_iso, rating, total, json.dumps(formatted)),
        )

    return {
        "configured": True,
        "google_url": place_url,
        "rating": rating,
        "total_ratings": total,
        "reviews": formatted,
        "last_synced": now_iso,
    }
