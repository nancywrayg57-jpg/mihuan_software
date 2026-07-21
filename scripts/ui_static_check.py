#!/usr/bin/env python3
"""Static checks for the UI/ multilingual static site."""

from __future__ import annotations

import argparse
import re
import sys
from dataclasses import dataclass
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit


LOCAL_REFERENCE_ATTRS = {
    "action",
    "href",
    "poster",
    "src",
}
SRCSET_ATTRS = {"srcset"}
IGNORED_SCHEMES = {
    "blob",
    "data",
    "http",
    "https",
    "javascript",
    "mailto",
    "tel",
}
LANGUAGE_DIRS = {
    "zh-CN": Path("."),
    "en-US": Path("en"),
    "ru-RU": Path("ru"),
}
KNOWN_BASELINE_WARNINGS = {
    "i18n-missing:zh-CN:product-zennoproxychecker.html",
}
CSS_URL_PATTERN = re.compile(r"url\(\s*(['\"]?)([^'\"\)]+)\1\s*\)")


@dataclass(frozen=True)
class Finding:
    code: str
    message: str
    baseline_key: str | None = None

    @property
    def is_known_baseline(self) -> bool:
        return self.baseline_key in KNOWN_BASELINE_WARNINGS


@dataclass
class ParsedHtml:
    path: Path
    references: list[tuple[str, str]]


class UiHtmlParser(HTMLParser):
    def __init__(self, path: Path) -> None:
        super().__init__(convert_charrefs=True)
        self.path = path
        self.references: list[tuple[str, str]] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self._collect_refs(attrs)

    def handle_startendtag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self._collect_refs(attrs)

    def _collect_refs(self, attrs: list[tuple[str, str | None]]) -> None:
        for name, value in attrs:
            if not value:
                continue
            attr_name = name.lower()
            if attr_name in LOCAL_REFERENCE_ATTRS:
                self.references.append((attr_name, value.strip()))
            elif attr_name in SRCSET_ATTRS:
                for candidate in split_srcset(value):
                    self.references.append((attr_name, candidate))


def split_srcset(value: str) -> list[str]:
    references: list[str] = []
    for part in value.split(","):
        candidate = part.strip().split()
        if candidate:
            references.append(candidate[0])
    return references


def is_local_reference(raw_reference: str) -> bool:
    if not raw_reference or raw_reference.startswith("#") or raw_reference.startswith("//"):
        return False

    parsed = urlsplit(raw_reference)
    if parsed.scheme.lower() in IGNORED_SCHEMES or parsed.netloc:
        return False

    return bool(parsed.path)


def normalize_reference_path(raw_reference: str) -> str:
    parsed = urlsplit(raw_reference)
    return unquote(parsed.path)


def resolve_reference(source: Path, site_root: Path, raw_reference: str) -> Path:
    path_part = normalize_reference_path(raw_reference)
    if path_part.startswith("/"):
        return (site_root / path_part.lstrip("/")).resolve()
    return (source.parent / path_part).resolve()


def target_exists(path: Path) -> bool:
    if path.exists():
        return True
    if path.is_dir():
        return (path / "index.html").exists()
    return False


def relative_display(path: Path, root: Path) -> str:
    try:
        return path.relative_to(root).as_posix()
    except ValueError:
        return path.as_posix()


def parse_html_file(path: Path, repo_root: Path) -> tuple[ParsedHtml | None, list[Finding]]:
    findings: list[Finding] = []
    try:
        content = path.read_text(encoding="utf-8")
    except UnicodeDecodeError as exc:
        return None, [
            Finding(
                code="html-encoding",
                message=f"{relative_display(path, repo_root)} is not valid UTF-8: {exc}",
            )
        ]

    parser = UiHtmlParser(path)
    try:
        parser.feed(content)
        parser.close()
    except Exception as exc:  # HTMLParser reports fatal parser errors as exceptions.
        findings.append(
            Finding(
                code="html-parse",
                message=f"{relative_display(path, repo_root)} failed HTML parsing: {exc}",
            )
        )
        return None, findings

    return ParsedHtml(path=path, references=parser.references), findings


