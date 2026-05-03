import pytest
from app.core.scoring import ScoringEngine


class TestScoringEngine:
    def test_low_risk_profile(self):
        profile = {
            "username": "john_dancer",
            "bio": "I love dancing and having fun!",
            "followers_count": 5000,
            "following_count": 800,
            "likes_count": 25000,
            "videos_count": 50,
            "is_verified": True,
            "is_private": False,
            "account_age_days": 500,
            "account_created_at": "2022-01-01T00:00:00",
        }
        result = ScoringEngine.compute_score(profile)
        assert "overall_score" in result
        assert "risk_level" in result
        assert "component_scores" in result
        assert "flags" in result
        assert "recommendations" in result

    def test_high_risk_profile(self):
        profile = {
            "username": "freemoney123456",
            "bio": "Crypto signals! DM for profit tips. Free giveaway! Click link: https://bit.ly/scam",
            "followers_count": 1000000,
            "following_count": 10,
            "likes_count": 500,
            "videos_count": 0,
            "is_verified": False,
            "is_private": False,
            "account_age_days": 5,
            "account_created_at": None,
        }
        result = ScoringEngine.compute_score(profile)
        assert result["overall_score"] > 30
        assert result["risk_level"] in ("medium", "high", "critical")

    def test_risk_level_boundaries(self):
        assert ScoringEngine._get_risk_level(15) == "low"
        assert ScoringEngine._get_risk_level(45) == "medium"
        assert ScoringEngine._get_risk_level(70) == "high"
        assert ScoringEngine._get_risk_level(90) == "critical"
        assert ScoringEngine._get_risk_level(100) == "critical"

    def test_recommendations_generated(self):
        profile = {
            "username": "user999999",
            "bio": "Follow for follow! Link in bio",
            "followers_count": 100,
            "following_count": 5000,
            "likes_count": 50,
            "videos_count": 1,
            "is_verified": False,
            "is_private": False,
            "account_age_days": 10,
            "account_created_at": None,
        }
        result = ScoringEngine.compute_score(profile)
        assert len(result["recommendations"]) > 0

    def test_component_scores_range(self):
        profile = {
            "username": "test_user",
            "bio": "Normal bio",
            "followers_count": 1000,
            "following_count": 500,
            "likes_count": 5000,
            "videos_count": 20,
            "is_verified": False,
            "is_private": False,
            "account_age_days": 200,
            "account_created_at": None,
        }
        result = ScoringEngine.compute_score(profile)
        for key, value in result["component_scores"].items():
            assert 0 <= value <= 100, f"{key} score out of range: {value}"

    def test_weights_sum_to_one(self):
        total = sum(ScoringEngine.WEIGHTS.values())
        assert abs(total - 1.0) < 0.001
