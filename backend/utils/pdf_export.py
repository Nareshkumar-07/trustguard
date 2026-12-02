"""PDF Export utility using ReportLab with a zero-dependency pure-Python PDF fallback."""

from __future__ import annotations

import io
from typing import Any

from config import MANDATORY_DISCLAIMER


def _sanitize_ascii(text: str) -> str:
    return text.encode("latin-1", "replace").decode("latin-1")


def _fallback_simple_pdf(lines: list[str]) -> bytes:
    """Minimal valid single/multi-page PDF generator if reportlab is unavailable."""
    y = 750
    pages_ops: list[list[str]] = [[]]
    for raw_line in lines:
        wrapped = [raw_line[i : i + 88] for i in range(0, max(len(raw_line), 1), 88)]
        for line in wrapped:
            if y < 55:
                pages_ops.append([])
                y = 750
            escaped = _sanitize_ascii(line).replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
            pages_ops[-1].append(f"BT /F1 10 Tf 45 {y} Td ({escaped}) Tj ET")
            y -= 14

    objects: list[bytes] = []
    # 1: Catalog, 2: Pages, 3: Font
    page_obj_nums = []
    content_obj_nums = []
    next_id = 4
    for _ in pages_ops:
        page_obj_nums.append(next_id)
        content_obj_nums.append(next_id + 1)
        next_id += 2

    kids_str = " ".join(f"{n} 0 R" for n in page_obj_nums)
    objects.append(b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n")
    objects.append(f"2 0 obj\n<< /Type /Pages /Kids [{kids_str}] /Count {len(page_obj_nums)} >>\nendobj\n".encode("ascii"))
    objects.append(b"3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n")

    for p_num, c_num, ops in zip(page_obj_nums, content_obj_nums, pages_ops):
        stream_data = "\n".join(ops).encode("latin-1", "replace")
        objects.append(
            f"{p_num} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents {c_num} 0 R >>\nendobj\n".encode("ascii")
        )
        objects.append(
            f"{c_num} 0 obj\n<< /Length {len(stream_data)} >>\nstream\n".encode("ascii")
            + stream_data
            + b"\nendstream\nendobj\n"
        )

    out = io.BytesIO()
    out.write(b"%PDF-1.4\n")
    offsets = [0]
    for obj in objects:
        offsets.append(out.tell())
        out.write(obj)
    xref_pos = out.tell()
    out.write(f"xref\n0 {len(offsets)}\n0000000000 65535 f \n".encode("ascii"))
    for off in offsets[1:]:
        out.write(f"{off:010d} 00000 n \n".encode("ascii"))
    out.write(f"trailer\n<< /Size {len(offsets)} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n".encode("ascii"))
    return out.getvalue()


def generate_triage_pdf(case_data: dict[str, Any]) -> bytes:
    """Generate a structured clinical triage summary PDF for a case."""
    try:
        from reportlab.lib import colors
        from reportlab.lib.pagesizes import letter
        from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
        from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

        buf = io.BytesIO()
        doc = SimpleDocTemplate(buf, pagesize=letter, leftMargin=44, rightMargin=44, topMargin=44, bottomMargin=44)
        styles = getSampleStyleSheet()
        title_style = ParagraphStyle("TGTitle", parent=styles["Heading1"], textColor=colors.HexColor("#0F4C81"), fontSize=18, spaceAfter=6)
        h2_style = ParagraphStyle("TGH2", parent=styles["Heading2"], textColor=colors.HexColor("#1E3A5F"), fontSize=12, spaceBefore=10, spaceAfter=4)
        body_style = ParagraphStyle("TGBody", parent=styles["Normal"], fontSize=9.5, leading=13)

        story = [
            Paragraph("TrustGuard Clinical Triage &amp; Safety Report", title_style),
            Paragraph(f"Case ID: <b>{case_data['case_id']}</b> | Created: {case_data['created_at']} | Mode: {case_data['model_mode'].upper()}", body_style),
            Spacer(1, 10),
        ]

        summary_table = Table(
            [
                ["Patient", case_data["patient_name"], "Urgency Level", case_data["urgency_level"]],
                ["Risk Score", f"{case_data['risk_score']} / 100", "Confidence", f"{case_data['confidence_score']}%"],
                ["Safety Gate", case_data["safety_status"], "Human Review", "REQUIRED" if case_data["requires_human_review"] else "Optional"],
            ],
            colWidths=[85, 175, 95, 165],
        )
        summary_table.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#EFF6FF")),
                    ("BACKGROUND", (2, 0), (2, -1), colors.HexColor("#EFF6FF")),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                    ("FONTNAME", (0, 0), (-1, -1), "Helvetica"),
                    ("FONTSIZE", (0, 0), (-1, -1), 9),
                    ("PADDING", (0, 0), (-1, -1), 6),
                ]
            )
        )
        story.extend([summary_table, Spacer(1, 10)])

        exp = case_data.get("explanation", {})
        story.append(Paragraph("Clinical Summary &amp; Why This Urgency", h2_style))
        story.append(Paragraph(exp.get("short_summary", ""), body_style))
        story.append(Spacer(1, 4))
        story.append(Paragraph(exp.get("why_urgency_selected", ""), body_style))

        story.append(Paragraph("Red Flags Detected", h2_style))
        for rf in case_data.get("red_flags") or ["None detected"]:
            story.append(Paragraph(f"• {rf}", body_style))

        story.append(Paragraph("Recommended Next Steps", h2_style))
        for step in case_data.get("recommended_steps", []):
            story.append(Paragraph(f"• {step}", body_style))

        story.append(Paragraph("Missing Information", h2_style))
        for mi in case_data.get("missing_info") or ["None"]:
            story.append(Paragraph(f"• {mi}", body_style))

        story.append(Paragraph("Supporting Evidence Citations", h2_style))
        for ev in case_data.get("evidence", []):
            story.append(Paragraph(f"• <b>[{ev['doc_id']}] {ev['title']}</b> ({ev['source']}, Relevance {int(ev['relevance_score']*100)}%)", body_style))

        story.append(Spacer(1, 14))
        story.append(Paragraph(f"<b>MANDATORY DISCLAIMER:</b> {MANDATORY_DISCLAIMER}", body_style))
        doc.build(story)
        return buf.getvalue()
    except Exception:
        lines = [
            "TRUSTGUARD CLINICAL TRIAGE & SAFETY REPORT",
            f"Case ID: {case_data['case_id']} | Created: {case_data['created_at']}",
            f"Patient: {case_data['patient_name']}",
            f"Urgency: {case_data['urgency_level']} | Risk Score: {case_data['risk_score']}/100 | Confidence: {case_data['confidence_score']}%",
            f"Safety Status: {case_data['safety_status']} | Human Review Required: {case_data['requires_human_review']}",
            "",
            "Summary:",
            case_data.get("explanation", {}).get("short_summary", ""),
            "",
            "Red Flags:",
            *[f"- {r}" for r in (case_data.get("red_flags") or ["None"])],
            "",
            "Recommended Next Steps:",
            *[f"- {s}" for s in case_data.get("recommended_steps", [])],
            "",
            "Evidence Citations:",
            *[f"- [{e['doc_id']}] {e['title']} ({e['source']})" for e in case_data.get("evidence", [])],
            "",
            f"DISCLAIMER: {MANDATORY_DISCLAIMER}",
        ]
        return _fallback_simple_pdf(lines)
