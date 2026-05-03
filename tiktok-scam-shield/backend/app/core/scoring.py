from typing import Dict, List, Optional
from loguru import logger

from app.core.detectors import (
    UsernameAnalyzer,
    BioAnalyzer,
    EngagementAnalyzer,
    ContentPatternAnalyzer,
    BehavioralAnalyzer,
)
from app.core.ml_classifier import predict_risk


class ScoringEngine:
    WEIGHTS = {
        'profile_authenticity': 0.25,
        'engagement_anomaly': 0.20,
        'content_quality': 0.20,
        'behavioral_signal': 0.15,
        'network_analysis': 0.10,
        'external_signal': 0.10,
    }

    RISK_LEVELS = {
        'low': (0, 30),
        'medium': (30, 60),
        'high': (60, 80),
        'critical': (80, 100),
    }

    @classmethod
    def compute_score(cls, profile_data: Dict) -> Dict:
        logger.info(f"Computing scam score for @{profile_data.get('username', 'unknown')}")

        username_result = UsernameAnalyzer.analyze(profile_data.get('username', ''))
        bio_result = BioAnalyzer.analyze(profile_data.get('bio', ''))

        profile_authenticity = cls._compute_profile_authenticity(username_result, bio_result, profile_data)

        engagement_result = EngagementAnalyzer.analyze(
            followers=profile_data.get('followers_count', 0),
            following=profile_data.get('following_count', 0),
            likes=profile_data.get('likes_count', 0),
            videos=profile_data.get('videos_count', 0),
            account_age_days=profile_data.get('account_age_days', 365),
        )

        content_result = ContentPatternAnalyzer.analyze(profile_data)

        behavioral_result = BehavioralAnalyzer.analyze(profile_data)

        network_result = cls._compute_network_analysis(profile_data)
        external_result = cls._compute_external_signals(profile_data)

        component_scores = {
            'profile_authenticity': profile_authenticity,
            'engagement_anomaly': engagement_result['score'],
            'content_quality': content_result['score'],
            'behavioral_signal': behavioral_result['score'],
            'network_analysis': network_result['score'],
            'external_signal': external_result['score'],
        }

        overall_score = sum(
            component_scores[key] * cls.WEIGHTS[key]
            for key in cls.WEIGHTS
        )

        risk_level = cls._get_risk_level(overall_score)

        all_flags = (
            username_result['flags']
            + bio_result['flags']
            + engagement_result['flags']
            + content_result['flags']
            + behavioral_result['flags']
            + network_result['flags']
            + external_result['flags']
        )

        recommendations = cls._generate_recommendations(
            overall_score, risk_level, all_flags, component_scores
        )

        ml_result = predict_risk(profile_data)

        if ml_result is not None:
            ml_score = ml_result["ml_risk_score"]
            overall_score = round(0.7 * overall_score + 0.3 * ml_score, 2)
            risk_level = cls._get_risk_level(overall_score)
        else:
            ml_score = None

        result = {
            'overall_score': overall_score,
            'risk_level': risk_level,
            'component_scores': {k: round(v, 2) for k, v in component_scores.items()},
            'flags': list(set(all_flags)),
            'flag_count': len(set(all_flags)),
            'recommendations': recommendations,
            'ml_analysis': ml_result,
            'details': {
                'username_analysis': username_result,
                'bio_analysis': bio_result,
                'engagement_analysis': engagement_result,
                'content_analysis': content_result,
                'behavioral_analysis': behavioral_result,
                'network_analysis': network_result,
                'external_analysis': external_result,
            },
        }

        logger.info(
            f"Score: {overall_score:.2f} | Risk: {risk_level} | "
            f"Flags: {len(set(all_flags))} for @{profile_data.get('username', 'unknown')}"
        )

        return result

    @classmethod
    def _compute_profile_authenticity(
        cls, username_result: Dict, bio_result: Dict, profile_data: Dict
    ) -> float:
        username_score = username_result['score']
        bio_score = bio_result['score']

        verification_bonus = -20.0 if profile_data.get('is_verified', False) else 0.0

        combined = (username_score * 0.4 + bio_score * 0.4) + verification_bonus + 10.0
        return max(0.0, min(100.0, combined))

    @classmethod
    def _compute_network_analysis(cls, profile_data: Dict) -> Dict:
        flags = []
        score = 0.0

        followers = profile_data.get('followers_count', 0)
        following = profile_data.get('following_count', 0)

        if following > 5000:
            flags.append('mass_following')
            score += 0.5

        if followers > 0 and following > 0:
            ratio = followers / following
            if ratio < 0.01:
                flags.append('bot_like_ratio')
                score += 0.6

        if profile_data.get('username', '').startswith(('user', 'tiktok')):
            flags.append('default_username_pattern')
            score += 0.4

        return {
            'flags': flags,
            'score': min(score * 100, 100),
        }

    @classmethod
    def _compute_external_signals(cls, profile_data: Dict) -> Dict:
        flags = []
        score = 0.0

        bio = profile_data.get('bio', '') or ''

        known_scam_domains = [
            'bit.ly', 'tinyurl', 't.me', 'wa.me', 'linktr.ee',
            'onlyfans', 'fansly', 'patreon',
        ]

        for domain in known_scam_domains:
            if domain.lower() in bio.lower():
                flags.append(f'external_platform_{domain.replace(".", "_")}')
                score += 0.15

        if profile_data.get('reported_count', 0) > 0:
            flags.append('has_reports')
            score += 0.3

        return {
            'flags': flags,
            'score': min(score * 100, 100),
        }

    @classmethod
    def _get_risk_level(cls, score: float) -> str:
        for level, (low, high) in cls.RISK_LEVELS.items():
            if low <= score < high:
                return level
        return 'critical'

    @classmethod
    def _generate_recommendations(
        cls,
        overall_score: float,
        risk_level: str,
        flags: List[str],
        component_scores: Dict[str, float],
    ) -> List[str]:
        recommendations = []

        if risk_level in ('high', 'critical'):
            recommendations.append('Block this account immediately')
            recommendations.append('Report to TikTok for suspicious activity')

        if 'scam_keyword' in flags or 'financial_scam' in flags:
            recommendations.append('Account uses known scam keywords - avoid engagement')

        if 'fake_followers_suspected' in flags:
            recommendations.append('Follower count appears inflated - do not trust metrics')

        if 'brand_new_account' in flags:
            recommendations.append('Account is very new - exercise extreme caution')

        if 'off_platform_contact' in flags or 'external_link' in flags:
            recommendations.append('Attempts to move communication off-platform - common scam tactic')

        if overall_score >= 60:
            recommendations.append('Do not share personal information with this account')
            recommendations.append('Do not click any links provided by this account')

        if not recommendations:
            recommendations.append('Continue monitoring for changes in behavior')

        return recommendations
