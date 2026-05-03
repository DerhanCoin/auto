import re
from typing import Dict, List, Tuple
from datetime import datetime


class UsernameAnalyzer:
    SUSPICIOUS_PATTERNS = [
        (r'^[a-zA-Z]+\d{6,}$', 'random_suffix', 0.7),
        (r'^(user|tiktok|official|real|verify|vip)\d+$', 'impersonation_prefix', 0.85),
        (r'^[a-z]{15,}$', 'random_string', 0.6),
        (r'(?:giveaway|free|money|cash|prize|win)', 'scam_keyword', 0.9),
        (r'(?:follow4follow|f4f|l4l|like4like)', 'engagement_bait', 0.65),
        (r'(?:crypto|btc|bitcoin|forex|trading|invest)', 'financial_scam', 0.8),
        (r'(?:onlyfans|of|fansly|sub)', 'adult_redirect', 0.5),
        (r'(?:whatsapp|telegram|dm|snapchat)', 'off_platform_redirect', 0.6),
        (r'(?:\d{2,}){3,}', 'excessive_numbers', 0.75),
        (r'(.)\1{4,}', 'repeated_chars', 0.5),
    ]

    @classmethod
    def analyze(cls, username: str) -> Dict:
        flags = []
        max_score = 0.0

        for pattern, flag_name, weight in cls.SUSPICIOUS_PATTERNS:
            if re.search(pattern, username, re.IGNORECASE):
                flags.append(flag_name)
                max_score = max(max_score, weight)

        entropy = cls._calculate_entropy(username)
        if entropy > 4.0:
            flags.append('high_entropy')
            max_score = max(max_score, 0.7)

        return {
            'username': username,
            'flags': flags,
            'score': min(max_score * 100, 100),
            'entropy': round(entropy, 2),
            'length': len(username),
            'has_numbers': bool(re.search(r'\d', username)),
            'has_special_chars': bool(re.search(r'[^a-zA-Z0-9_.]', username)),
        }

    @staticmethod
    def _calculate_entropy(text: str) -> float:
        import math
        if not text:
            return 0.0
        freq = {}
        for c in text:
            freq[c] = freq.get(c, 0) + 1
        length = len(text)
        entropy = -sum((count / length) * math.log2(count / length) for count in freq.values())
        return entropy


class BioAnalyzer:
    SCAM_INDICATORS = [
        (r'link\s*in\s*bio', 'link_in_bio', 0.3),
        (r'(?:click|tap)\s*(?:the|my)\s*link', 'link_redirect', 0.5),
        (r'(?:free|100%|guaranteed)\s*(?:money|cash|followers|likes|views)', 'too_good', 0.9),
        (r'(?:dm|message|whatsapp|telegram)\s*(?:me|for)', 'off_platform_contact', 0.7),
        (r'(?:invest|crypto|bitcoin|forex)\s*(?:signal|tip|profit)', 'financial_scam', 0.95),
        (r'(?:giveaway|contest|win)\s*(?:now|today)', 'fake_giveaway', 0.85),
        (r'(?:onlyfans|exclusive)\s*(?:content|link)', 'adult_redirect', 0.6),
        (r'(?:follow|dm)\s*(?:me|back)\s*(?:for|to)\s*(?:follow|promo)', 'engagement_scam', 0.5),
        (r'(?:\d{3,})\s*(?:k|m|million)\s*(?:followers|views|likes)', 'fake_claims', 0.7),
        (r'(?:https?://|bit\.ly|tinyurl|t\.me|wa\.me)', 'external_link', 0.6),
        (r'(?:business|collab|contact|promo)\s*[:\-]?\s*[@\w]', 'business_redirect', 0.3),
        (r'(?:age|years|yo)\s*[:\-]?\s*\d{1,2}', 'age_disclosure', 0.1),
    ]

    @classmethod
    def analyze(cls, bio: str) -> Dict:
        if not bio or not bio.strip():
            return {
                'bio': bio,
                'flags': ['empty_bio'],
                'score': 40.0,
                'indicator_count': 0,
            }

        flags = []
        total_score = 0.0

        for pattern, flag_name, weight in cls.SCAM_INDICATORS:
            if re.search(pattern, bio, re.IGNORECASE):
                flags.append(flag_name)
                total_score += weight

        url_count = len(re.findall(r'https?://', bio))
        emoji_count = len(re.findall(r'[^\x00-\x7F]', bio))
        hashtag_count = len(re.findall(r'#\w+', bio))

        if url_count > 2:
            flags.append('multiple_urls')
            total_score += 0.3

        if len(bio) < 10:
            flags.append('very_short_bio')
            total_score += 0.2

        return {
            'bio': bio,
            'flags': flags,
            'score': min(total_score * 100 / max(len(cls.SCAM_INDICATORS), 1), 100),
            'indicator_count': len(flags),
            'url_count': url_count,
            'emoji_count': emoji_count,
            'hashtag_count': hashtag_count,
            'length': len(bio),
        }


