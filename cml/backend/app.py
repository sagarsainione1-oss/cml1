from flask import Flask, request, jsonify, render_template, send_from_directory
import subprocess
import html
import os
import re
import json
from datetime import datetime, timedelta
from functools import wraps

try:
    from dotenv import load_dotenv
except ImportError:
    load_dotenv = None

try:
    import cloudinary
    import cloudinary.uploader
except ImportError:
    cloudinary = None

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(BASE_DIR)

if load_dotenv:
    load_dotenv(os.path.join(PROJECT_ROOT, ".env"))

if cloudinary:
    cloudinary.config(
        cloud_name=os.environ.get("CLOUD_NAME"),
        api_key=os.environ.get("API_KEY"),
        api_secret=os.environ.get("API_SECRET"),
        secure=True
    )

app = Flask(
    __name__,
    template_folder=os.path.join(PROJECT_ROOT, "templates"),
    static_folder=os.path.join(PROJECT_ROOT, "static")
)

# ============================================================
# SIMPLE JSON DATABASE - NO MONGODB
# ============================================================

DATA_FILE = os.path.join(PROJECT_ROOT, "data.json")

DEFAULT_DATA = {
    "members": [],
    "contacts": [],
    "events": [],
    "team_members": [],
    "counters": {
        "members": 0,
        "contacts": 0,
        "events": 0,
        "team_members": 0
    }
}

def load_data():
    if not os.path.exists(DATA_FILE):
        save_data(DEFAULT_DATA)
        return json.loads(json.dumps(DEFAULT_DATA))

    try:
        with open(DATA_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)

        for key in DEFAULT_DATA:
            if key not in data:
                data[key] = json.loads(json.dumps(DEFAULT_DATA[key]))

        for key in DEFAULT_DATA["counters"]:
            data["counters"].setdefault(key, 0)

        return data
    except (json.JSONDecodeError, OSError):
        return json.loads(json.dumps(DEFAULT_DATA))

def save_data(data):
    temp_file = DATA_FILE + ".tmp"
    with open(temp_file, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False, default=str)
    os.replace(temp_file, DATA_FILE)

data = load_data()

def next_id(collection_name):
    data["counters"][collection_name] += 1
    save_data(data)
    return data["counters"][collection_name]

def sync_counters():
    changed = False

    for collection in ("members", "contacts", "events", "team_members"):
        maximum = max(
            [int(item.get("id", 0)) for item in data[collection] if str(item.get("id", "")).isdigit()],
            default=0
        )
        if data["counters"][collection] < maximum:
            data["counters"][collection] = maximum
            changed = True

    if changed:
        save_data(data)

def now_string():
    return datetime.utcnow().isoformat()

