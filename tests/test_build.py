"""Run from the repository root with python3 -m unittest discover -s tests."""

import base64
from collections import Counter
import json
from pathlib import Path
import shutil
from statistics import median
import tempfile
import unittest

import build


class BuildTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows, cls.archive = build.load_data(build.ROOT)

    def test_saved_outputs_and_browser_schema(self):
        self.assertEqual(len(self.rows), 374)
        self.assertEqual(self.rows[0], [27, 6.1, 6, 42, 6, 77, 4200, "Male", "Overweight", "None"])
        self.assertEqual(self.rows[1], self.rows[2])  # Distinct records can look identical.
        self.assertEqual(median(row[1] for row in self.rows), 7.2)
        self.assertAlmostEqual(sum(row[1] for row in self.rows), 2667.4)
        self.assertEqual(
            Counter(row[9] for row in self.rows),
            {"None": 219, "Sleep Apnea": 78, "Insomnia": 77},
        )
        self.assertEqual(base64.b64decode(self.archive, validate=True)[:8], b"\x89PNG\r\n\x1a\n")

    def test_link_validation_checks_order_fields_and_length(self):
        links = [
            {"source": row[8], "target": row[9], "value": row[1]}
            for row in self.rows
        ]
        with self.assertRaisesRegex(ValueError, "374"):
            build.check_links(self.rows, links[:-1])
        with self.assertRaisesRegex(ValueError, "Record 1 "):
            build.check_links(self.rows, [links[1], links[0], *links[2:]])
        for key in ("source", "target", "value"):
            with self.subTest(key=key), self.assertRaisesRegex(ValueError, "Record 374 "):
                build.check_links(self.rows, links[:-1] + [dict(links[-1], **{key: None})])

    def test_modified_bytes_are_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for name in (build.NOTEBOOK, build.DATASET):
                path = root / name
                path.parent.mkdir(exist_ok=True)
                path.write_bytes((build.ROOT / name).read_bytes() + b"\n")
                with self.subTest(name=name), self.assertRaisesRegex(ValueError, "SHA-256"):
                    build.verified_bytes(root, name)

    def test_incomplete_or_ambiguous_template_is_rejected(self):
        for token in ("", "__APP____APP__"):
            template = "__STYLE____ROWS____ARCHIVE__" + token
            with self.assertRaisesRegex(ValueError, "__APP__"):
                build.render(template, "", "", [], "")

    def test_standalone_build_in_isolated_directory(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for name in (build.NOTEBOOK, build.DATASET):
                (root / name).parent.mkdir(exist_ok=True)
                shutil.copyfile(build.ROOT / name, root / name)
            src = root / "src"
            src.mkdir()
            style = "body { color: navy }"
            app = r"const label = '__ROWS__', pattern = /\d+/;"
            (src / "style.css").write_text(style, encoding="utf-8")
            (src / "app.js").write_text(app, encoding="utf-8")
            (src / "otter.svg").write_text("<svg/>", encoding="utf-8")
            for name in ["ink.js", "personal-data.js", "apple.js", "dream-lens.js", "dream-store.js", "dream-patterns.js", "dream.js", "diary.js"]:
                (src / name).write_text("// " + name, encoding="utf-8")
            (src / "index.html").write_text(
                "睡眠\n__STYLE__\n__APP__\n__ROWS__\n__ARCHIVE__", encoding="utf-8"
            )
            build.build(root)
            output = root / "index.html"
            result = output.read_text(encoding="utf-8")
            title, css, js, *modules, rows, archive = result.splitlines()
            self.assertEqual(modules, ["// ink.js", "// personal-data.js", "// apple.js", "// dream-lens.js", "// dream-store.js", "// dream-patterns.js", "// dream.js", "// diary.js"])
            self.assertEqual((title, css, js), ("睡眠", style, app))
            self.assertEqual(json.loads(rows), self.rows)
            self.assertEqual(archive, self.archive)
            build.build(root)
            self.assertEqual(output.read_bytes(), result.encode("utf-8"))


if __name__ == "__main__":
    unittest.main()
