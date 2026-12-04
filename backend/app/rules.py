"""Deterministic field rules. Raw Aadhaar input stays inside the validation pipeline."""

import calendar
import re
import unicodedata
from datetime import date

# The order here also defines the order of the column mapper and review fields.
RULES = {
    "employee_id": ("Employee ID", "Required and unique across the file. Outer spaces and letter case are ignored for duplicate detection. Every member of a duplicate group is flagged."),
    "name": ("Name", "Use a name containing letters. Unicode letters and combining marks, spaces, initials, apostrophes and hyphens are supported."),
    "email": ("Email", "Use a single address with a valid local part and a dotted domain. Outer spaces are trimmed and the domain is lowercased."),
    "phone": ("Phone", "Use ten digits. Spaces, hyphens, parentheses and an explicit +91 country code are accepted and removed."),
    "aadhaar": ("Aadhaar", "Use twelve digits beginning with 2–9 and a valid Verhoeff check digit. Groups of four may be separated by spaces or hyphens. Only the final four digits can appear in a result."),
    "date_of_joining": ("Date of Joining", "Use an ISO date, an English month name, or an unambiguous numeric date. Ambiguous dates require YYYY-MM-DD. Valid dates are exported in ISO format."),
    "department": ("Department", "A department is required. Common aliases such as HR and Human Resources are grouped. Other nonblank labels are accepted."),
}
ALIASES = {
    "employee_id": ("employee id", "emp id", "empid", "employee number", "employee no", "staff id", "worker id", "id", "employee code"),
    "name": ("name", "full name", "employee name", "staff name", "candidate name"),
    "email": ("email", "email address", "work email", "official email", "e-mail", "email id"),
    "phone": ("phone", "phone number", "mobile", "mobile number", "contact number", "mobile no", "telephone"),
    "aadhaar": ("aadhaar", "aadhaar number", "aadhaar no", "aadhar", "aadhar number", "aadhar no", "uid", "uid number", "masked aadhaar", "aadhaar masked"),
    "date_of_joining": ("date of joining", "joining date", "doj", "start date", "hire date", "date joined", "join date"),
    "department": ("department", "dept", "department name", "dept name", "business unit"),
}
DEPARTMENTS = {
    "hr": "Human Resources", "human resources": "Human Resources", "human resource": "Human Resources",
    "it": "IT", "information technology": "IT", "r&d": "R&D", "research and development": "R&D",
    **{name.lower(): name for name in ("Engineering", "Finance", "Operations", "Sales", "Marketing", "Legal", "Design", "Support")},
}

# Verhoeff multiplication and permutation tables, indexed from the rightmost digit.
_MULT = (
    "0123456789", "1234067895", "2340178956", "3401289567", "4012395678",
    "5987604321", "6598710432", "7659821043", "8765932104", "9876543210",
)
_PERM = (
    "0123456789", "1576283094", "5803796142", "8916043527",
    "9453126870", "4286573901", "2793806415", "7046913258",
)
AADHAAR_FORM = re.compile(r"(?:[0-9]{12}|[0-9]{4}([ -])[0-9]{4}\1[0-9]{4})")
# Also protect number-like strings mistakenly placed in a visible field or header.
LONG_NUMBER = re.compile(r"\d(?:[\s.\-/]*\d){11,}")
LOCAL_PART = re.compile(r"[A-Za-z0-9!#$%&'*+/=?^_\x60{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_\x60{|}~-]+)*")
DOMAIN_PART = re.compile(r"[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?")
MISSING_MARKERS = {"", "n/a", "na", "null", "none", "nan", "-"}
MONTHS = {name.lower(): i for group in (calendar.month_name, calendar.month_abbr)
          for i, name in enumerate(group) if name}


def trim(value):
    return unicodedata.normalize("NFC", value).strip()


def is_missing(value):
    return value.casefold() in MISSING_MARKERS


def header_key(value):
    return "".join(ch for ch in value.casefold() if ch.isalnum())


def redact(value):
    def replace(match):
        digits = "".join(c for c in match.group() if c.isdecimal())
        return "XXXX-XXXX-" + digits[-4:]
    return LONG_NUMBER.sub(replace, value)


