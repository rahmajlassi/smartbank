import cv2, re, numpy as np
from paddleocr import PaddleOCR

ocr = PaddleOCR(use_angle_cls=False, lang="fr", show_log=False)
Y_EPS = 20

# ── Détection colonnes ──────────────────────────────────────────────
def detect_table_column_borders(img):
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    h, w = gray.shape
    _, binary = cv2.threshold(gray, 180, 255, cv2.THRESH_BINARY_INV)
    kernel_v = cv2.getStructuringElement(cv2.MORPH_RECT, (1, h // 6))
    vertical = cv2.morphologyEx(binary, cv2.MORPH_OPEN, kernel_v)
    col_projection = np.sum(vertical, axis=0)
    threshold = h * 0.25
    line_cols = np.where(col_projection > threshold)[0]
    if len(line_cols) == 0:
        return []
    borders, group = [], [line_cols[0]]
    for c in line_cols[1:]:
        if c - group[-1] <= 5:
            group.append(c)
        else:
            borders.append(int(np.mean(group)))
            group = [c]
    borders.append(int(np.mean(group)))
    return borders

# ── Détection lignes ────────────────────────────────────────────────
def detect_table_row_borders(img):
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    h, w = gray.shape
    _, binary = cv2.threshold(gray, 180, 255, cv2.THRESH_BINARY_INV)
    kernel_h = cv2.getStructuringElement(cv2.MORPH_RECT, (w // 6, 1))
    horizontal = cv2.morphologyEx(binary, cv2.MORPH_OPEN, kernel_h)
    row_projection = np.sum(horizontal, axis=1)
    threshold = w * 0.25
    line_rows = np.where(row_projection > threshold)[0]
    if len(line_rows) == 0:
        return []
    borders, group = [], [line_rows[0]]
    for r in line_rows[1:]:
        if r - group[-1] <= 5:
            group.append(r)
        else:
            borders.append(int(np.mean(group)))
            group = [r]
    borders.append(int(np.mean(group)))
    return borders

# ── OCR ─────────────────────────────────────────────────────────────
def extract_words(img):
    result = ocr.ocr(img, cls=False)
    if not result or result[0] is None:
        return []
    words = []
    for line in result[0]:
        bbox = line[0]
        text = line[1][0].strip()
        if not text:
            continue
        x_center = (bbox[0][0] + bbox[2][0]) / 2
        y_center  = (bbox[0][1] + bbox[2][1]) / 2
        words.append({"x": x_center, "x_left": bbox[0][0], "y": y_center, "text": text})
    return words

# ── Cellules ─────────────────────────────────────────────────────────
def assign_words_to_cells(words, col_borders, row_borders):
    cells = {}
    for w in words:
        x, y = w["x"], w["y"]
        col_idx = next(
            (i for i in range(len(col_borders)-1) if col_borders[i] <= x <= col_borders[i+1]),
            0 if x < col_borders[0] else len(col_borders)-2
        )
        row_idx = next(
            (i for i in range(len(row_borders)-1) if row_borders[i] <= y <= row_borders[i+1]),
            0 if y < row_borders[0] else len(row_borders)-2
        )
        cells.setdefault((row_idx, col_idx), []).append(w)
    return cells

def extract_table_from_cells(cells, n_rows, n_cols=3):
    col_names = ["NATURE D'OPERATION", "ASSIETTE", "TARIF"]
    table = []
    for row_idx in range(n_rows):
        row_data = {}
        for col_idx in range(n_cols):
            ws = cells.get((row_idx, col_idx), [])
            text = " ".join(w["text"] for w in sorted(ws, key=lambda w:(w["y"],w["x"]))).strip()
            row_data[col_names[col_idx]] = text
        if any(row_data.get(c,"").strip() for c in col_names):
            table.append(row_data)
    return table

# ── Fallback ─────────────────────────────────────────────────────────
def group_rows(words):
    words = sorted(words, key=lambda w: (w["y"], w["x"]))
    if not words:
        return []
    rows, current_row, current_y = [], [words[0]], words[0]["y"]
    for w in words[1:]:
        if abs(w["y"] - current_y) <= Y_EPS:
            current_row.append(w)
        else:
            rows.append(current_row)
            current_row, current_y = [w], w["y"]
    rows.append(current_row)
    return rows

def detect_columns_x_fallback(rows):
    xs = sorted([w["x"] for row in rows for w in row])
    if len(xs) < 6:
        return 0, 0
    gaps = [(xs[i+1]-xs[i], (xs[i]+xs[i+1])/2) for i in range(len(xs)-1)]
    boundaries = sorted([g[1] for g in sorted(gaps, key=lambda g:-g[0])[:2]])
    return boundaries[0], boundaries[1]

def parse_row_fallback(row, x1, x2):
    row = sorted(row, key=lambda w: w["x"])
    nature, assiette, tarif = [], [], []
    for w in row:
        t, x = w["text"].strip(), w["x"]
        if re.match(r"^\d+(\.\d+)*\.?$", t) or re.match(r"^[a-dA-D]-", t):
            nature.append(t); continue
        (nature if x < x1 else assiette if x < x2 else tarif).append(t)
    return {"NATURE D'OPERATION":" ".join(nature).strip(),
            "ASSIETTE":" ".join(assiette).strip(),
            "TARIF":" ".join(tarif).strip()}

# ── Nettoyage ─────────────────────────────────────────────────────────
def is_new_entry(text):
    return bool(re.match(r"^\d+(\.\d+)*", text.strip())) or \
           bool(re.match(r"^[a-dA-D]-", text.strip()))

def merge_multiline_rows(table):
    if not table:
        return []
    merged, current = [], table[0].copy()
    for next_row in table[1:]:
        nature = next_row["NATURE D'OPERATION"].strip()
        if nature == "" or not is_new_entry(nature):
            for k in current:
                if next_row[k].strip():
                    current[k] = (current[k]+" "+next_row[k]).strip()
        else:
            merged.append(current)
            current = next_row.copy()
    merged.append(current)
    for entry in merged:
        for k in entry:
            entry[k] = re.sub(r"\s+"," ",entry[k]).strip()
    return merged

def clean_fields(row):
    nature = row["NATURE D'OPERATION"]
    if not re.search(r'(?:Montant|Plafond|Seuil|Limite)\s*[<>]=?\s*[\d.,]+\s*D?\b', nature, re.IGNORECASE):
        m = re.search(r'(\d+[.,]?\d*\s*(D\b|%|Min|Max)\s*.*)$', nature)
        if m and row["ASSIETTE"].strip():
            row["TARIF"]              = (m.group(1).strip()+" "+row["TARIF"]).strip()
            row["NATURE D'OPERATION"] = nature[:m.start()].strip()
    for k in row:
        row[k] = re.sub(r"\s+"," ",row[k]).strip()
    return row