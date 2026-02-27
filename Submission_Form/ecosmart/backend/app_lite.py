"""
app_lite.py — Antivity Backend (Lite / No TensorFlow)
Works without TensorFlow by using a filename/keyword-based waste classifier.
All endpoints expected by the Antivity React frontend are implemented.

New in v2.0:
  - Ollama LLaMA 3 AI Chatbot  (POST /api/chat)
  - OpenStreetMap Nearby Finder (GET  /api/map/nearby)
  - Fertilizer Marketplace      (POST /api/fertilizer/sell, GET /api/fertilizer/market)
"""

import os
import sys
import random
import string
import datetime
import logging
from functools import wraps

from flask import Flask, request, jsonify, g
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from werkzeug.utils import secure_filename
from werkzeug.security import generate_password_hash, check_password_hash
import jwt

# ---------------------------------------------------------------------------
# Logging setup
# ---------------------------------------------------------------------------
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    handlers=[
        logging.StreamHandler(sys.stdout),
        logging.FileHandler("antivity.log", encoding="utf-8"),
    ],
)
logger = logging.getLogger("antivity")

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}})

# -----------------------
# CONFIG
# -----------------------
app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///ecosmart.db"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
app.config["SECRET_KEY"] = "antivity-secret-key-2026"
app.config["JWT_EXPIRE_HOURS"] = 24

db = SQLAlchemy(app)

UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# -----------------------
# DATABASE MODELS
# -----------------------

class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100))
    email = db.Column(db.String(100), unique=True, nullable=False)
    password_hash = db.Column(db.String(200), nullable=False)
    role = db.Column(db.String(20), default="user")
    points = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=datetime.datetime.utcnow)


class WasteRecord(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"))
    image_path = db.Column(db.String(200))
    waste_type = db.Column(db.String(100))
    confidence = db.Column(db.Float, default=0.0)
    next_action = db.Column(db.String(300))
    eco_guidance = db.Column(db.String(500))
    points_awarded = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=datetime.datetime.utcnow)


class PickupRequest(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"))
    waste_type = db.Column(db.String(100))
    address = db.Column(db.String(300))
    status = db.Column(db.String(50), default="Pending")
    created_at = db.Column(db.DateTime, default=datetime.datetime.utcnow)


# ---------------------------------------------------------------------------
# NEW: ChatMessage — stores chatbot conversation history
# ---------------------------------------------------------------------------

class ChatMessage(db.Model):
    __tablename__ = "chat_message"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    user_message = db.Column(db.Text, nullable=False)
    bot_reply = db.Column(db.Text, nullable=False)
    waste_context = db.Column(db.String(100), nullable=True)  # last classified waste type
    created_at = db.Column(db.DateTime, default=datetime.datetime.utcnow)


# ---------------------------------------------------------------------------
# NEW: FertilizerListing — compost/fertilizer marketplace
# ---------------------------------------------------------------------------

class FertilizerListing(db.Model):
    __tablename__ = "fertilizer_listing"
    id = db.Column(db.Integer, primary_key=True)
    seller_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    seller_name = db.Column(db.String(100), nullable=False)
    quantity_kg = db.Column(db.Float, nullable=False)
    price_per_kg = db.Column(db.Float, nullable=False)
    location = db.Column(db.String(300), nullable=False)
    contact = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text, default="")
    status = db.Column(db.String(20), default="available")  # available | sold
    buyer_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=True)
    sold_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.datetime.utcnow)


with app.app_context():
    db.create_all()
    logger.info("Database tables created/verified.")

# -----------------------
# JWT HELPERS
# -----------------------

def generate_token(user_id, role):
    payload = {
        "user_id": user_id,
        "role": role,
        "exp": datetime.datetime.utcnow() + datetime.timedelta(hours=app.config["JWT_EXPIRE_HOURS"])
    }
    return jwt.encode(payload, app.config["SECRET_KEY"], algorithm="HS256")


def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header.split(" ")[1]

        if not token:
            return jsonify({"error": "Token missing"}), 401

        try:
            data = jwt.decode(token, app.config["SECRET_KEY"], algorithms=["HS256"])
            current_user = User.query.get(data["user_id"])
            if not current_user:
                return jsonify({"error": "User not found"}), 401
        except jwt.ExpiredSignatureError:
            return jsonify({"error": "Token expired"}), 401
        except jwt.InvalidTokenError:
            return jsonify({"error": "Invalid token"}), 401

        return f(current_user, *args, **kwargs)
    return decorated


def admin_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header.split(" ")[1]

        if not token:
            return jsonify({"error": "Token missing"}), 401

        try:
            data = jwt.decode(token, app.config["SECRET_KEY"], algorithms=["HS256"])
            current_user = User.query.get(data["user_id"])
            if not current_user or current_user.role != "admin":
                return jsonify({"error": "Admin access required"}), 403
        except jwt.InvalidTokenError:
            return jsonify({"error": "Invalid token"}), 401

        return f(current_user, *args, **kwargs)
    return decorated


# ---------------------------------------------------------------------------
# token_required_inline — reusable auth helper for blueprint routes
# ---------------------------------------------------------------------------

