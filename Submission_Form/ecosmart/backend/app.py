import joblib
import tensorflow as tf
import numpy as np
from tensorflow.keras.preprocessing import image
from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
import os
from werkzeug.utils import secure_filename
import requests

app = Flask(__name__)
CORS(app)

# -----------------------
# DATABASE CONFIG
# -----------------------
app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///ecosmart.db"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
db = SQLAlchemy(app)

# -----------------------
# LOAD MODELS (ONLY ONCE)
# -----------------------
model = tf.keras.applications.MobileNetV2(weights="imagenet")
yield_model = joblib.load("yield_model.pkl")

# -----------------------
# AI FUNCTIONS
# -----------------------

def classify_image(img_path):
    img = image.load_img(img_path, target_size=(224, 224))
    x = image.img_to_array(img)
    x = np.expand_dims(x, axis=0)
    x = tf.keras.applications.mobilenet_v2.preprocess_input(x)

    preds = model.predict(x)
    decoded = tf.keras.applications.mobilenet_v2.decode_predictions(preds, top=1)
    return decoded[0][0][1]


def map_to_waste_category(label):
    organic = ["banana", "apple", "orange", "lemon", "broccoli"]
    plastic = ["bottle"]
    metal = ["can"]
    paper = ["book"]

    if label in organic:
        return "Organic"
    elif label in plastic:
        return "Plastic"
    elif label in metal:
        return "Metal"
    elif label in paper:
        return "Paper"
    else:
        return "Other"


def predict_yield(weight):
    return float(yield_model.predict([[weight]])[0])


def get_nearby_buyers_osm(lat, lng):
    url = "https://nominatim.openstreetmap.org/search"

    params = {
        "q": "compost fertilizer shop",
        "format": "json",
        "limit": 5,
        "viewbox": f"{float(lng)-0.05},{float(lat)+0.05},{float(lng)+0.05},{float(lat)-0.05}",
        "bounded": 1
    }

    headers = {"User-Agent": "ecosmart-app"}

    response = requests.get(url, params=params, headers=headers)
    data = response.json()

    buyers = []

    for place in data:
        buyers.append({
            "name": place.get("display_name"),
            "lat": place.get("lat"),
            "lng": place.get("lon")
        })

    return buyers


# -----------------------
# DATABASE MODELS
# -----------------------

class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100))
    email = db.Column(db.String(100), unique=True)
    password = db.Column(db.String(100))


class Waste(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    image_path = db.Column(db.String(200))
    waste_type = db.Column(db.String(100))
    compost_output = db.Column(db.Float)
    earning = db.Column(db.Float)


with app.app_context():
    db.create_all()

# -----------------------
# FILE UPLOAD SETUP
# -----------------------
UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# -----------------------
# ROUTES
# -----------------------

@app.route("/")
def home():
    return {"message": "EcoSmart API Running"}

# ---------- AUTH ----------

@app.route("/register", methods=["POST"])
def register():
    data = request.json

    if User.query.filter_by(email=data["email"]).first():
        return jsonify({"error": "Email exists"}), 400

    user = User(
        name=data["name"],
        email=data["email"],
        password=data["password"]
    )

    db.session.add(user)
    db.session.commit()

    return jsonify({"message": "User registered"})


@app.route("/login", methods=["POST"])
def login():
    data = request.json

    user = User.query.filter_by(
        email=data["email"],
        password=data["password"]
    ).first()

    if user:
        return jsonify({"message": "Login success"})
    return jsonify({"error": "Invalid credentials"}), 401


# ---------- UPLOAD + AI ----------

@app.route("/upload-waste", methods=["POST"])
def upload_waste():

    if "image" not in request.files:
        return jsonify({"error": "No image"}), 400

    file = request.files["image"]
    filename = secure_filename(file.filename)
    path = os.path.join(UPLOAD_FOLDER, filename)
    file.save(path)

    imagenet_label = classify_image(path)
    waste_type = map_to_waste_category(imagenet_label)

    weight = float(request.form.get("weight", 1))
    compost = predict_yield(weight)
    earning = compost * 10

    new_entry = Waste(
        image_path=path,
        waste_type=waste_type,
        compost_output=compost,
        earning=earning
    )

    db.session.add(new_entry)
    db.session.commit()

    return jsonify({
        "predicted_type": waste_type,
        "compost_output": compost,
        "earning": earning
    })


# ---------- DASHBOARD ----------

@app.route("/dashboard", methods=["GET"])
def dashboard():

    total_entries = Waste.query.count()

    total_compost = db.session.query(
        db.func.sum(Waste.compost_output)
    ).scalar() or 0

    total_earning = db.session.query(
        db.func.sum(Waste.earning)
    ).scalar() or 0

    return jsonify({
        "total_entries": total_entries,
        "total_compost": total_compost,
        "total_earning": total_earning
    })


# ---------- NEARBY BUYERS ----------

@app.route("/nearby-buyers", methods=["GET"])
def nearby_buyers():
    lat = request.args.get("lat")
    lng = request.args.get("lng")

    if not lat or not lng:
        return jsonify({"error": "Latitude and Longitude required"}), 400

    buyers = get_nearby_buyers_osm(lat, lng)

    return jsonify({"buyers": buyers})


# -----------------------
# RUN SERVER
# -----------------------

if __name__ == "__main__":
    app.run(debug=True)