def seed_data():
    """Create the starter data once."""
    changed = False
    created_at = now_string()

    if not data["events"]:
        upcoming_dates = [
            (datetime.now() + timedelta(days=30)).strftime("%Y-%m-%d"),
            (datetime.now() + timedelta(days=65)).strftime("%Y-%m-%d"),
            (datetime.now() + timedelta(days=95)).strftime("%Y-%m-%d")
        ]

        starter_events = [
            {
                "name": "Web Development Bootcamp",
                "description": "Learn full-stack web development with modern technologies",
                "date": "2024-11-15",
                "venue": "CML Lab, GNDEC",
                "image": "web-dev-bootcamp.jpg",
                "registration_link": "",
                "created_at": created_at,
                "is_active": True,
                "event_type": "workshop",
                "participants_count": 85,
                "status": "past"
            },
            {
                "name": "AI & ML Workshop",
                "description": "Hands-on workshop on Artificial Intelligence and Machine Learning",
                "date": "2024-10-20",
                "venue": "Computer Center, GNDEC",
                "image": "ai-ml-workshop.jpg",
                "registration_link": "",
                "created_at": created_at,
                "is_active": True,
                "event_type": "workshop",
                "participants_count": 120,
                "status": "past"
            },
            {
                "name": "Hackathon 2024",
                "description": "24-hour coding competition for innovative solutions",
                "date": "2024-09-10",
                "venue": "Main Auditorium, GNDEC",
                "image": "hackathon-2024.jpg",
                "registration_link": "",
                "created_at": created_at,
                "is_active": True,
                "event_type": "competition",
                "participants_count": 150,
                "status": "past"
            },
            {
                "name": "Resume Writing Workshop",
                "description": "Master the art of crafting compelling resumes",
                "date": "2021-07-02",
                "venue": "CML Seminar Hall",
                "image": "placeholder-event.jpg",
                "registration_link": "",
                "created_at": created_at,
                "is_active": True,
                "event_type": "workshop",
                "participants_count": 65,
                "status": "past"
            },
            {
                "name": "PYCON 2022",
                "description": "Python programming conference",
                "date": "2022-08-20",
                "venue": "Tech Convention Center",
                "image": "placeholder-event.jpg",
                "registration_link": "",
                "created_at": created_at,
                "is_active": True,
                "event_type": "conference",
                "participants_count": 250,
                "status": "past"
            },
            {
                "name": "Recruitments 2023",
                "description": "Annual recruitment drive",
                "date": "2023-08-28",
                "venue": "CML Center",
                "image": "placeholder-event.jpg",
                "registration_link": "",
                "created_at": created_at,
                "is_active": True,
                "event_type": "recruitment",
                "participants_count": 135,
                "status": "past"
            },
            {
                "name": "Blockchain Workshop",
                "description": "Introduction to blockchain technology and applications",
                "date": upcoming_dates[0],
                "venue": "CML Lab, GNDEC",
                "image": "placeholder-event.jpg",
                "registration_link": "",
                "created_at": created_at,
                "is_active": True,
                "event_type": "workshop",
                "participants_count": 0,
                "status": "upcoming"
            },
            {
                "name": "Data Science Conference",
                "description": "Advanced data science techniques and applications",
                "date": upcoming_dates[1],
                "venue": "Main Auditorium",
                "image": "placeholder-event.jpg",
                "registration_link": "",
                "created_at": created_at,
                "is_active": True,
                "event_type": "conference",
                "participants_count": 0,
                "status": "upcoming"
            },
            {
                "name": "Startup Pitch Competition",
                "description": "Pitch your startup ideas to mentors",
                "date": upcoming_dates[2],
                "venue": "Entrepreneurship Cell",
                "image": "placeholder-event.jpg",
                "registration_link": "",
                "created_at": created_at,
                "is_active": True,
                "event_type": "competition",
                "participants_count": 0,
                "status": "upcoming"
            }
        ]

        for event in starter_events:
            event["id"] = next_id("events")
            data["events"].append(event)
        changed = True

    if not data["team_members"]:
        starter_team = [
    ("Amrin Kaur", "Convenor", "Computer Science", "Final Year", "manwinder.jpg",
     "Passionate about AI and open-source development"),

    ("Birti Kaur", "Co Convenor", "Electronics", "Third Year", "himanshi.jpg",
     "Expert in IoT and embedded systems"),

    ("Harseerat Singh", "Co Convenor", "Mechanical", "Third Year", "japneesh-singh.jpg",
     "Full-stack developer and UI/UX enthusiast"),

    ("Chirag", "Moderator", "Information Technology", "Second Year", "chirag.jpeg",
     "Organizes and manages event logistics with precision and creativity."),

    ("Baani Uberoi", "Secretary", "Computer Science", "Second Year", "baani.jpeg", ""),

    ("Sagar Saini", "Technical Head", "Computer Science", "Second Year", "sagar.jpeg",
     "Creates amazing designs for our events and promotions with attention to detail."),

    ("Sehvir Singh", "Discipline", "Electronics", "Second Year", "prabhanjot-singh.jpg",
     "Manages communications and builds partnerships with other clubs and organizations."),
    
    ("Sahibjot Singh","Photograhpy","Computer Science","Second Year","","")

    ("Sharanpreet Singh", "Creative Head", "Computer Science", "Third Year", "ashmeen-kaur.jpg",
     "Organizes and manages event logistics with precision and creativity."),

    ("Arvind", "Event Management", "Mechanical", "Third Year", "maniderjeet-singh.jpg",
     "Creates amazing designs for our events and promotions with attention to detail.")
]
        

        for order, item in enumerate(starter_team):
            name, role, department, year, image, bio = item
            data["team_members"].append({
                "id": next_id("team_members"),
                "name": name,
                "role": role,
                "department": department,
                "year": year,
                "email": "",
                "linkedin": "",
                "image": image,
                "bio": bio,
                "display_order": order,
                "is_active": True
            })
        changed = True

    sync_counters()

    if changed:
        save_data(data)

def sync_event_statuses():
    today = datetime.now().strftime("%Y-%m-%d")
    changed = False

    for event in data["events"]:
        if not event.get("is_active", True):
            continue

        old_status = event.get("status")
        new_status = "upcoming" if event.get("date", "") >= today else "past"

        if old_status != new_status:
            event["status"] = new_status
            changed = True

    if changed:
        save_data(data)

def find_by_id(collection_name, item_id):
    for item in data[collection_name]:
        if int(item.get("id", -1)) == int(item_id):
            return item
    return None

# ============================================================
# HELPERS
# ============================================================

ALLOWED_IMAGE_EXTENSIONS = {
    "jpg", "jpeg", "png", "gif", "webp", "heic", "heif"
}

CLOUDINARY_FOLDER_PREFIX = "cml"

ALLOWED_EVENT_TYPES = {
    "workshop", "conference", "competition", "recruitment", "seminar",
    "project", "community", "cultural", "sports", "talk", "webinar",
    "trip", "other"
}