class EngagementAnalyzer:
    @classmethod
    def analyze(
        cls,
        followers: int,
        following: int,
        likes: int,
        videos: int,
        account_age_days: int = 365,
    ) -> Dict:
        flags = []
        scores = {}

        ratio = followers / max(following, 1)
        if ratio > 1000:
            flags.append('extreme_follower_ratio')
            scores['follower_ratio'] = 0.9
        elif ratio > 100:
            flags.append('high_follower_ratio')
            scores['follower_ratio'] = 0.7
        elif ratio < 0.1 and following > 1000:
            flags.append('follow_back_pattern')
            scores['follower_ratio'] = 0.6
        else:
            scores['follower_ratio'] = 0.1

        avg_likes = 0
        expected_likes = 0
        videos_per_day = 0
        engagement_rate = 0

        if videos > 0:
            avg_likes = likes / videos
            expected_likes = followers * 0.05
            if expected_likes > 0:
                engagement_rate = avg_likes / expected_likes
                if engagement_rate < 0.01 and followers > 10000:
                    flags.append('suspiciously_low_engagement')
                    scores['engagement'] = 0.85
                elif engagement_rate > 10:
                    flags.append('suspiciously_high_engagement')
                    scores['engagement'] = 0.7
                else:
                    scores['engagement'] = 0.1
            else:
                scores['engagement'] = 0.2
        else:
            flags.append('no_videos')
            scores['engagement'] = 0.5

        if account_age_days > 0:
            videos_per_day = videos / account_age_days
            if videos_per_day > 10:
                flags.append('excessive_posting')
                scores['posting_rate'] = 0.7
            elif videos_per_day > 5:
                flags.append('high_posting_rate')
                scores['posting_rate'] = 0.5
            else:
                scores['posting_rate'] = 0.1
        else:
            flags.append('unknown_account_age')
            scores['posting_rate'] = 0.4

        if followers > 100000 and likes < followers * 2:
            flags.append('fake_followers_suspected')
            scores['authenticity'] = 0.9

        overall = sum(scores.values()) / len(scores)

        return {
            'flags': flags,
            'score': min(overall * 100, 100),
            'follower_following_ratio': round(ratio, 2),
            'avg_likes_per_video': round(avg_likes if videos > 0 else 0, 2),
            'engagement_rate': round(avg_likes / max(expected_likes, 1), 4) if videos > 0 else 0,
            'videos_per_day': round(videos_per_day if account_age_days > 0 else 0, 2),
            'component_scores': scores,
        }


class ContentPatternAnalyzer:
    @classmethod
    def analyze(cls, profile_data: Dict) -> Dict:
        flags = []
        scores = {}

        bio = profile_data.get('bio', '') or ''
        if re.search(r'(?:https?://|bit\.ly|tinyurl|t\.me|wa\.me|linktr\.ee)', bio):
            flags.append('external_links_in_bio')
            scores['links'] = 0.6

        if re.search(r'(?:crypto|forex|trading|investment|signal|profit)', bio, re.IGNORECASE):
            flags.append('financial_content')
            scores['financial'] = 0.8

        if re.search(r'(?:giveaway|free|win|prize|contest)', bio, re.IGNORECASE):
            flags.append('giveaway_content')
            scores['giveaway'] = 0.75

        if re.search(r'(?:follow|like|comment|share|subscribe)', bio, re.IGNORECASE):
            flags.append('engagement_farming')
            scores['engagement_farming'] = 0.4

        videos_count = profile_data.get('videos_count', 0)
        if videos_count == 0:
            flags.append('no_content')
            scores['content_volume'] = 0.7
        elif videos_count < 3:
            flags.append('minimal_content')
            scores['content_volume'] = 0.5
        else:
            scores['content_volume'] = 0.1

        overall = sum(scores.values()) / len(scores) if scores else 0.0

        return {
            'flags': flags,
            'score': min(overall * 100, 100),
            'component_scores': scores,
        }


class BehavioralAnalyzer:
    @classmethod
    def analyze(cls, profile_data: Dict) -> Dict:
        flags = []
        scores = {}

        created_at = profile_data.get('account_created_at')
        if created_at:
            if isinstance(created_at, str):
                created_at = datetime.fromisoformat(created_at.replace('Z', '+00:00'))
            age_days = (datetime.now(created_at.tzinfo) - created_at).days
            if age_days < 7:
                flags.append('brand_new_account')
                scores['age'] = 0.95
            elif age_days < 30:
                flags.append('recent_account')
                scores['age'] = 0.7
            elif age_days < 90:
                flags.append('new_account')
                scores['age'] = 0.4
            else:
                scores['age'] = 0.1
        else:
            flags.append('unknown_creation_date')
            scores['age'] = 0.5

        if not profile_data.get('is_verified', False):
            followers = profile_data.get('followers_count', 0)
            if followers > 1000000:
                flags.append('unverified_high_followers')
                scores['verification'] = 0.6
            else:
                scores['verification'] = 0.2
        else:
            scores['verification'] = 0.0

        if profile_data.get('is_private', False):
            scores['privacy'] = 0.3
        else:
            scores['privacy'] = 0.1

        overall = sum(scores.values()) / len(scores) if scores else 0.0

        return {
            'flags': flags,
            'score': min(overall * 100, 100),
            'account_age_days': age_days if created_at else None,
            'component_scores': scores,
        }
