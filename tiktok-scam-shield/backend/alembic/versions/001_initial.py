"""Create initial tables: profiles, analyses, reports."""
from alembic import op
import sqlalchemy as sa

revision = '001_initial'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        'profiles',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('tiktok_username', sa.String(100), unique=True, nullable=False, index=True),
        sa.Column('tiktok_user_id', sa.String(100), unique=True, nullable=True),
        sa.Column('display_name', sa.String(200), nullable=True),
        sa.Column('bio', sa.Text(), nullable=True),
        sa.Column('avatar_url', sa.String(500), nullable=True),
        sa.Column('followers_count', sa.Integer(), default=0),
        sa.Column('following_count', sa.Integer(), default=0),
        sa.Column('likes_count', sa.Integer(), default=0),
        sa.Column('videos_count', sa.Integer(), default=0),
        sa.Column('account_created_at', sa.DateTime(), nullable=True),
        sa.Column('last_updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('risk_score', sa.Float(), default=0.0),
        sa.Column('risk_level', sa.String(20), default='unknown'),
        sa.Column('is_verified', sa.Boolean(), default=False),
        sa.Column('is_private', sa.Boolean(), default=False),
        sa.Column('raw_data', sa.JSON(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now()),
    )

    op.create_table(
        'analyses',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('profile_id', sa.Integer(), sa.ForeignKey('profiles.id'), nullable=False),
        sa.Column('tiktok_username', sa.String(100), nullable=False, index=True),
        sa.Column('overall_score', sa.Float(), default=0.0),
        sa.Column('risk_level', sa.String(20), default='unknown'),
        sa.Column('profile_authenticity_score', sa.Float(), default=0.0),
        sa.Column('engagement_anomaly_score', sa.Float(), default=0.0),
        sa.Column('content_quality_score', sa.Float(), default=0.0),
        sa.Column('behavioral_signal_score', sa.Float(), default=0.0),
        sa.Column('network_analysis_score', sa.Float(), default=0.0),
        sa.Column('external_signal_score', sa.Float(), default=0.0),
        sa.Column('flags', sa.JSON(), nullable=True),
        sa.Column('details', sa.JSON(), nullable=True),
        sa.Column('recommendations', sa.JSON(), nullable=True),
        sa.Column('analyzed_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    op.create_table(
        'reports',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('title', sa.String(200), nullable=False),
        sa.Column('report_type', sa.String(50), nullable=False),
        sa.Column('status', sa.String(20), default='pending'),
        sa.Column('profile_ids', sa.JSON(), nullable=True),
        sa.Column('analysis_ids', sa.JSON(), nullable=True),
        sa.Column('summary', sa.JSON(), nullable=True),
        sa.Column('file_path', sa.String(500), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
    )


def downgrade() -> None:
    op.drop_table('reports')
    op.drop_table('analyses')
    op.drop_table('profiles')