def check_html(site_root: Path, repo_root: Path) -> tuple[int, int, list[Finding]]:
    findings: list[Finding] = []
    html_count = 0
    reference_count = 0

    for html_path in sorted(site_root.rglob("*.html")):
        html_count += 1
        parsed, parse_findings = parse_html_file(html_path, repo_root)
        findings.extend(parse_findings)
        if parsed is None:
            continue

        for attr_name, raw_reference in parsed.references:
            if not is_local_reference(raw_reference):
                continue
            reference_count += 1
            target = resolve_reference(parsed.path, site_root, raw_reference)
            if not target_exists(target):
                findings.append(
                    Finding(
                        code="missing-reference",
                        message=(
                            f"{relative_display(parsed.path, repo_root)} references missing "
                            f"{attr_name} target {raw_reference!r}"
                        ),
                    )
                )

    return html_count, reference_count, findings


def check_css_urls(site_root: Path, repo_root: Path) -> tuple[int, list[Finding]]:
    findings: list[Finding] = []
    reference_count = 0

    for css_path in sorted(site_root.rglob("*.css")):
        try:
            content = css_path.read_text(encoding="utf-8")
        except UnicodeDecodeError as exc:
            findings.append(
                Finding(
                    code="css-encoding",
                    message=f"{relative_display(css_path, repo_root)} is not valid UTF-8: {exc}",
                )
            )
            continue

        for match in CSS_URL_PATTERN.finditer(content):
            raw_reference = match.group(2).strip()
            if not is_local_reference(raw_reference):
                continue
            reference_count += 1
            target = resolve_reference(css_path, site_root, raw_reference)
            if not target_exists(target):
                findings.append(
                    Finding(
                        code="missing-reference",
                        message=(
                            f"{relative_display(css_path, repo_root)} references missing "
                            f"CSS url target {raw_reference!r}"
                        ),
                    )
                )

    return reference_count, findings


def page_set_for(site_root: Path, language_dir: Path) -> set[str]:
    directory = site_root / language_dir
    if not directory.is_dir():
        return set()
    return {path.name for path in directory.glob("*.html")}


def check_language_alignment(site_root: Path) -> tuple[dict[str, set[str]], list[Finding]]:
    page_sets = {
        language: page_set_for(site_root, directory)
        for language, directory in LANGUAGE_DIRS.items()
    }
    expected = set().union(*page_sets.values())
    findings: list[Finding] = []

    for language, pages in page_sets.items():
        for missing in sorted(expected - pages):
            findings.append(
                Finding(
                    code="i18n-missing",
                    message=f"{language} is missing {missing}",
                    baseline_key=f"i18n-missing:{language}:{missing}",
                )
            )

    return page_sets, findings


def print_report(
    html_count: int,
    html_reference_count: int,
    css_reference_count: int,
    page_sets: dict[str, set[str]],
    warnings: list[Finding],
    errors: list[Finding],
) -> None:
    print("ui-static-check summary")
    print(f"- HTML files parsed: {html_count}")
    print(f"- HTML local references checked: {html_reference_count}")
    print(f"- CSS local references checked: {css_reference_count}")
    for language, pages in page_sets.items():
        print(f"- {language} pages: {len(pages)}")

    if warnings:
        print("\nWarnings:")
        for warning in warnings:
            print(f"- [{warning.code}] {warning.message}")

    if errors:
        print("\nErrors:")
        for error in errors:
            print(f"- [{error.code}] {error.message}")


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Check UI/ HTML parsing, local references, and language page alignment."
    )
    parser.add_argument("--site-root", default="UI", help="Path to the static UI root.")
    parser.add_argument(
        "--strict-baseline",
        action="store_true",
        help="Fail known pre-existing baseline findings instead of reporting them as warnings.",
    )
    args = parser.parse_args()

    repo_root = Path.cwd().resolve()
    site_root = (repo_root / args.site_root).resolve()
    if not site_root.is_dir():
        print(f"UI static check failed: site root does not exist: {site_root}", file=sys.stderr)
        return 1

    html_count, html_reference_count, html_findings = check_html(site_root, repo_root)
    css_reference_count, css_findings = check_css_urls(site_root, repo_root)
    page_sets, alignment_findings = check_language_alignment(site_root)

    all_findings = html_findings + css_findings + alignment_findings
    if args.strict_baseline:
        warnings: list[Finding] = []
        errors = all_findings
    else:
        warnings = [finding for finding in all_findings if finding.is_known_baseline]
        errors = [finding for finding in all_findings if not finding.is_known_baseline]

    print_report(
        html_count=html_count,
        html_reference_count=html_reference_count,
        css_reference_count=css_reference_count,
        page_sets=page_sets,
        warnings=warnings,
        errors=errors,
    )

    if errors:
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