def sanitize_input(value):
    if isinstance(value, dict):
        return {
            key: html.escape(str(val)) if val is not None else val
            for key, val in value.items()
        }
    if isinstance(value, str):
        return html.escape(value)
    return value

def validate_with_cpp(type_name, value):
    try:
        validator_path = os.path.join(BASE_DIR, "validator.exe")

        if os.path.exists(validator_path):
            result = subprocess.run(
                [validator_path, type_name, value],
                capture_output=True,
                text=True
            )
            return result.returncode == 0, result.stdout.strip()

        if type_name == "email":
            valid = re.match(
                r"^[^@\s]+@[^@\s]+\.[^@\s]+$",
                value or ""
            ) is not None
            return valid, "Valid email" if valid else "Invalid email"

        if type_name == "phone":
            cleaned = re.sub(r"[\s\-()+]", "", value or "")
            valid = cleaned.isdigit() and 10 <= len(cleaned) <= 15
            return valid, "Valid phone" if valid else "Invalid phone"

        return False, "Unknown validation type"

    except Exception as exc:
        return False, str(exc)

def format_date_for_display(date_str):
    try:
        return datetime.strptime(
            date_str, "%Y-%m-%d"
        ).strftime("%d %B %Y")
    except (TypeError, ValueError):
        return date_str

def format_event(event):
    if not event:
        return None

    result = dict(event)
    result["formatted_date"] = format_date_for_display(result.get("date", ""))
    return result

def format_event_list(events):
    return [format_event(event) for event in events]

def parse_bool(value):
    if isinstance(value, bool):
        return value
    if isinstance(value, (int, float)):
        return bool(value)
    if isinstance(value, str):
        return value.strip().lower() in {"1", "true", "yes", "on"}
    return False

def escaped_regex(value):
    return re.compile(re.escape(value), re.IGNORECASE)

def is_external_url(value):
    return isinstance(value, str) and value.startswith(
        ("http://", "https://", "data:")
    )

def image_src(value, folder="events", fallback="placeholder-event.jpg"):
    image_value = (value or fallback or "").strip()

    if not image_value:
        return ""

    if is_external_url(image_value) or image_value.startswith("/static/"):
        return image_value

    return f"/static/images/{folder}/{image_value}"

@app.context_processor
def inject_image_helpers():
    return {"image_src": image_src}

def get_request_data():
    if request.form:
        return request.form.to_dict()
    return request.get_json(silent=True) or {}

def get_uploaded_image_file():
    for field_name in ("image", "image_file", "file", "photo"):
        uploaded_file = request.files.get(field_name)
        if uploaded_file and uploaded_file.filename:
            return uploaded_file
    return None

def validate_image_file(uploaded_file):
    filename = uploaded_file.filename or ""
    extension = (
        filename.rsplit(".", 1)[-1].lower()
        if "." in filename else ""
    )

    if extension not in ALLOWED_IMAGE_EXTENSIONS:
        return (
            "Invalid image type. Allowed: "
            + ", ".join(sorted(ALLOWED_IMAGE_EXTENSIONS))
        )

    mimetype = (uploaded_file.mimetype or "").lower()

    if (
        mimetype
        and not mimetype.startswith("image/")
        and extension not in {"heic", "heif"}
    ):
        return "Only image files are allowed"

    return None

def upload_image_to_cloudinary(uploaded_file, folder):
    if not uploaded_file or not uploaded_file.filename:
        return None, None

    validation_error = validate_image_file(uploaded_file)

    if validation_error:
        return None, validation_error

    if cloudinary is None:
        return None, (
            "Cloudinary package is not installed. "
            "Run pip install -r requirements.txt."
        )

    required_env = ("CLOUD_NAME", "API_KEY", "API_SECRET")
    missing = [key for key in required_env if not os.environ.get(key)]

    if missing:
        return None, (
            "Missing Cloudinary configuration: "
            + ", ".join(missing)
        )

    try:
        result = cloudinary.uploader.upload(
            uploaded_file,
            folder=f"{CLOUDINARY_FOLDER_PREFIX}/{folder}",
            resource_type="image"
        )

        secure_url = result.get("secure_url")

        if not secure_url:
            return None, (
                "Cloudinary upload succeeded but did not return a secure URL"
            )

        return secure_url, None

    except Exception as exc:
        print(f"Cloudinary upload failed: {exc}")
        return None, "Image upload failed. Please try again."