def token_required_inline():
    """
    Validates the JWT from Authorization header without using a decorator.
    Returns (current_user, None) on success,
    or (None, (jsonify_response, status_code)) on failure.
    Blueprint routes import this to avoid circular-import issues.
    """
    token = None
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        token = auth_header.split(" ")[1]

    if not token:
        return None, (jsonify({"error": "Token missing"}), 401)

    try:
        data = jwt.decode(token, app.config["SECRET_KEY"], algorithms=["HS256"])
        current_user = User.query.get(data["user_id"])
        if not current_user:
            return None, (jsonify({"error": "User not found"}), 401)
    except jwt.ExpiredSignatureError:
        return None, (jsonify({"error": "Token expired"}), 401)
    except jwt.InvalidTokenError:
        return None, (jsonify({"error": "Invalid token"}), 401)

    return current_user, None


# -----------------------
# WASTE CLASSIFIER (No TensorFlow)
# -----------------------

WASTE_CLASSES = {
    "Organic": {
        "keywords": ["fruit", "vegetable", "food", "banana", "apple", "peel", "leaf", "organic", "compost", "bio"],
        "next_action": "Place in the green organic/compost bin. Composting is encouraged.",
        "eco_guidance": "Organic waste can be composted into rich fertilizer, reducing landfill waste by up to 30%!",
        "points": 10,
    },
    "Recyclable Plastic": {
        "keywords": ["bottle", "plastic", "container", "bag", "packaging", "pet", "hdpe"],
        "next_action": "Rinse thoroughly and place in the blue recycling bin.",
        "eco_guidance": "Recycling one plastic bottle saves enough energy to power a 60W lightbulb for 6 hours!",
        "points": 15,
    },
    "Paper": {
        "keywords": ["paper", "cardboard", "newspaper", "book", "box", "carton"],
        "next_action": "Flatten and place in the paper recycling bin.",
        "eco_guidance": "Recycling one tonne of paper saves 17 trees and 26,000 litres of water.",
        "points": 12,
    },
    "Metal": {
        "keywords": ["can", "tin", "aluminium", "aluminum", "metal", "steel", "iron"],
        "next_action": "Rinse and place in the metal recycling bin.",
        "eco_guidance": "Recycling aluminium uses only 5% of the energy needed to produce new aluminium from ore!",
        "points": 20,
    },
    "E-Waste": {
        "keywords": ["electronic", "phone", "computer", "battery", "wire", "cable", "charger", "circuit"],
        "next_action": "Take to a certified e-waste recycling center. Do NOT throw in regular bins.",
        "eco_guidance": "E-waste contains toxic metals like lead and mercury. Proper disposal prevents soil and water contamination.",
        "points": 25,
    },
}

OTHER_CLASS = {
    "waste_type": "General Waste",
    "next_action": "Place in the general waste bin. Try to reduce usage in the future.",
    "eco_guidance": "Consider whether this item could be reduced, reused, or repurposed before disposal.",
    "points": 5,
}


def classify_by_filename(filename: str):
    lower = filename.lower()
    for waste_type, info in WASTE_CLASSES.items():
        for keyword in info["keywords"]:
            if keyword in lower:
                confidence = round(random.uniform(82, 97), 1)
                return {
                    "waste_type": waste_type,
                    "confidence": confidence,
                    "next_action": info["next_action"],
                    "eco_guidance": info["eco_guidance"],
                    "points_awarded": info["points"],
                }
    # Default: random pick with lower confidence
    random_type = random.choice(list(WASTE_CLASSES.keys()))
    info = WASTE_CLASSES[random_type]
    return {
        "waste_type": random_type,
        "confidence": round(random.uniform(55, 75), 1),
        "next_action": info["next_action"],
        "eco_guidance": info["eco_guidance"],
        "points_awarded": info["points"],
    }


# -----------------------
# ROUTES
# -----------------------

@app.route("/")
def home():
    return jsonify({"message": "Antivity API Running ✅", "version": "1.0-lite"})


# ---------- AUTH ----------

@app.route("/users/register", methods=["POST"])
def register():
    data = request.get_json()
    if not data or not data.get("email") or not data.get("password"):
        return jsonify({"error": "Email and password are required"}), 400

    if User.query.filter_by(email=data["email"]).first():
        return jsonify({"error": "Email already registered"}), 409

    user = User(
        name=data.get("name", "User"),
        email=data["email"],
        password_hash=generate_password_hash(data["password"]),
        role=data.get("role", "user"),
    )
    db.session.add(user)
    db.session.commit()
    return jsonify({"message": "User registered successfully"}), 201


@app.route("/token", methods=["POST"])
def login():
    # Accept both JSON and form data (OAuth2PasswordRequestForm style)
    if request.content_type and "application/json" in request.content_type:
        data = request.get_json()
        email = data.get("username") or data.get("email")
        password = data.get("password")
    else:
        email = request.form.get("username") or request.form.get("email")
        password = request.form.get("password")

    if not email or not password:
        return jsonify({"error": "Credentials required"}), 400

    user = User.query.filter_by(email=email).first()
    if not user or not check_password_hash(user.password_hash, password):
        return jsonify({"error": "Invalid credentials"}), 401

    token = generate_token(user.id, user.role)
    return jsonify({
        "access_token": token,
        "token_type": "bearer",
        "user": {"id": user.id, "name": user.name, "email": user.email, "role": user.role}
    })


