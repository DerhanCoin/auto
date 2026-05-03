import pytest
from app.core.detectors import (
    UsernameAnalyzer,
    BioAnalyzer,
    EngagementAnalyzer,
    ContentPatternAnalyzer,
    BehavioralAnalyzer,
)


class TestUsernameAnalyzer:
    def test_clean_username(self):
        result = UsernameAnalyzer.analyze("john_doe")
        assert result["username"] == "john_doe"
        assert result["score"] == 0.0
        assert len(result["flags"]) == 0

    def test_random_suffix(self):
        result = UsernameAnalyzer.analyze("user123456")
        assert "random_suffix" in result["flags"]
        assert result["score"] > 0

    def test_impersonation_prefix(self):
        result = UsernameAnalyzer.analyze("official123")
        assert "impersonation_prefix" in result["flags"]

    def test_scam_keyword(self):
        result = UsernameAnalyzer.analyze("freemoney2024")
        assert "scam_keyword" in result["flags"]

    def test_crypto_scam(self):
        result = UsernameAnalyzer.analyze("cryptotrader99")
        assert "financial_scam" in result["flags"]

    def test_empty_username(self):
        result = UsernameAnalyzer.analyze("")
        assert result["score"] == 0.0

    def test_entropy_calculation(self):
        result = UsernameAnalyzer.analyze("abcdefghij")
        assert "entropy" in result
        assert result["entropy"] > 0


class TestBioAnalyzer:
    def test_clean_bio(self):
        result = BioAnalyzer.analyze("Just a regular person who loves dancing")
        assert "score" in result
        assert "flags" in result

    def test_empty_bio(self):
        result = BioAnalyzer.analyze("")
        assert "empty_bio" in result["flags"]
        assert result["score"] == 40.0

    def test_link_in_bio(self):
        result = BioAnalyzer.analyze("Click the link in bio for free stuff!")
        assert "link_in_bio" in result["flags"] or "link_redirect" in result["flags"]

    def test_financial_scam_bio(self):
        result = BioAnalyzer.analyze("Crypto signals and investment tips. DM for profit!")
        assert "financial_scam" in result["flags"]

    def test_external_link(self):
        result = BioAnalyzer.analyze("Check my site: https://example.com")
        assert "external_link" in result["flags"]

    def test_none_bio(self):
        result = BioAnalyzer.analyze(None)
        assert "empty_bio" in result["flags"]


class TestEngagementAnalyzer:
    def test_normal_profile(self):
        result = EngagementAnalyzer.analyze(
            followers=1000, following=500, likes=5000, videos=50, account_age_days=365
        )
        assert "score" in result
        assert "flags" in result
        assert "follower_following_ratio" in result

    def test_extreme_ratio(self):
        result = EngagementAnalyzer.analyze(
            followers=1000000, following=10, likes=100, videos=2, account_age_days=30
        )
        assert "extreme_follower_ratio" in result["flags"]

    def test_no_videos(self):
        result = EngagementAnalyzer.analyze(
            followers=500, following=200, likes=0, videos=0, account_age_days=100
        )
        assert "no_videos" in result["flags"]

    def test_excessive_posting(self):
        result = EngagementAnalyzer.analyze(
            followers=1000, following=500, likes=10000, videos=500, account_age_days=30
        )
        assert "excessive_posting" in result["flags"] or "high_posting_rate" in result["flags"]

    def test_follow_back_pattern(self):
        result = EngagementAnalyzer.analyze(
            followers=50, following=5000, likes=100, videos=5, account_age_days=200
        )
        assert "follow_back_pattern" in result["flags"]


class TestContentPatternAnalyzer:
    def test_clean_profile(self):
        result = ContentPatternAnalyzer.analyze({
            "bio": "I love dancing and making videos",
            "videos_count": 50,
        })
        assert "score" in result

    def test_external_links(self):
        result = ContentPatternAnalyzer.analyze({
            "bio": "Check my link: https://bit.ly/mylink",
            "videos_count": 10,
        })
        assert "external_links_in_bio" in result["flags"]

    def test_financial_content(self):
        result = ContentPatternAnalyzer.analyze({
            "bio": "Forex trading signals and investment profit tips",
            "videos_count": 20,
        })
        assert "financial_content" in result["flags"]

    def test_no_content(self):
        result = ContentPatternAnalyzer.analyze({
            "bio": "",
            "videos_count": 0,
        })
        assert "no_content" in result["flags"]

    def test_giveaway_content(self):
        result = ContentPatternAnalyzer.analyze({
            "bio": "Free giveaway! Win prizes now!",
            "videos_count": 5,
        })
        assert "giveaway_content" in result["flags"]


class TestBehavioralAnalyzer:
    def test_verified_account(self):
        result = BehavioralAnalyzer.analyze({
            "is_verified": True,
            "is_private": False,
            "followers_count": 500000,
            "account_created_at": "2020-01-01T00:00:00",
        })
        assert result["component_scores"]["verification"] == 0.0

    def test_brand_new_account(self):
        from datetime import datetime, timedelta
        recent = (datetime.now() - timedelta(days=3)).isoformat()
        result = BehavioralAnalyzer.analyze({
            "is_verified": False,
            "is_private": False,
            "followers_count": 100,
            "account_created_at": recent,
        })
        assert "brand_new_account" in result["flags"]

    def test_unknown_creation(self):
        result = BehavioralAnalyzer.analyze({
            "is_verified": False,
            "is_private": False,
            "followers_count": 100,
            "account_created_at": None,
        })
        assert "unknown_creation_date" in result["flags"]

    def test_unverified_high_followers(self):
        old = "2015-01-01T00:00:00"
        result = BehavioralAnalyzer.analyze({
            "is_verified": False,
            "is_private": False,
            "followers_count": 2000000,
            "account_created_at": old,
        })
        assert "unverified_high_followers" in result["flags"]
