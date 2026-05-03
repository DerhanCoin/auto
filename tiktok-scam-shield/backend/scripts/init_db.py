"""Database initialization script.

Creates all tables and runs initial seed data.
Usage: python scripts/init_db.py
"""
import asyncio
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.database import engine, Base
from app.models.models import Profile, Analysis, Report
from loguru import logger


async def init_db():
    logger.info("Initializing database...")

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    logger.info("Database tables created successfully")


async def seed_db():
    logger.info("Seeding database with sample data...")

    from sqlalchemy.ext.asyncio import AsyncSession
    from app.core.database import async_session

    sample_profiles = [
        Profile(
            tiktok_username="crypto_king_2024",
            display_name="Crypto King",
            bio="Free crypto signals! DM for profit tips 💰 Link in bio",
            followers_count=500000,
            following_count=50,
            likes_count=10000,
            videos_count=5,
            risk_score=85.0,
            risk_level="critical",
            is_verified=False,
            is_private=False,
        ),
        Profile(
            tiktok_username="dance_queen_official",
            display_name="Dance Queen",
            bio="Professional dancer 💃 Follow for daily content!",
            followers_count=120000,
            following_count=800,
            likes_count=2500000,
            videos_count=450,
            risk_score=15.0,
            risk_level="low",
            is_verified=True,
            is_private=False,
        ),
        Profile(
            tiktok_username="user8472639104",
            display_name="user8472639104",
            bio="",
            followers_count=200,
            following_count=8000,
            likes_count=50,
            videos_count=0,
            risk_score=72.0,
            risk_level="high",
            is_verified=False,
            is_private=False,
        ),
        Profile(
            tiktok_username="fitness_guru_mike",
            display_name="Mike - Fitness Coach",
            bio="Certified personal trainer | Transform your body | Online coaching available",
            followers_count=45000,
            following_count=300,
            likes_count=890000,
            videos_count=280,
            risk_score=25.0,
            risk_level="low",
            is_verified=False,
            is_private=False,
        ),
        Profile(
            tiktok_username="giveaway_master_free",
            display_name="FREE GIVEAWAYS",
            bio="🎁 FREE iPhone giveaway! Click link below! Follow + DM to win! 100% guaranteed!",
            followers_count=8000,
            following_count=12000,
            likes_count=500,
            videos_count=3,
            risk_score=92.0,
            risk_level="critical",
            is_verified=False,
            is_private=False,
        ),
    ]

    async with async_session() as session:
        for profile in sample_profiles:
            existing = await session.execute(
                Profile.__table__.select().where(Profile.tiktok_username == profile.tiktok_username)
            )
            if existing.first() is None:
                session.add(profile)
                logger.info(f"Added profile: {profile.tiktok_username}")

        await session.commit()

    logger.info("Database seeded successfully")


async def main():
    await init_db()
    await seed_db()
    logger.info("All done!")


if __name__ == "__main__":
    asyncio.run(main())