def normalize_event_payload(data, uploaded_image_url=None):
    if not data:
        return None, {"error": "No event data provided"}

    required_fields = ["name", "date", "venue"]

    for field in required_fields:
        if not str(data.get(field, "")).strip():
            return None, {"error": f"{field} is required"}

    try:
        datetime.strptime(data["date"], "%Y-%m-%d")
    except (TypeError, ValueError):
        return None, {"error": "date must use YYYY-MM-DD format"}

    event_type = str(
        data.get("event_type", "workshop")
    ).strip().lower()

    if event_type not in ALLOWED_EVENT_TYPES:
        return None, {
            "error": (
                "event_type must be one of: "
                + ", ".join(sorted(ALLOWED_EVENT_TYPES))
            )
        }

    try:
        participants_count = int(
            data.get("participants_count", 0) or 0
        )
    except (TypeError, ValueError):
        return None, {
            "error": "participants_count must be a number"
        }

    date_value = data["date"]

    status = str(
        data.get("status")
        or (
            "upcoming"
            if date_value >= datetime.now().strftime("%Y-%m-%d")
            else "past"
        )
    ).strip().lower()

    if status not in {"upcoming", "past"}:
        return None, {
            "error": "status must be upcoming or past"
        }

    payload = {
        "name": str(data["name"]).strip(),
        "description": str(data.get("description", "")).strip(),
        "date": date_value,
        "venue": str(data["venue"]).strip(),
        "image": (
            uploaded_image_url
            or str(data.get("image") or "placeholder-event.jpg").strip()
        ),
        "registration_link": str(
            data.get("registration_link", "")
        ).strip(),
        "event_type": event_type,
        "participants_count": max(participants_count, 0),
        "status": status
    }

    return payload, None

def prepare_event_payload():
    data_value = get_request_data()
    uploaded_file = get_uploaded_image_file()

    cloudinary_url, upload_error = upload_image_to_cloudinary(
        uploaded_file,
        "events"
    )

    if upload_error:
        return None, {"error": upload_error}

    return normalize_event_payload(
        data_value,
        uploaded_image_url=cloudinary_url
    )

def insert_event(payload):
    event = dict(payload)
    event.update({
        "id": next_id("events"),
        "created_at": now_string(),
        "is_active": parse_bool(event.get("is_active", True))
    })

    data["events"].append(event)
    save_data(data)

    return format_event(event)

# ============================================================
# INITIALIZE LOCAL DATABASE
# ============================================================

seed_data()
sync_event_statuses()

# ============================================================
# MAIN WEBSITE ROUTES
# ============================================================

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/about")
def about():
    return render_template("about.html")

@app.route("/events")
def events_page():
    return render_template("events.html")

@app.route("/events/archive")
def events_archive():
    return render_template("archive.html")

@app.route("/event/<int:event_id>")
def event_detail(event_id):
    event = find_by_id("events", event_id)

    if event and event.get("is_active", True):
        return render_template(
            "event_detail.html",
            event=format_event(event)
        )

    return render_template("404.html"), 404

@app.route("/team")
def team_page():
    return render_template("team.html")

@app.route("/join")
def join_page():
    return render_template("join.html")

@app.route("/gallery")
def gallery_page():
    return render_template("gallery.html")

@app.route("/contact")
def contact_page():
    return render_template("contact.html")

@app.route("/departments")
def departments_page():
    return render_template("departments.html")

@app.route("/admissions")
def admissions_page():
    return render_template("admissions.html")

@app.route("/courses")
def courses_page():
    return render_template("courses.html")

@app.route("/workshops")
def workshops_page():
    return render_template("workshops.html")

@app.route("/seminars")
def seminars_page():
    return render_template("seminars.html")

@app.route("/competitions")
def competitions_page():
    return render_template("competitions.html")

@app.route("/projects")
def projects_page():
    return render_template("projects.html")

@app.route("/mentorship")
def mentorship_page():
    return render_template("mentorship.html")

@app.route("/admin")
def admin_dashboard():
    return render_template("admin.html")

# ============================================================
# MEMBER / CONTACT APIs
# ============================================================

@app.route("/api/join", methods=["POST"])
def join_club():
    try:
        request_data = request.get_json(silent=True) or {}

        if not request_data:
            return jsonify({"error": "No data provided"}), 400

        required_fields = [
            "name", "email", "phone", "department", "year"
        ]

        for field in required_fields:
            if not request_data.get(field):
                return jsonify({
                    "error": f"{field} is required"
                }), 400

        sanitized_data = sanitize_input(request_data)

        valid_email, _ = validate_with_cpp(
            "email",
            sanitized_data["email"]
        )
        valid_phone, _ = validate_with_cpp(
            "phone",
            sanitized_data["phone"]
        )

        if not valid_email:
            return jsonify({
                "error": "Invalid email address"
            }), 400

        if not valid_phone:
            return jsonify({
                "error": "Invalid phone number"
            }), 400

        email = sanitized_data["email"].strip().lower()

        if any(
            member.get("email", "").lower() == email
            for member in data["members"]
        ):
            return jsonify({
                "error": "Email already registered"
            }), 400

        member_id = next_id("members")

        member = {
            "id": member_id,
            "name": sanitized_data["name"],
            "email": email,
            "phone": sanitized_data["phone"],
            "department": sanitized_data["department"],
            "year": sanitized_data["year"],
            "interests": sanitized_data.get("interests", ""),
            "message": sanitized_data.get("message", ""),
            "created_at": now_string(),
            "status": "pending"
        }

        data["members"].append(member)
        save_data(data)

        return jsonify({
            "message": (
                "Application submitted successfully! "
                "We will contact you soon."
            ),
            "member_id": member_id
        }), 201

    except Exception as exc:
        print(f"Error in join_club: {exc}")
        return jsonify({
            "error": "Internal server error"
        }), 500

