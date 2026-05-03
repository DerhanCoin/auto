from typing import Dict, Optional
from datetime import datetime
import httpx
import random
import hashlib
from loguru import logger

from app.config.settings import get_settings


class TikTokAPIClient:
    def __init__(self):
        self.settings = get_settings()
        self.base_url = self.settings.TIKTOK_API_BASE_URL
        self.api_key = self.settings.TIKTOK_API_KEY
        self.timeout = self.settings.REQUEST_TIMEOUT

    async def get_profile(self, username: str) -> Optional[Dict]:
        logger.info(f"Fetching profile for @{username}")

        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                headers = {}
                if self.api_key:
                    headers["Authorization"] = f"Bearer {self.api_key}"

                response = await client.get(
                    f"{self.base_url}/user/info",
                    params={"unique_id": username},
                    headers=headers,
                )

                if response.status_code == 200:
                    data = response.json()
                    return self._parse_profile(data, username)
                else:
                    logger.warning(f"API returned {response.status_code} for @{username}")
                    return self._generate_mock_profile(username)

        except httpx.RequestError as e:
            logger.error(f"Request error for @{username}: {e}")
            return self._generate_mock_profile(username)

    async def get_profiles_batch(self, usernames: list[str]) -> list[Dict]:
        results = []
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            for username in usernames:
                try:
                    profile = await self.get_profile(username)
                    if profile:
                        results.append(profile)
                except Exception as e:
                    logger.error(f"Error fetching @{username}: {e}")
        return results

    def _parse_profile(self, api_data: Dict, username: str) -> Dict:
        user_info = api_data.get("data", {}).get("user", {})

        return {
            "username": user_info.get("uniqueId", username),
            "user_id": user_info.get("id"),
            "display_name": user_info.get("nickname", ""),
            "bio": user_info.get("signature", ""),
            "avatar_url": user_info.get("avatarLarger", ""),
            "followers_count": user_info.get("stats", {}).get("followerCount", 0),
            "following_count": user_info.get("stats", {}).get("followingCount", 0),
            "likes_count": user_info.get("stats", {}).get("heartCount", 0),
            "videos_count": user_info.get("stats", {}).get("videoCount", 0),
            "is_verified": user_info.get("verified", False),
            "is_private": user_info.get("privateAccount", False),
            "account_created_at": user_info.get("createTime"),
            "raw_data": user_info,
        }

    def _generate_mock_profile(self, username: str) -> Dict:
        rng = random.Random()
        seed = int(hashlib.md5(username.encode()).hexdigest()[:8], 16)
        rng.seed(seed)

        followers = rng.choice([
            rng.randint(50, 500),
            rng.randint(1000, 5000),
            rng.randint(10000, 100000),
            rng.randint(100000, 1000000),
        ])

        following = rng.choice([
            rng.randint(10, 100),
            rng.randint(500, 2000),
            rng.randint(5000, 10000),
        ])

        videos = rng.randint(0, 200)
        likes = rng.randint(0, followers * 10)

        return {
            "username": username,
            "user_id": f"mock_{seed}",
            "display_name": username.replace("_", " ").title(),
            "bio": rng.choice([
                "",
                "Follow for follow! Link in bio 🔗",
                "💰 Crypto signals | DM for tips",
                "Free giveaway! Click link below 👇",
                "Official account ✅",
                "Just here for fun 🎉",
                "Business inquiries: dm me",
                "🔥 Only exclusive content 🔗",
            ]),
            "avatar_url": "",
            "followers_count": followers,
            "following_count": following,
            "likes_count": likes,
            "videos_count": videos,
            "is_verified": rng.random() < 0.1,
            "is_private": rng.random() < 0.2,
            "account_created_at": None,
            "account_age_days": rng.randint(1, 1800),
            "raw_data": {},
            "is_mock": True,
        }


tiktok_client = TikTokAPIClient()
