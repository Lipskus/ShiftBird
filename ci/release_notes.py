"""Render the user-facing section for one stable GitHub release."""
from pathlib import Path
import json
import re
import sys


def render(version, changes, gecko):
    if not re.fullmatch(r"\d+\.\d+\.\d+", version):
        raise ValueError("Invalid version")
    sections = re.split(r"^##[ \t]+", changes, flags=re.M)[1:]
    matches = [part.partition("\n")[2].strip() for part in sections
               if part.partition("\n")[0].strip() == version]
    if len(matches) != 1 or not matches[0]:
        raise ValueError(f"Add exactly one non-empty ## {version} section to CHANGELOG.md")
    low = gecko["strict_min_version"].removesuffix(".0")
    high = gecko["strict_max_version"].removesuffix(".*")
    instructions = ("Thunderbird can update ShiftBird automatically from version 1.3.3 onward. "
                    "If you use 1.3.2 or earlier, install the XPI once over your existing copy. "
                    "Do not uninstall ShiftBird first.")
    if version == "1.3.2":
        instructions = "For automatic updates, install the latest stable release over your existing copy."
    return (f"### What’s new\n\n{matches[0]}\n\n"
            f"### Installation · Thunderbird {low}–{high}\n\n"
            f"Download `ShiftBird-{version}.xpi` from **Assets**. In Thunderbird, open "
            "**Add-ons and Themes → ⚙ → Install Add-on From File** and select the XPI.\n\n"
            f"{instructions}\n")


if __name__ == "__main__":
    manifest = json.loads(Path("src/manifest.json").read_text(encoding="utf-8"))
    print(render(sys.argv[1], Path("CHANGELOG.md").read_text(encoding="utf-8"),
                 manifest["browser_specific_settings"]["gecko"]), end="")
