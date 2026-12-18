"""Rebuild the standalone portfolio page offline with Python 3.9+."""

import ast
import base64
import csv
import hashlib
import io
import json
from pathlib import Path
import re


ROOT = Path(__file__).resolve().parent
NOTEBOOK = "20231119.ipynb"
DATASET = "data/Sleep_health_and_lifestyle_dataset.csv"
SHA256 = {
    NOTEBOOK: "3a71b41fbc2ff7c71264af7e525e827bdf1b52a0191ebd5a34efdc120c54209c",
    DATASET: "1efe7b6f781ff88078d08d81fe136cff98b1b0c32560f35f8650ca5984b77841",
}
ROW_COUNT = 374


def verified_bytes(root, name):
    """Pin the exact input files, including their original line endings."""
    raw = (root / name).read_bytes()
    if hashlib.sha256(raw).hexdigest() != SHA256[name]:
        raise ValueError(f"SHA-256 mismatch for {name}. Check file and line endings.")
    return raw


def parse_rows(raw):
    """Project the CSV onto the ten fields used by the browser, in display order."""
    reader = csv.DictReader(io.StringIO(raw.decode("utf-8-sig"), newline=""))
    return [
        [
            int(row["Age"]), float(row["Sleep Duration"]),
            int(row["Quality of Sleep"]), int(row["Physical Activity Level"]),
            int(row["Stress Level"]), int(row["Heart Rate"]), int(row["Daily Steps"]),
            row["Gender"], row["BMI Category"], row["Sleep Disorder"],
        ]
        for row in reader
    ]


def check_links(rows, links):
    """Out[74] preserves only three fields. Order and duplicates both matter."""
    if len(rows) != ROW_COUNT or len(links) != ROW_COUNT:
        raise ValueError(
            f"Expected {ROW_COUNT} records, got {len(rows)} CSV rows and {len(links)} links."
        )
    for index, (row, link) in enumerate(zip(rows, links), start=1):
        if (row[8], row[9], row[1]) != (link["source"], link["target"], link["value"]):
            raise ValueError(f"Record {index} differs from the archived Sankey data.")


def load_data(root):
    """Read saved outputs only. No notebook cells are executed."""
    cells = json.loads(verified_bytes(root, NOTEBOOK))["cells"]
    rows = parse_rows(verified_bytes(root, DATASET))
    text = "".join(cells[15]["outputs"][0]["data"]["text/plain"])
    check_links(rows, ast.literal_eval(text))

    archive = "".join(cells[7]["outputs"][0]["data"]["image/png"].split())
    if not base64.b64decode(archive, validate=True).startswith(b"\x89PNG\r\n\x1a\n"):
        raise ValueError("The archived scatterplot is not a PNG.")
    return rows, archive


def render(template, style, app, rows, archive):
    values = {
        "__STYLE__": style,
        "__APP__": app,
        "__ROWS__": json.dumps(rows, separators=(",", ":"), allow_nan=False),
        "__ARCHIVE__": archive,
    }
    for key in values:
        if template.count(key) != 1:
            raise ValueError(f"Expected exactly one {key} in src/index.html.")
    # Use one pass so that JS backslashes and placeholder-like text stay literal.
    return re.sub("|".join(values), lambda match: values[match.group()], template)


def build(root=ROOT):
    rows, archive = load_data(root)
    src = root / "src"
    scripts = ["app.js", "ink.js", "personal-data.js", "apple.js", "dream-lens.js", "dream-store.js", "dream-patterns.js", "dream.js", "diary.js"]
    page = render(
        (src / "index.html").read_text(encoding="utf-8").replace(
            "__OTTER__", (src / "otter.svg").read_text(encoding="utf-8")
        ),
        (src / "style.css").read_text(encoding="utf-8"),
        "\n".join((src / name).read_text(encoding="utf-8") for name in scripts),
        rows, archive,
    )
    (root / "index.html").write_bytes(page.encode("utf-8"))


if __name__ == "__main__":
    build()
    print(f"Built index.html offline. Verified both SHA-256 hashes and {ROW_COUNT} triples.")
