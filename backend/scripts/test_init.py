import os
import sys
import docx
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

WORKSPACE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
DOCS_DIR = os.path.join(WORKSPACE_DIR, "docs")
FIGURES_DIR = os.path.join(DOCS_DIR, "figures")
ARTIFACT_DIR = r"C:\Users\Abdua\.gemini\antigravity\brain\13547baf-bf1c-4ba3-a2b0-2ad92d0faecf"
ARTIFACT_FIGURES_DIR = os.path.join(ARTIFACT_DIR, "figures")

os.makedirs(DOCS_DIR, exist_ok=True)
os.makedirs(FIGURES_DIR, exist_ok=True)

print("Compiling Part IV Academic Report...")