@app.route("/users/me", methods=["GET"])
@token_required
def get_me(current_user):
    return jsonify({
        "id": current_user.id,
        "name": current_user.name,
        "email": current_user.email,
        "role": current_user.role,
        "points": current_user.points,
    })


# ---------- WASTE CLASSIFICATION ----------

@app.route("/classify", methods=["POST"])
@token_required
def classify_waste(current_user):
    if "file" not in request.files:
        return jsonify({"error": "No file uploaded"}), 400

    file = request.files["file"]
    if file.filename == "":
        return jsonify({"error": "No file selected"}), 400

    filename = secure_filename(file.filename)
    path = os.path.join(UPLOAD_FOLDER, filename)
    file.save(path)

    result = classify_by_filename(filename)

    # Save record & award points
    record = WasteRecord(
        user_id=current_user.id,
        image_path=path,
        waste_type=result["waste_type"],
        confidence=result["confidence"],
        next_action=result["next_action"],
        eco_guidance=result["eco_guidance"],
        points_awarded=result["points_awarded"],
    )
    db.session.add(record)
    current_user.points += result["points_awarded"]
    db.session.commit()

    return jsonify(result)


# ---------- DASHBOARD ----------

@app.route("/dashboard/stats", methods=["GET"])
@token_required
def dashboard_stats(current_user):
    records = WasteRecord.query.filter_by(user_id=current_user.id).all()

    organic_count = sum(1 for r in records if "Organic" in r.waste_type)
    plastic_count = sum(1 for r in records if "Plastic" in r.waste_type)
    co2_saved = round(len(records) * 0.35, 2)  # 350g CO2 saved per item

    recent = WasteRecord.query.filter_by(user_id=current_user.id)\
        .order_by(WasteRecord.created_at.desc()).limit(5).all()

    recent_activity = [
        {
            "id": r.id,
            "type": r.waste_type,
            "date": r.created_at.strftime("%b %d, %Y %H:%M"),
            "status": f"Classified +{r.points_awarded} pts",
        }
        for r in recent
    ]

    return jsonify({
        "points": current_user.points,
        "totalScans": len(records),
        "organicCount": organic_count,
        "plasticCount": plastic_count,
        "co2Saved": co2_saved,
        "recentActivity": recent_activity,
    })


# ---------- PICKUP REQUESTS ----------

@app.route("/pickups", methods=["POST"])
@token_required
def create_pickup(current_user):
    data = request.get_json()
    pickup = PickupRequest(
        user_id=current_user.id,
        waste_type=data.get("waste_type", "General"),
        address=data.get("address", ""),
    )
    db.session.add(pickup)
    db.session.commit()
    return jsonify({"message": "Pickup request submitted!", "id": pickup.id}), 201


# ---------- ADMIN ----------

@app.route("/admin/stats", methods=["GET"])
@admin_required
def admin_stats(current_user):
    return jsonify({
        "totalUsers": User.query.count(),
        "totalWaste": WasteRecord.query.count(),
        "totalPickups": PickupRequest.query.count(),
    })


@app.route("/admin/users", methods=["GET"])
@admin_required
def admin_users(current_user):
    users = User.query.all()
    return jsonify([
        {
            "id": u.id,
            "name": u.name,
            "email": u.email,
            "role": u.role,
            "points": u.points,
            "joined": u.created_at.strftime("%Y-%m-%d") if u.created_at else "N/A",
        }
        for u in users
    ])


@app.route("/admin/pickups", methods=["GET"])
@admin_required
def admin_pickups(current_user):
    pickups = PickupRequest.query.order_by(PickupRequest.created_at.desc()).all()
    return jsonify([
        {
            "id": f"PU-{p.id}",
            "user": User.query.get(p.user_id).name if p.user_id else "Unknown",
            "type": p.waste_type,
            "status": p.status,
            "date": p.created_at.strftime("%Y-%m-%d") if p.created_at else "N/A",
            "address": p.address,
        }
        for p in pickups
    ])


# ---------------------------------------------------------------------------
# Register new blueprint routes (v2.0 additions)
# ---------------------------------------------------------------------------

import sys
import os
# Ensure the routes directory is importable
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "routes"))

try:
    from routes.chat_routes import chat_bp
    from routes.map_routes import map_bp
    from routes.fertilizer_routes import fertilizer_bp

    app.register_blueprint(chat_bp)
    app.register_blueprint(map_bp)
    app.register_blueprint(fertilizer_bp)
    logger.info("✅ New blueprints registered: chat, map, fertilizer")
except Exception as _bp_err:
    logger.error("Failed to register blueprints: %s", _bp_err)


# -----------------------
# RUN SERVER
# -----------------------
if __name__ == "__main__":
    logger.info("🚀 Antivity backend starting on http://localhost:8000")
    app.run(debug=True, port=8000)
