#!/usr/bin/env python3
"""Validate the Honey Badger multilingual content matrix."""

from __future__ import annotations

import json
import re
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Any


LOCALES = ("zh-CN", "en-US", "ru-RU")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

CONTENT_FILES: dict[str, dict[str, Any]] = {
    "site_config.json": {
        "kind": "object",
        "required": [
            "domain",
            "brand_name",
            "relation_statement",
            "support_channels",
            "email",
            "icp_text",
            "copyright_text",
            "locale",
        ],
        "localized": [
            "brand_name",
            "relation_statement",
            "support_channels",
            "email",
            "icp_text",
            "copyright_text",
        ],
    },
    "navigation.json": {
        "kind": "list",
        "unique": "key",
        "required": ["key", "label", "path", "order", "locale"],
        "localized": ["label", "path"],
    },
    "page_seo.json": {
        "kind": "list",
        "unique": "page_key",
        "required": [
            "page_key",
            "title",
            "description",
            "keywords",
            "canonical_path",
            "locale",
        ],
        "localized": ["title", "description", "keywords", "canonical_path"],
    },
    "home_sections.json": {
        "kind": "list",
        "unique": "section_key",
        "required": [
            "section_key",
            "headline",
            "subheadline",
            "body",
            "media",
            "cta",
            "locale",
        ],
        "localized": ["headline", "subheadline", "body", "media", "cta"],
    },
    "products.json": {
        "kind": "list",
        "unique": "slug",
        "required": [
            "slug",
            "name",
            "summary",
            "features",
            "scenarios",
            "assets",
            "cta",
            "locale",
        ],
        "localized": ["name", "summary", "features", "scenarios", "assets", "cta"],
    },
    "news_articles.json": {
        "kind": "list",
        "unique": "slug",
        "date_field": "publish_date",
        "required": [
            "slug",
            "category",
            "title",
            "summary",
            "publish_date",
            "cover",
            "body",
            "locale",
        ],
        "localized": ["category", "title", "summary", "cover", "body"],
    },
    "job_postings.json": {
        "kind": "list",
        "unique": "job_id",
        "required": [
            "job_id",
            "title",
            "location",
            "job_type",
            "summary",
            "responsibilities",
            "requirements",
            "apply_method",
            "locale",
        ],
        "localized": [
            "title",
            "location",
            "job_type",
            "summary",
            "responsibilities",
            "requirements",
            "apply_method",
        ],
    },
    "about_sections.json": {
        "kind": "list",
        "unique": "section_key",
        "required": ["section_key", "title", "content", "media", "locale"],
        "localized": ["title", "content", "media"],
    },
}


@dataclass
class ValidationResult:
    files_checked: int = 0
    records_checked: int = 0
    localized_fields_checked: int = 0
    errors: list[str] | None = None

    def __post_init__(self) -> None:
        if self.errors is None:
            self.errors = []


def is_non_empty(value: Any) -> bool:
    if value is None:
        return False
    if isinstance(value, str):
        return bool(value.strip())
    if isinstance(value, (list, tuple, set)):
        return bool(value) and all(is_non_empty(item) for item in value)
    if isinstance(value, dict):
        return bool(value) and all(is_non_empty(item) for item in value.values())
    return True


def validate_locale_list(record: dict[str, Any], location: str, result: ValidationResult) -> None:
    locale = record.get("locale")
    if locale != list(LOCALES):
        result.errors.append(f"{location}.locale must equal {list(LOCALES)!r}")


def validate_required(record: dict[str, Any], required: list[str], location: str, result: ValidationResult) -> None:
    for field in required:
        if field not in record:
            result.errors.append(f"{location} is missing required field {field!r}")
        elif not is_non_empty(record[field]):
            result.errors.append(f"{location}.{field} must not be empty")


def validate_localized_field(record: dict[str, Any], field: str, location: str, result: ValidationResult) -> None:
    value = record.get(field)
    if not isinstance(value, dict):
        result.errors.append(f"{location}.{field} must be an object keyed by locale")
        return

    for locale in LOCALES:
        if locale not in value:
            result.errors.append(f"{location}.{field} missing locale {locale}")
        elif not is_non_empty(value[locale]):
            result.errors.append(f"{location}.{field}.{locale} must not be empty")
        else:
            result.localized_fields_checked += 1


def validate_records(
    filename: str,
    data: Any,
    config: dict[str, Any],
    result: ValidationResult,
) -> None:
    if config["kind"] == "object":
        records = [data] if isinstance(data, dict) else []
        if not records:
            result.errors.append(f"{filename} must contain a JSON object")
            return
    else:
        records = data if isinstance(data, list) else []
        if not isinstance(data, list):
            result.errors.append(f"{filename} must contain a JSON array")
            return
        if not data:
            result.errors.append(f"{filename} must contain at least one record")
            return

    seen: dict[str, int] = {}
    unique_field = config.get("unique")
    for index, record in enumerate(records):
        location = filename if config["kind"] == "object" else f"{filename}[{index}]"
        if not isinstance(record, dict):
            result.errors.append(f"{location} must be a JSON object")
            continue

        result.records_checked += 1
        validate_required(record, config["required"], location, result)
        validate_locale_list(record, location, result)

        if unique_field:
            key = record.get(unique_field)
            if isinstance(key, str) and key.strip():
                if key in seen:
                    result.errors.append(
                        f"{filename} has duplicate {unique_field!r}: {key!r} at records {seen[key]} and {index}"
                    )
                seen[key] = index

        date_field = config.get("date_field")
        if date_field and date_field in record:
            date_value = record[date_field]
            if not isinstance(date_value, str) or not DATE_RE.match(date_value):
                result.errors.append(f"{location}.{date_field} must use YYYY-MM-DD")

        for field in config["localized"]:
            validate_localized_field(record, field, location, result)


def main() -> int:
    repo_root = Path.cwd()
    content_root = repo_root / "content"
    result = ValidationResult()

    for filename, config in CONTENT_FILES.items():
        path = content_root / filename
        if not path.is_file():
            result.errors.append(f"Missing content file: {path.as_posix()}")
            continue

        result.files_checked += 1
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            result.errors.append(f"{filename} is not valid JSON: {exc}")
            continue

        validate_records(filename, data, config, result)

    print("content-matrix-check summary")
    print(f"- Files checked: {result.files_checked}/{len(CONTENT_FILES)}")
    print(f"- Records checked: {result.records_checked}")
    print(f"- Localized field values checked: {result.localized_fields_checked}")

    if result.errors:
        print("\nErrors:")
        for error in result.errors:
            print(f"- {error}")
        return 1

    print("- Result: PASS")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