@app.route("/api/contact", methods=["POST"])
def contact_api():
    try:
        request_data = request.get_json(silent=True) or {}

        if not request_data:
            return jsonify({"error": "No data provided"}), 400

        required_fields = ["name", "email", "message"]

        for field in required_fields:
            if not request_data.get(field):
                return jsonify({
                    "error": f"{field} is required"
                }), 400

        sanitized_data = sanitize_input(request_data)

        valid_email, _ = validate_with_cpp(
            "email",
            sanitized_data["email"]
        )

        if not valid_email:
            return jsonify({
                "error": "Invalid email address"
            }), 400

        contact_id = next_id("contacts")

        contact = {
            "id": contact_id,
            "name": sanitized_data["name"],
            "email": sanitized_data["email"],
            "subject": sanitized_data.get("subject", ""),
            "message": sanitized_data["message"],
            "created_at": now_string(),
            "replied": False
        }

        data["contacts"].append(contact)
        save_data(data)

        return jsonify({
            "message": (
                "Message sent successfully! "
                "We will get back to you soon."
            ),
            "contact_id": contact_id
        }), 201

    except Exception as exc:
        print(f"Error in contact_api: {exc}")
        return jsonify({
            "error": "Internal server error"
        }), 500

# ============================================================
# EVENT APIs
# ============================================================

@app.route("/api/events", methods=["GET"])
def get_events():
    try:
        sync_event_statuses()
        today = datetime.now().strftime("%Y-%m-%d")

        upcoming = [
            event for event in data["events"]
            if event.get("is_active", True)
            and event.get("date", "") >= today
        ]
        upcoming.sort(key=lambda event: event.get("date", ""))

        past = [
            event for event in data["events"]
            if event.get("is_active", True)
            and event.get("date", "") < today
        ]
        past.sort(key=lambda event: event.get("date", ""), reverse=True)

        return jsonify({
            "upcoming": format_event_list(upcoming),
            "past": format_event_list(past[:6])
        })

    except Exception as exc:
        print(f"Error in get_events: {exc}")
        return jsonify({
            "error": "Failed to fetch events"
        }), 500

@app.route("/api/events", methods=["POST"])
def create_event_api():
    try:
        payload, error = prepare_event_payload()

        if error:
            return jsonify(error), 400

        event = insert_event(payload)

        return jsonify({
            "message": "Event added successfully",
            "event": event
        }), 201

    except Exception as exc:
        print(f"Error in create_event_api: {exc}")
        return jsonify({
            "error": "Failed to add event"
        }), 500

@app.route("/api/events", methods=["DELETE"])
def delete_all_events_api():
    try:
        request_data = request.get_json(silent=True) or {}

        if request_data.get("confirm") != "DELETE_ALL_EVENTS":
            return jsonify({
                "error": "Confirmation required",
                "message": (
                    'Send JSON body: '
                    '{"confirm": "DELETE_ALL_EVENTS"}'
                )
            }), 400

        deleted_count = len(data["events"])
        data["events"] = []
        data["counters"]["events"] = 0
        save_data(data)

        return jsonify({
            "message": "All events deleted successfully",
            "deleted_count": deleted_count
        })

    except Exception as exc:
        print(f"Error in delete_all_events_api: {exc}")
        return jsonify({
            "error": "Failed to delete events"
        }), 500

@app.route("/api/events/<int:event_id>", methods=["DELETE"])
def delete_event_api(event_id):
    try:
        event = find_by_id("events", event_id)

        if not event:
            return jsonify({
                "error": "Event not found"
            }), 404

        data["events"] = [
            item for item in data["events"]
            if int(item.get("id", -1)) != event_id
        ]

        save_data(data)

        return jsonify({
            "message": "Event deleted successfully",
            "event_id": event["id"],
            "event_name": event["name"]
        })

    except Exception as exc:
        print(f"Error in delete_event_api: {exc}")
        return jsonify({
            "error": "Failed to delete event"
        }), 500

