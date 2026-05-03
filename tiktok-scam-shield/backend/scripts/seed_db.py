"""Seed database with demo data for development and testing."""
import asyncio
import random
from datetime import datetime, timedelta

from app.core.database import async_session, engine, Base
from app.models.models import User, Profile, Analysis, Notification
from app.services.auth import get_password_hash
from loguru import logger

DEMO_USERS = [
    {"username": "admin", "email": "admin@scamshield.local", "password": "admin123", "role": "admin"},
    {"username": "analyst", "email": "analyst@scamshield.local", "password": "analyst123", "role": "analyst"},
]

DEMO_PROFILES = [
    {
        "username": "crypto_king_2024",
        "bio": "💰 Free crypto signals | DM for investment tips | Link in bio 🔗",
        "followers": 120,
        "following": 4800,
        "likes": 50,
        "videos": 2,
        "verified": False,
        "risk_score": 87.5,
        "risk_level": "high",
    },
    {
        "username": "tiktok_official",
        "bio": "Official TikTok account. Make Your Day.",
        "followers": 75000000,
        "following": 500,
        "likes": 500000000,
        "videos": 1200,
        "verified": True,
        "risk_score": 5.0,
        "risk_level": "low",
    },
    {
        "username": "follow4follow_2024",
        "bio": "Follow for follow! Link in bio 🔗💰",
        "followers": 500,
        "following": 7500,
        "likes": 200,
        "videos": 5,
        "verified": False,
        "risk_score": 72.3,
        "risk_level": "high",
    },
    {
        "username": "jane_doe_dance",
        "bio": "Dancer | Choreographer | Love to create content ✨",
        "followers": 25000,
        "following": 800,
        "likes": 500000,
        "videos": 350,
        "verified": False,
        "risk_score": 15.2,
        "risk_level": "low",
    },
    {
        "username": "giveaway_master",
        "bio": "🔥 FREE GIVEAWAY 🔥 Click link below 👇 💸",
        "followers": 800,
        "following": 9500,
        "likes": 100,
        "videos": 1,
        "verified": False,
        "risk_score": 92.1,
        "risk_level": "critical",
    },
    {
        "username": "fitness_coach_mike",
        "bio": "Certified trainer | Online coaching available | Transform your life 💪",
        "followers": 150000,
        "following": 300,
        "likes": 2000000,
        "videos": 800,
        "verified": True,
        "risk_score": 12.8,
        "risk_level": "low",
    },
    {
        "username": "nft_whale_alert",
        "bio": "💎 NFT signals | Whale alerts | Exclusive group 🔗",
        "followers": 2000,
        "following": 50,
        "likes": 5000,
        "videos": 30,
        "verified": False,
        "risk_score": 65.4,
        "risk_level": "medium",
    },
    {
        "username": "random_user_123",
        "bio": "",
        "followers": 45,
        "following": 200,
        "likes": 120,
        "videos": 8,
        "verified": False,
        "risk_score": 35.0,
        "risk_level": "medium",
    },
]


async def seed_database():
    logger.info("Starting database seeding...")

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with async_session() as session:
        users = []
        for user_data in DEMO_USERS:
            existing = await session.execute(
                __import__("sqlalchemy").select(User).where(User.username == user_data["username"])
            )
            if existing.scalar_one_or_none():
                logger.info(f"User @{user_data['username']} already exists, skipping")
                continue

            user = User(
                username=user_data["username"],
                email=user_data["email"],
                hashed_password=get_password_hash(user_data["password"]),
                role=user_data["role"],
            )
            session.add(user)
            users.append(user)
            logger.info(f"Created user @{user_data['username']} (role: {user_data['role']})")

        if not users:
            from sqlalchemy import select
            result = await session.execute(select(User).limit(1))
            user = result.scalar_one_or_none()
            if user:
                users = [user]
            else:
                logger.warning("No users available for seeding")
                return

        default_user = users[0]

        for profile_data in DEMO_PROFILES:
            existing = await session.execute(
                __import__("sqlalchemy").select(Profile).where(
                    Profile.tiktok_username == profile_data["username"],
                    Profile.user_id == default_user.id,
                )
            )
            if existing.scalar_one_or_none():
                continue

            profile = Profile(
                user_id=default_user.id,
                tiktok_username=profile_data["username"],
                bio=profile_data["bio"],
                followers_count=profile_data["followers"],
                following_count=profile_data["following"],
                likes_count=profile_data["likes"],
                videos_count=profile_data["videos"],
                is_verified=profile_data["verified"],
                risk_score=profile_data["risk_score"],
                risk_level=profile_data["risk_level"],
                account_created_at=datetime.now() - timedelta(days=random.randint(1, 1800)),
            )
            session.add(profile)
            await session.flush()

            flags = []
            if profile_data["risk_score"] > 70:
                flags.append("Suspicious follower ratio")
                flags.append("Low engagement rate")
            if profile_data["following"] > profile_data["followers"] * 5:
                flags.append("Following/follower anomaly")
            if profile_data["videos"] < 5:
                flags.append("Very few videos")
            if "link" in profile_data["bio"].lower() or "🔗" in profile_data["bio"]:
                flags.append("External link in bio")
            if "free" in profile_data["bio"].lower() or "giveaway" in profile_data["bio"].lower():
                flags.append("Giveaway/scam keywords in bio")
            if profile_data["verified"]:
                flags.append("Verified account (positive signal)")

            analysis = Analysis(
                profile_id=profile.id,
                user_id=default_user.id,
                tiktok_username=profile_data["username"],
                overall_score=profile_data["risk_score"],
                risk_level=profile_data["risk_level"],
                profile_authenticity_score=random.uniform(10, 90),
                engagement_anomaly_score=random.uniform(10, 90),
                content_quality_score=random.uniform(10, 90),
                behavioral_signal_score=random.uniform(10, 90),
                network_analysis_score=random.uniform(10, 90),
                external_signal_score=random.uniform(10, 90),
                flags=flags,
                details={
                    "follower_ratio": round(
                        profile_data["followers"] / max(profile_data["following"], 1), 2
                    ),
                    "account_age_days": random.randint(1, 1800),
                    "likes_per_video": round(
                        profile_data["likes"] / max(profile_data["videos"], 1), 1
                    ),
                },
                recommendations=[
                    "Monitor this profile for changes",
                    "Check for recent activity patterns",
                ]
                if profile_data["risk_score"] > 50
                else ["Profile appears legitimate"],
            )
            session.add(analysis)

            logger.info(
                f"Created profile @{profile_data['username']} (risk: {profile_data['risk_score']})"
            )

        notification = Notification(
            user_id=default_user.id,
            title="Welcome to TikTok Scam Shield",
            message="Your demo data has been loaded. Start analyzing profiles!",
            notification_type="info",
        )
        session.add(notification)

        await session.commit()

    logger.info("Database seeding completed successfully")


if __name__ == "__main__":
    asyncio.run(seed_database())
