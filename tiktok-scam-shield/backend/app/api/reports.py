from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Optional
from pydantic import BaseModel
from datetime import datetime
import json
import io
import csv

from app.core.database import get_db
from app.models.models import Report, Analysis, Profile, User
from app.api.deps import get_current_user

router = APIRouter()


class ReportCreate(BaseModel):
    title: str
    report_type: str = "summary"
    profile_ids: Optional[List[int]] = None


class ReportResponse(BaseModel):
    id: int
    title: str
    report_type: str
    status: str
    summary: Optional[dict]
    created_at: datetime
    completed_at: Optional[datetime]

    class Config:
        from_attributes = True


@router.get("/", response_model=List[ReportResponse])
async def list_reports(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Report)
        .where(Report.user_id == current_user.id)
        .order_by(Report.created_at.desc())
    )
    return result.scalars().all()


@router.post("/generate", response_model=ReportResponse)
async def generate_report(
    request: ReportCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    report = Report(
        user_id=current_user.id,
        title=request.title,
        report_type=request.report_type,
        status="completed",
        profile_ids=request.profile_ids,
    )

    summary = {
        "total_analyzed": 0,
        "risk_distribution": {"low": 0, "medium": 0, "high": 0, "critical": 0},
        "average_score": 0,
        "top_flags": [],
        "profiles": [],
    }

    if request.profile_ids:
        result = await db.execute(
            select(Profile).where(
                Profile.id.in_(request.profile_ids),
                Profile.user_id == current_user.id,
            )
        )
        profiles = result.scalars().all()

        analysis_results = await db.execute(
            select(Analysis).where(
                Analysis.tiktok_username.in_([p.tiktok_username for p in profiles]),
                Analysis.user_id == current_user.id,
            )
        )
        analyses = analysis_results.scalars().all()

        flag_counts = {}
        total_score = 0

        for profile in profiles:
            summary["profiles"].append({
                "username": profile.tiktok_username,
                "risk_score": profile.risk_score,
                "risk_level": profile.risk_level,
            })
            total_score += profile.risk_score
            summary["risk_distribution"][profile.risk_level] = (
                summary["risk_distribution"].get(profile.risk_level, 0) + 1
            )

        for analysis in analyses:
            for flag in (analysis.flags or []):
                flag_counts[flag] = flag_counts.get(flag, 0) + 1

        summary["total_analyzed"] = len(profiles)
        summary["average_score"] = round(total_score / max(len(profiles), 1), 2)
        summary["top_flags"] = sorted(flag_counts.items(), key=lambda x: x[1], reverse=True)[:10]

    report.summary = summary
    report.completed_at = datetime.utcnow()

    db.add(report)
    await db.commit()
    await db.refresh(report)

    return report


@router.get("/{report_id}/export")
async def export_report(
    report_id: int,
    format: str = "json",
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Report).where(
            Report.id == report_id,
            Report.user_id == current_user.id,
        )
    )
    report = result.scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")

    if format == "json":
        return {
            "title": report.title,
            "type": report.report_type,
            "generated_at": str(report.completed_at),
            "summary": report.summary,
        }
    elif format == "csv":
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Username", "Risk Score", "Risk Level"])

        for profile in (report.summary or {}).get("profiles", []):
            writer.writerow([
                profile["username"],
                profile["risk_score"],
                profile["risk_level"],
            ])

        return {"content": output.getvalue(), "format": "csv"}

    elif format == "pdf":
        from reportlab.lib.pagesizes import A4
        from reportlab.lib import colors
        from reportlab.lib.units import inch
        from reportlab.platypus import (
            SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, HRFlowable
        )
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle

        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=72)
        styles = getSampleStyleSheet()

        title_style = ParagraphStyle(
            "CustomTitle",
            parent=styles["Title"],
            fontSize=18,
            textColor=colors.HexColor("#1a1a2e"),
            spaceAfter=6,
        )
        subtitle_style = ParagraphStyle(
            "Subtitle",
            parent=styles["Normal"],
            fontSize=10,
            textColor=colors.HexColor("#666666"),
            spaceAfter=20,
        )
        heading_style = ParagraphStyle(
            "CustomHeading",
            parent=styles["Heading2"],
            fontSize=13,
            textColor=colors.HexColor("#0f3460"),
            spaceBefore=12,
            spaceAfter=6,
        )
        normal_style = ParagraphStyle(
            "CustomNormal",
            parent=styles["Normal"],
            fontSize=10,
            textColor=colors.HexColor("#333333"),
        )

        elements = []
        summary = report.summary or {}

        elements.append(Paragraph(report.title, title_style))
        elements.append(
            Paragraph(
                f"Generated: {report.completed_at.strftime('%Y-%m-%d %H:%M:%S') if report.completed_at else 'N/A'}",
                subtitle_style,
            )
        )
        elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#e94560")))
        elements.append(Spacer(1, 12))

        elements.append(Paragraph("Overview", heading_style))
        overview_data = [
            ["Total Profiles", str(summary.get("total_analyzed", 0))],
            ["Average Risk Score", f"{summary.get('average_score', 0):.2f}"],
        ]
        overview_table = Table(overview_data, colWidths=[3*inch, 3*inch])
        overview_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#f0f0f0")),
            ("TEXTCOLOR", (0, 0), (-1, -1), colors.HexColor("#333333")),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 10),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
            ("TOPPADDING", (0, 0), (-1, -1), 8),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cccccc")),
        ]))
        elements.append(overview_table)
        elements.append(Spacer(1, 16))

        elements.append(Paragraph("Risk Distribution", heading_style))
        risk_dist = summary.get("risk_distribution", {})
        risk_data = [["Risk Level", "Count"]]
        for level in ["low", "medium", "high", "critical"]:
            risk_data.append([level.capitalize(), str(risk_dist.get(level, 0))])
        risk_table = Table(risk_data, colWidths=[3*inch, 3*inch])
        risk_colors = {
            "low": colors.HexColor("#22c55e"),
            "medium": colors.HexColor("#f59e0b"),
            "high": colors.HexColor("#f97316"),
            "critical": colors.HexColor("#ef4444"),
        }
        risk_table_style = [
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f3460")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 10),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
            ("TOPPADDING", (0, 0), (-1, -1), 8),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cccccc")),
        ]
        for i, level in enumerate(["low", "medium", "high", "critical"], 1):
            risk_table_style.append(("BACKGROUND", (0, i), (1, i), risk_colors[level]))
            risk_table_style.append(("TEXTCOLOR", (0, i), (1, i), colors.white))
        risk_table.setStyle(TableStyle(risk_table_style))
        elements.append(risk_table)
        elements.append(Spacer(1, 16))

        top_flags = summary.get("top_flags", [])
        if top_flags:
            elements.append(Paragraph("Top Detected Flags", heading_style))
            flags_data = [["Flag", "Occurrences"]]
            for flag, count in top_flags:
                flags_data.append([flag, str(count)])
            flags_table = Table(flags_data, colWidths=[4*inch, 2*inch])
            flags_table.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f3460")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 10),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
                ("TOPPADDING", (0, 0), (-1, -1), 8),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cccccc")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f9f9f9")]),
            ]))
            elements.append(flags_table)
            elements.append(Spacer(1, 16))

        profiles = summary.get("profiles", [])
        if profiles:
            elements.append(Paragraph("Profile Details", heading_style))
            profile_data = [["Username", "Risk Score", "Risk Level"]]
            for p in profiles:
                profile_data.append([
                    p["username"],
                    f"{p['risk_score']:.2f}",
                    p["risk_level"].capitalize(),
                ])
            profile_table = Table(profile_data, colWidths=[2.5*inch, 1.5*inch, 2*inch])
            profile_table.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f3460")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
                ("TOPPADDING", (0, 0), (-1, -1), 8),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cccccc")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f9f9f9")]),
            ]))
            elements.append(profile_table)

        doc.build(elements)
        buffer.seek(0)

        from fastapi.responses import StreamingResponse
        return StreamingResponse(
            buffer,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={report.title.replace(' ', '_')}.pdf"},
        )

    raise HTTPException(status_code=400, detail="Unsupported format")