@app.route("/api/events/upcoming", methods=["DELETE"])
def delete_upcoming_events_api():
    try:
        request_data = request.get_json(silent=True) or {}

        if request_data.get("confirm") != "DELETE_UPCOMING_EVENTS":
            return jsonify({
                "error": "Confirmation required",
                "message": (
                    'Send JSON body: '
                    '{"confirm": "DELETE_UPCOMING_EVENTS"}'
                )
            }), 400

        sync_event_statuses()
        today = datetime.now().strftime("%Y-%m-%d")

        old_events = data["events"]

        data["events"] = [
            event for event in old_events
            if not (
                event.get("is_active", True)
                and event.get("date", "") >= today
            )
        ]

        deleted_count = len(old_events) - len(data["events"])
        save_data(data)

        return jsonify({
            "message": "Upcoming events deleted successfully",
            "deleted_count": deleted_count
        })

    except Exception as exc:
        print(f"Error in delete_upcoming_events_api: {exc}")
        return jsonify({
            "error": "Failed to delete upcoming events"
        }), 500

@app.route("/api/events/past", methods=["POST"])
def create_past_event_api():
    try:
        payload, error = prepare_event_payload()

        if error:
            return jsonify(error), 400

        today = datetime.now().strftime("%Y-%m-%d")

        if payload["date"] >= today:
            return jsonify({
                "error": "Past event date must be before today"
            }), 400

        payload["status"] = "past"
        event = insert_event(payload)

        return jsonify({
            "message": "Past event added successfully",
            "event": event
        }), 201

    except Exception as exc:
        print(f"Error in create_past_event_api: {exc}")
        return jsonify({
            "error": "Failed to add past event"
        }), 500

@app.route("/api/events/upcoming", methods=["GET"])
def get_upcoming_events():
    try:
        sync_event_statuses()
        today = datetime.now().strftime("%Y-%m-%d")

        events = [
            event for event in data["events"]
            if event.get("is_active", True)
            and event.get("date", "") >= today
        ]

        events.sort(key=lambda event: event.get("date", ""))

        return jsonify(format_event_list(events))

    except Exception as exc:
        print(f"Error in get_upcoming_events: {exc}")
        return jsonify({
            "error": "Failed to fetch upcoming events"
        }), 500

@app.route("/api/events/past", methods=["GET"])
def get_past_events():
    try:
        sync_event_statuses()

        page = max(request.args.get("page", 1, type=int), 1)
        limit = max(
            min(request.args.get("limit", 12, type=int), 100),
            1
        )
        offset = (page - 1) * limit
        today = datetime.now().strftime("%Y-%m-%d")

        events = [
            event for event in data["events"]
            if event.get("is_active", True)
            and event.get("date", "") < today
        ]

        events.sort(
            key=lambda event: event.get("date", ""),
            reverse=True
        )

        total = len(events)
        page_events = events[offset:offset + limit]

        return jsonify({
            "events": format_event_list(page_events),
            "total": total,
            "page": page,
            "limit": limit,
            "total_pages": (total + limit - 1) // limit
        })

    except Exception as exc:
        print(f"Error in get_past_events: {exc}")
        return jsonify({
            "error": "Failed to fetch past events"
        }), 500

@app.route("/api/events/archive", methods=["GET"])
def get_events_archive():
    try:
        sync_event_statuses()

        page = max(request.args.get("page", 1, type=int), 1)
        year = request.args.get("year")
        event_type = request.args.get("type")
        sort_type = request.args.get("sort", "date_desc")
        search = request.args.get("search")
        limit = max(
            min(request.args.get("limit", 12, type=int), 100),
            1
        )

        today = datetime.now().strftime("%Y-%m-%d")

        events = [
            event for event in data["events"]
            if event.get("is_active", True)
            and event.get("date", "") < today
        ]

        if year and year != "all":
            events = [
                event for event in events
                if event.get("date", "").startswith(f"{year}-")
            ]

        if event_type and event_type != "all":
            events = [
                event for event in events
                if event.get("event_type") == event_type
            ]

        if search and search.strip():
            pattern = escaped_regex(search.strip())

            events = [
                event for event in events
                if pattern.search(str(event.get("name", "")))
                or pattern.search(str(event.get("description", "")))
                or pattern.search(str(event.get("venue", "")))
            ]

        if sort_type == "date_desc":
            events.sort(
                key=lambda event: event.get("date", ""),
                reverse=True
            )
        elif sort_type == "date_asc":
            events.sort(
                key=lambda event: event.get("date", "")
            )
        elif sort_type == "name":
            events.sort(
                key=lambda event: event.get("name", "").lower()
            )
        elif sort_type == "participants":
            events.sort(
                key=lambda event: event.get("participants_count", 0),
                reverse=True
            )
        else:
            events.sort(
                key=lambda event: event.get("date", ""),
                reverse=True
            )

        total = len(events)
        offset = (page - 1) * limit
        page_events = events[offset:offset + limit]

        result = format_event_list(page_events)

        for event in result:
            try:
                event["year"] = datetime.strptime(
                    event["date"], "%Y-%m-%d"
                ).year
            except (KeyError, TypeError, ValueError):
                event["year"] = None

        return jsonify({
            "events": result,
            "total": total,
            "page": page,
            "limit": limit,
            "total_pages": (total + limit - 1) // limit
        })

    except Exception as exc:
        print(f"Error in get_events_archive: {exc}")
        return jsonify({
            "error": "Failed to fetch archive events"
        }), 500

