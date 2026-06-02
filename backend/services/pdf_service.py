"""Renders a complaint dict into a downloadable PDF using ReportLab."""
import io
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
from reportlab.lib.units import cm


def complaint_to_pdf_bytes(structured: dict) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf, pagesize=A4,
        leftMargin=2 * cm, rightMargin=2 * cm,
        topMargin=2 * cm, bottomMargin=2 * cm,
    )
    styles = getSampleStyleSheet()
    title = ParagraphStyle("title", parent=styles["Title"], fontSize=16, spaceAfter=12)
    body = ParagraphStyle("body", parent=styles["BodyText"], fontSize=11, leading=16)

    story = [Paragraph(structured.get("title", "Legal Complaint"), title), Spacer(1, 6)]
    for line in structured.get("full_text", "").split("\n"):
        line = line.strip()
        story.append(Paragraph(line if line else "&nbsp;", body))
    doc.build(story)
    return buf.getvalue()
