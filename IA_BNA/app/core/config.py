
import os
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = os.path.dirname(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
)

RESULT_JSON_PATH = os.getenv(
    "RESULT_JSON_PATH",
    os.path.abspath(
        os.path.join(BASE_DIR, "..", "src", "assets", "resultat_final.json")
    )
)

BASE_DATA_PATH = os.path.join(BASE_DIR, "app", "data")

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")

MONGO_URI = os.getenv("MONGO_URI", "")

if not MONGO_URI:
    raise ValueError("La variable MONGO_URI est absente.")

ALLOWED_ORIGINS = ["http://localhost:4200"]

IMAGE_FILES = [
    "img1.jpg",
    "img2.jpg",
    "img3.jpg",
    "img4.jpg",
    "img5.jpg",
    "img6.jpg"
]

MODEL_PATH = os.path.join(BASE_DIR, "app", "models", "xgboost.pkl")

SEUIL_DOUBLON = 0.65
SEUIL_SIMILAIRE = 0.45
