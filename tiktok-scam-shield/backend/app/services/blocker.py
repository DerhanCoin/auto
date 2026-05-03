import httpx
from loguru import logger
from typing import List, Dict, Optional
import asyncio
import time
import hashlib
import random
import string


class TikTokBlocker:
    def __init__(self):
        self.session_id: Optional[str] = None
        self.device_id: Optional[str] = None
        self.cookies: Dict[str, str] = {}
        self.headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Referer": "https://www.tiktok.com/",
            "Origin": "https://www.tiktok.com",
        }

    def _generate_device_id(self) -> str:
        return ''.join(random.choices(string.hexdigits, k=32)).lower()

    async def login(self, session_id: str) -> bool:
        self.session_id = session_id
        self.device_id = self._generate_device_id()
        self.cookies = {
            "sessionid": session_id,
            "sessionid_ss": session_id,
            "sid_tt": session_id,
        }
        
        try:
            async with httpx.AsyncClient(cookies=self.cookies, headers=self.headers, timeout=15) as client:
                response = await client.get("https://www.tiktok.com/passport/web/account/info/")
                if response.status_code == 200:
                    data = response.json()
                    if data.get("data", {}).get("user"):
                        logger.info("Login successful")
                        return True
            logger.warning("Login verification failed")
            return False
        except Exception as e:
            logger.error(f"Login error: {e}")
            return False

    async def get_user_id(self, username: str) -> Optional[str]:
        try:
            async with httpx.AsyncClient(headers=self.headers, timeout=15, follow_redirects=True) as client:
                response = await client.get(f"https://www.tiktok.com/@{username}")
                
                import re
                match = re.search(r'"userId":"(\d+)"', response.text)
                if match:
                    return match.group(1)
                
                match = re.search(r'"secUid":"([^"]+)"', response.text)
                if match:
                    return match.group(1)
                
            return None
        except Exception as e:
            logger.error(f"Failed to get user ID for {username}: {e}")
            return None

    async def block_user(self, target_username: str) -> bool:
        try:
            user_id = await self.get_user_id(target_username)
            if not user_id:
                logger.warning(f"Could not find user ID for {target_username}")
                return False

            if not self.session_id:
                logger.error("Not logged in. Call login() first.")
                return False

            cookies = {
                **self.cookies,
                "device_id": self.device_id or self._generate_device_id(),
            }

            async with httpx.AsyncClient(cookies=cookies, headers=self.headers, timeout=15) as client:
                response = await client.post(
                    "https://www.tiktok.com/passport/web/block/",
                    data={
                        "block_user_id": user_id,
                        "block_user_sec_uid": user_id,
                    },
                    headers={"Content-Type": "application/x-www-form-urlencoded"}
                )
                
                if response.status_code == 200:
                    data = response.json()
                    if data.get("status_code") == 0 or data.get("data", {}).get("status_code") == 0:
                        logger.info(f"Blocked user: {target_username}")
                        return True
                
                logger.warning(f"Block response for {target_username}: {response.status_code}")
                return False
                
        except Exception as e:
            logger.error(f"Failed to block {target_username}: {e}")
            return False

    async def report_live_stream(self, target_username: str, reason: str = "misinformation") -> bool:
        try:
            user_id = await self.get_user_id(target_username)
            if not user_id:
                logger.warning(f"Could not find user ID for {target_username}")
                return False

            if not self.session_id:
                logger.error("Not logged in. Call login() first.")
                return False

            reason_map = {
                "misinformation": "11",
                "harassment": "5",
                "spam": "3",
                "dangerous": "7",
            }

            cookies = {
                **self.cookies,
                "device_id": self.device_id or self._generate_device_id(),
            }

            async with httpx.AsyncClient(cookies=cookies, headers=self.headers, timeout=15) as client:
                response = await client.post(
                    "https://www.tiktok.com/aweme/v1/report/live/",
                    data={
                        "report_reason": reason_map.get(reason, "11"),
                        "report_user_id": user_id,
                        "report_type": "1",
                    },
                    headers={"Content-Type": "application/x-www-form-urlencoded"}
                )
                
                if response.status_code == 200:
                    data = response.json()
                    if data.get("status_code") == 0:
                        logger.info(f"Reported live stream: {target_username} for {reason}")
                        return True
                
                logger.warning(f"Report response for {target_username}: {response.status_code}")
                return False
                
        except Exception as e:
            logger.error(f"Failed to report live stream for {target_username}: {e}")
            return False

    async def block_users_batch(self, usernames: List[str]) -> dict:
        results = {}
        for username in usernames:
            success = await self.block_user(username)
            results[username] = success
            await asyncio.sleep(3)
        return results

    async def mass_report_live_streams(self, usernames: List[str], reason: str = "misinformation") -> dict:
        results = {}
        for username in usernames:
            success = await self.report_live_stream(username, reason)
            results[username] = success
            await asyncio.sleep(3)
        return results


blocker_client = TikTokBlocker()