@app.route("/api/events/years", methods=["GET"])
def get_event_years():
    try:
        today = datetime.now().strftime("%Y-%m-%d")

        years = sorted({
            event.get("date", "")[:4]
            for event in data["events"]
            if event.get("is_active", True)
            and event.get("date", "") < today
            and event.get("date")
        }, reverse=True)

        return jsonify(years)

    except Exception as exc:
        return jsonify({"error": str(exc)}), 500

@app.route("/api/events/types", methods=["GET"])
def get_event_types():
    try:
        types = sorted({
            event.get("event_type")
            for event in data["events"]
            if event.get("is_active", True)
            and event.get("event_type")
        })

        return jsonify(types)

    except Exception as exc:
        return jsonify({"error": str(exc)}), 500

@app.route("/api/events/stats", methods=["GET"])
def get_event_stats():
    try:
        sync_event_statuses()

        today = datetime.now().strftime("%Y-%m-%d")

        active_events = [
            event for event in data["events"]
            if event.get("is_active", True)
        ]

        past_events = [
            event for event in active_events
            if event.get("date", "") < today
        ]

        upcoming_events = [
            event for event in active_events
            if event.get("date", "") >= today
        ]

        type_stats = {}

        for event in active_events:
            event_type = event.get("event_type")

            if event_type:
                type_stats[event_type] = (
                    type_stats.get(event_type, 0) + 1
                )

        total_participants = sum(
            int(event.get("participants_count", 0) or 0)
            for event in active_events
        )

        year_counts = {}

        for event in active_events:
            date_value = event.get("date")

            if date_value:
                year = date_value[:4]
                year_counts[year] = year_counts.get(year, 0) + 1

        year_stats = [
            {"year": year, "count": count}
            for year, count in sorted(
                year_counts.items(),
                reverse=True
            )
        ]

        return jsonify({
            "total_events": len(active_events),
            "past_events": len(past_events),
            "upcoming_events": len(upcoming_events),
            "type_stats": type_stats,
            "total_participants": total_participants,
            "year_stats": year_stats
        })

    except Exception as exc:
        return jsonify({"error": str(exc)}), 500

@app.route("/api/events/search", methods=["GET"])
def search_events():
    try:
        sync_event_statuses()

        query = request.args.get("q", "").strip()

        if not query:
            return jsonify({
                "events": [],
                "total": 0
            })

        pattern = escaped_regex(query)

        events = [
            event for event in data["events"]
            if event.get("is_active", True)
            and (
                pattern.search(str(event.get("name", "")))
                or pattern.search(str(event.get("description", "")))
                or pattern.search(str(event.get("venue", "")))
            )
        ]

        events.sort(
            key=lambda event: event.get("date", ""),
            reverse=True
        )

        events = events[:20]

        return jsonify({
            "events": format_event_list(events),
            "total": len(events)
        })

    except Exception as exc:
        print(f"Error in search_events: {exc}")
        return jsonify({
            "error": "Failed to search events"
        }), 500

# ============================================================
# TEAM API
# ============================================================

@app.route("/api/team", methods=["GET"])
def get_team():
    try:
        role_order = {
            "Faculty Coordinator": 1,
            "Convenor": 2,
            "Co Convenor": 3,
            "Moderator": 4,
            "Creative Head": 5,
            "Database Head": 6,
            "Photography Head": 7,
            "Promotion Head": 8,
            "Pro": 9,
            "P.R.O": 9
        }

        team = [
            dict(member)
            for member in data["team_members"]
            if member.get("is_active", True)
        ]

        team.sort(key=lambda member: (
            member.get("display_order", 0),
            role_order.get(member.get("role"), 10),
            member.get("name", "")
        ))

        return jsonify(team)

    except Exception as exc:
        print(f"Error in get_team: {exc}")
        return jsonify({
            "error": "Failed to fetch team members"
        }), 500

# ============================================================
# ADMIN APIs
# ============================================================

@app.route("/api/admin/members", methods=["GET"])
def get_members_admin():
    try:
        members = sorted(
            data["members"],
            key=lambda item: item.get("created_at", ""),
            reverse=True
        )
        return jsonify(members)

    except Exception as exc:
        print(f"Error in get_members_admin: {exc}")
        return jsonify({
            "error": "Failed to fetch members"
        }), 500

@app.route("/api/admin/contacts", methods=["GET"])
def get_contacts_admin():
    try:
        contacts = sorted(
            data["contacts"],
            key=lambda item: item.get("created_at", ""),
            reverse=True
        )
        return jsonify(contacts)

    except Exception as exc:
        print(f"Error in get_contacts_admin: {exc}")
        return jsonify({
            "error": "Failed to fetch contacts"
        }), 500

