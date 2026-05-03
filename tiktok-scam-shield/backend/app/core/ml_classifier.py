"""ML-based scam risk classifier using scikit-learn."""
import os
import math
import json
import joblib
import numpy as np
from pathlib import Path
from typing import Dict, List, Optional, Tuple
from loguru import logger
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler

MODEL_DIR = Path(__file__).parent.parent / "ml_models"
MODEL_PATH = MODEL_DIR / "scam_classifier.joblib"
SCALER_PATH = MODEL_DIR / "scam_scaler.joblib"

FEATURE_COLUMNS = [
    "follower_ratio",
    "account_age_days",
    "bio_length",
    "username_entropy",
    "username_length",
    "is_verified",
    "videos_count",
    "likes_per_video",
    "following_count",
    "flag_count",
]


def extract_features(profile_data: Dict) -> List[float]:
    followers = profile_data.get("followers_count", 0)
    following = profile_data.get("following_count", 0)
    follower_ratio = followers / max(following, 1)

    account_age_days = profile_data.get("account_age_days", 365)

    bio = profile_data.get("bio", "") or ""
    bio_length = len(bio)

    username = profile_data.get("username", "")
    username_entropy = _calculate_entropy(username)
    username_length = len(username)

    is_verified = 1.0 if profile_data.get("is_verified", False) else 0.0

    videos_count = profile_data.get("videos_count", 0)
    likes_count = profile_data.get("likes_count", 0)
    likes_per_video = likes_count / max(videos_count, 1)

    flag_count = profile_data.get("flag_count", 0)

    return [
        float(follower_ratio),
        float(account_age_days),
        float(bio_length),
        float(username_entropy),
        float(username_length),
        float(is_verified),
        float(videos_count),
        float(likes_per_video),
        float(following),
        float(flag_count),
    ]


def _calculate_entropy(text: str) -> float:
    if not text:
        return 0.0
    freq = {}
    for c in text:
        freq[c] = freq.get(c, 0) + 1
    length = len(text)
    entropy = -sum((count / length) * math.log2(count / length) for count in freq.values())
    return entropy


def _load_training_data() -> Tuple[np.ndarray, np.ndarray]:
    from app.core.database import async_session
    from app.models.models import Analysis, Profile
    from sqlalchemy import select
    import asyncio

    async def fetch_data():
        async with async_session() as session:
            result = await session.execute(
                select(Analysis, Profile).join(Profile, Analysis.profile_id == Profile.id)
            )
            rows = result.all()

            features = []
            labels = []

            for analysis, profile in rows:
                profile_data = {
                    "username": profile.tiktok_username,
                    "bio": profile.bio,
                    "followers_count": profile.followers_count,
                    "following_count": profile.following_count,
                    "likes_count": profile.likes_count,
                    "videos_count": profile.videos_count,
                    "account_age_days": 365,
                    "is_verified": profile.is_verified,
                    "flag_count": len(analysis.flags) if analysis.flags else 0,
                }

                if profile.raw_data and isinstance(profile.raw_data, dict):
                    if "account_age_days" in profile.raw_data:
                        profile_data["account_age_days"] = profile.raw_data["account_age_days"]

                feat = extract_features(profile_data)
                features.append(feat)

                risk_level = analysis.risk_level or "low"
                label = 1 if risk_level in ("high", "critical") else 0
                labels.append(label)

            return features, labels

    loop = asyncio.new_event_loop()
    try:
        features, labels = loop.run_until_complete(fetch_data())
    finally:
        loop.close()

    if len(features) < 10:
        raise ValueError(f"Not enough training data: {len(features)} samples (need at least 10)")

    return np.array(features), np.array(labels)


def train_model() -> Dict:
    logger.info("Starting ML model training...")

    try:
        X, y = _load_training_data()
    except Exception as e:
        logger.warning(f"Could not load training data from database: {e}")
        X, y = _generate_synthetic_data()

    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    model = RandomForestClassifier(
        n_estimators=100,
        max_depth=10,
        min_samples_split=5,
        min_samples_leaf=2,
        random_state=42,
        class_weight="balanced",
    )

    model.fit(X_scaled, y)

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, str(MODEL_PATH))
    joblib.dump(scaler, str(SCALER_PATH))

    train_accuracy = model.score(X_scaled, y)
    logger.info(f"Model trained successfully. Train accuracy: {train_accuracy:.4f}")

    return {
        "status": "trained",
        "samples": len(X),
        "train_accuracy": round(train_accuracy, 4),
        "model_path": str(MODEL_PATH),
    }