def valid_checksum(digits):
    state = 0
    for index, digit in enumerate(reversed(digits)):
        state = int(_MULT[state][int(_PERM[index % 8][int(digit)])])
    return state == 0


def clean_aadhaar(value):
    masked_input = re.fullmatch(r"X{4}[ -]?X{4}[ -]?([0-9]{4}|X{4})", value, re.IGNORECASE)
    if masked_input:
        return "XXXX-XXXX-" + masked_input[1].upper(), "The source Aadhaar is already masked. Use the original input to validate the check digit."
    form = AADHAAR_FORM.fullmatch(value)
    digits = re.sub(r"[ -]", "", value)
    if not form:
        return "XXXX-XXXX-XXXX", "Use 12 digits, optionally grouped as four-four-four."
    masked = "XXXX-XXXX-" + digits[-4:]
    if digits[0] in "01":
        return masked, "The first Aadhaar digit must be 2–9."
    if not valid_checksum(digits):
        return masked, "The Aadhaar check digit is incorrect."
    return masked, None


def clean_email(value):
    local, at, domain = value.partition("@")
    labels = domain.split(".")
    valid = (at and len(value) <= 254 and len(local) <= 64 and LOCAL_PART.fullmatch(local)
             and len(labels) >= 2 and all(DOMAIN_PART.fullmatch(label) for label in labels)
             and len(labels[-1]) >= 2 and not labels[-1].isdigit())
    if not valid:
        return value, "Use one email address with a valid local part and a dotted domain."
    return f"{local}@{domain.lower()}", None


def clean_phone(value):
    local = value[3:].strip() if value.startswith("+91") else value
    digits = re.sub(r"[ ()-]", "", local)
    if not re.fullmatch(r"[0-9]{10}", digits):
        return value, "Use 10 digits, optionally prefixed with +91."
    return digits, None


def clean_date(value):
    ambiguous = "This numeric date is ambiguous. Use YYYY-MM-DD."
    invalid = "Use a real calendar date, for example 2025-04-30 or 30 Apr 2025."
    iso = re.fullmatch(r"([0-9]{4})([-/])([0-9]{1,2})\2([0-9]{1,2})", value)
    numeric = re.fullmatch(r"([0-9]{1,2})([./-])([0-9]{1,2})\2([0-9]{4})", value)
    if iso:
        y, m, d = (int(iso[i]) for i in (1, 3, 4))
    elif numeric:
        a, b, y = (int(numeric[i]) for i in (1, 3, 4))
        if 1 <= a <= 12 and 1 <= b <= 12 and a != b:
            return value, ambiguous
        d, m = (b, a) if b > 12 else (a, b)
    else:
        parts = re.split(r"[\s,./-]+", value.lower())
        if len(parts) != 3 or not re.fullmatch(r"[0-9]{4}", parts[2]):
            return value, invalid
        first, second, year = parts
        if first in MONTHS and re.fullmatch(r"[0-9]{1,2}", second):
            m, d = MONTHS[first], int(second)
        elif second in MONTHS and re.fullmatch(r"[0-9]{1,2}", first):
            m, d = MONTHS[second], int(first)
        else:
            return value, invalid
        y = int(year)
    try:
        return date(y, m, d).isoformat(), None
    except ValueError:
        return value, invalid


def clean_field(field, raw):
    value = trim(raw)
    if is_missing(value):
        return "", f"{RULES[field][0]} is required."
    if field == "name":
        value = " ".join(value.split())
        letters = any(unicodedata.category(c).startswith("L") for c in value)
        allowed = all(unicodedata.category(c)[0] in "LM" or c in " .-'’‐‑" for c in value)
        if not (letters and allowed):
            return value, "Use letters, spaces, apostrophes, periods or hyphens in the name."
    elif field == "email":
        return clean_email(value)
    elif field == "phone":
        return clean_phone(value)
    elif field == "aadhaar":
        return clean_aadhaar(value)
    elif field == "date_of_joining":
        return clean_date(value)
    elif field == "department":
        value = " ".join(value.split())
        value = DEPARTMENTS.get(value.casefold(), value)
    return value, None