@app.route("/api/admin/events", methods=["GET"])
def get_events_admin():
    try:
        sync_event_statuses()

        events = sorted(
            data["events"],
            key=lambda item: item.get("date", ""),
            reverse=True
        )

        return jsonify(format_event_list(events))

    except Exception as exc:
        print(f"Error in get_events_admin: {exc}")
        return jsonify({
            "error": "Failed to fetch events"
        }), 500

@app.route("/api/admin/add-event", methods=["POST"])
def add_event():
    try:
        payload, error = prepare_event_payload()

        if error:
            return jsonify(error), 400

        event = insert_event(payload)

        return jsonify({
            "message": "Event added successfully",
            "event_id": event["id"],
            "event": event
        }), 201

    except Exception as exc:
        print(f"Error in add_event: {exc}")
        return jsonify({
            "error": "Failed to add event"
        }), 500

@app.route("/api/admin/update-event/<int:event_id>", methods=["PUT"])
def update_event(event_id):
    try:
        request_data = get_request_data()
        uploaded_file = get_uploaded_image_file()

        cloudinary_url, upload_error = upload_image_to_cloudinary(
            uploaded_file,
            "events"
        )

        if upload_error:
            return jsonify({"error": upload_error}), 400

        if cloudinary_url:
            request_data["image"] = cloudinary_url

        if not request_data:
            return jsonify({
                "error": "No data provided"
            }), 400

        event = find_by_id("events", event_id)

        if not event:
            return jsonify({
                "error": "Event not found"
            }), 404

        allowed_fields = [
            "name",
            "description",
            "date",
            "venue",
            "image",
            "registration_link",
            "event_type",
            "participants_count",
            "status",
            "is_active"
        ]

        updates = {}

        for field in allowed_fields:
            if field not in request_data:
                continue

            value = request_data[field]

            if field == "date":
                try:
                    datetime.strptime(value, "%Y-%m-%d")
                except (TypeError, ValueError):
                    return jsonify({
                        "error": "date must use YYYY-MM-DD format"
                    }), 400

            elif field == "participants_count":
                try:
                    value = max(int(value or 0), 0)
                except (TypeError, ValueError):
                    return jsonify({
                        "error": "participants_count must be a number"
                    }), 400

            elif field == "is_active":
                value = parse_bool(value)

            elif field == "status":
                value = str(value).strip().lower()

                if value not in {"upcoming", "past"}:
                    return jsonify({
                        "error": "status must be upcoming or past"
                    }), 400

            elif field == "event_type":
                value = str(value).strip().lower()

                if value not in ALLOWED_EVENT_TYPES:
                    return jsonify({
                        "error": (
                            "event_type must be one of: "
                            + ", ".join(sorted(ALLOWED_EVENT_TYPES))
                        )
                    }), 400

            elif isinstance(value, str):
                value = value.strip()

            updates[field] = value

        if not updates:
            return jsonify({
                "error": "No fields to update"
            }), 400

        event.update(updates)
        save_data(data)

        return jsonify({
            "message": "Event updated successfully",
            "event": format_event(event)
        })

    except Exception as exc:
        print(f"Error in update_event: {exc}")
        return jsonify({
            "error": "Failed to update event"
        }), 500

# ============================================================
# STATIC FILES
# ============================================================

@app.route("/static/images/<path:filename>")
def serve_images(filename):
    return send_from_directory(
        os.path.join(PROJECT_ROOT, "static", "images"),
        filename
    )

@app.route("/static/css/<path:filename>")
def serve_css(filename):
    return send_from_directory(
        os.path.join(PROJECT_ROOT, "static", "css"),
        filename
    )

@app.route("/static/js/<path:filename>")
def serve_js(filename):
    return send_from_directory(
        os.path.join(PROJECT_ROOT, "static", "js"),
        filename
    )

# ============================================================
# ERROR HANDLERS
# ============================================================

@app.errorhandler(404)
def page_not_found(e):
    return render_template("404.html"), 404

@app.errorhandler(500)
def internal_server_error(e):
    return render_template("500.html"), 500

# ============================================================
# START SERVER
# ============================================================

if __name__ == "__main__":
    print("=" * 55)
    print("CML WEBSITE")
    print("=" * 55)
    print(f"Project root : {PROJECT_ROOT}")
    print(f"Templates    : {os.path.join(PROJECT_ROOT, 'templates')}")
    print(f"Static       : {os.path.join(PROJECT_ROOT, 'static')}")
    print(f"Data file    : {DATA_FILE}")
    print()
    print("MongoDB      : DISABLED")
    print("Database     : JSON file")
    print()
    print("Website: http://127.0.0.1:5000")
    print("Admin:   http://127.0.0.1:5000/admin")
    print("=" * 55)

    app.run(
        debug=True,
        host="0.0.0.0",
        port=5000
    )