def _generate_synthetic_data() -> Tuple[np.ndarray, np.ndarray]:
    logger.info("Generating synthetic training data...")

    features = []
    labels = []

    scam_configs = [
        {"follower_ratio": 0.001, "age": 5, "bio_len": 5, "entropy": 4.5, "verified": 0, "videos": 0, "following": 5000, "flags": 8},
        {"follower_ratio": 0.01, "age": 10, "bio_len": 8, "entropy": 4.2, "verified": 0, "videos": 1, "following": 3000, "flags": 6},
        {"follower_ratio": 500, "age": 15, "bio_len": 30, "entropy": 3.8, "verified": 0, "videos": 2, "following": 10, "flags": 5},
        {"follower_ratio": 0.005, "age": 3, "bio_len": 50, "entropy": 4.8, "verified": 0, "videos": 0, "following": 7000, "flags": 9},
        {"follower_ratio": 200, "age": 20, "bio_len": 15, "entropy": 3.5, "verified": 0, "videos": 3, "following": 5, "flags": 4},
    ]

    legit_configs = [
        {"follower_ratio": 1.5, "age": 730, "bio_len": 80, "entropy": 3.2, "verified": 1, "videos": 150, "following": 500, "flags": 0},
        {"follower_ratio": 2.0, "age": 365, "bio_len": 60, "entropy": 3.0, "verified": 0, "videos": 50, "following": 300, "flags": 1},
        {"follower_ratio": 0.8, "age": 1095, "bio_len": 100, "entropy": 2.8, "verified": 1, "videos": 300, "following": 400, "flags": 0},
        {"follower_ratio": 5.0, "age": 500, "bio_len": 45, "entropy": 3.5, "verified": 0, "videos": 80, "following": 200, "flags": 1},
        {"follower_ratio": 1.0, "age": 900, "bio_len": 70, "entropy": 3.1, "verified": 0, "videos": 120, "following": 350, "flags": 0},
    ]

    rng = np.random.RandomState(42)

    for config in scam_configs:
        for _ in range(40):
            feat = [
                config["follower_ratio"] * (1 + rng.normal(0, 0.3)),
                config["age"] * (1 + rng.normal(0, 0.5)),
                max(0, config["bio_len"] + rng.normal(0, 10)),
                min(5.0, max(0, config["entropy"] + rng.normal(0, 0.3))),
                max(3, int(config.get("username_length", 12) + rng.normal(0, 2))),
                float(config["verified"]),
                max(0, config["videos"] + rng.normal(0, 1)),
                max(0, config["videos"] * 50 * (1 + rng.normal(0, 0.5))) if config["videos"] > 0 else 0,
                max(0, config["following"] * (1 + rng.normal(0, 0.3))),
                max(0, config["flags"] + rng.normal(0, 1)),
            ]
            features.append(feat)
            labels.append(1)

    for config in legit_configs:
        for _ in range(40):
            feat = [
                max(0, config["follower_ratio"] * (1 + rng.normal(0, 0.3))),
                max(0, config["age"] * (1 + rng.normal(0, 0.2))),
                max(0, config["bio_len"] + rng.normal(0, 15)),
                min(5.0, max(0, config["entropy"] + rng.normal(0, 0.2))),
                max(3, int(config.get("username_length", 10) + rng.normal(0, 2))),
                float(config["verified"]),
                max(0, config["videos"] + rng.normal(0, 5)),
                max(0, config["videos"] * 100 * (1 + rng.normal(0, 0.3))) if config["videos"] > 0 else 0,
                max(0, config["following"] * (1 + rng.normal(0, 0.2))),
                max(0, config["flags"] + rng.normal(0, 0.5)),
            ]
            features.append(feat)
            labels.append(0)

    logger.info(f"Generated {len(features)} synthetic samples")
    return np.array(features), np.array(labels)


def predict_risk(profile_data: Dict) -> Optional[Dict]:
    if not MODEL_PATH.exists() or not SCALER_PATH.exists():
        logger.info("ML model not found, falling back to heuristic-only scoring")
        return None

    try:
        model = joblib.load(str(MODEL_PATH))
        scaler = joblib.load(str(SCALER_PATH))
    except Exception as e:
        logger.error(f"Failed to load ML model: {e}")
        return None

    try:
        features = extract_features(profile_data)
        X = np.array([features])
        X_scaled = scaler.transform(X)

        proba = model.predict_proba(X_scaled)[0]
        risk_score = float(proba[1]) * 100

        prediction = int(model.predict(X_scaled)[0])

        return {
            "ml_risk_score": round(risk_score, 2),
            "ml_prediction": "scam" if prediction == 1 else "legitimate",
            "ml_confidence": round(float(max(proba)), 4),
            "feature_importance": dict(
                zip(FEATURE_COLUMNS, [round(float(x), 4) for x in model.feature_importances_])
            ),
        }
    except Exception as e:
        logger.error(f"ML prediction failed: {e}")
        return None


def get_model_status() -> Dict:
    if MODEL_PATH.exists() and SCALER_PATH.exists():
        model = joblib.load(str(MODEL_PATH))
        return {
            "trained": True,
            "model_path": str(MODEL_PATH),
            "n_estimators": model.n_estimators,
            "feature_count": len(FEATURE_COLUMNS),
            "features": FEATURE_COLUMNS,
        }
    return {"trained": False, "message": "Model has not been trained yet"}
