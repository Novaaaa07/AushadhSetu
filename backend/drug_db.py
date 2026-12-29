import json
import os
import random
import sqlite3
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DB_DIR = BASE_DIR if os.access(BASE_DIR, os.W_OK) else Path("/tmp")
DB_PATH = DB_DIR / "aushadhsetu.db"
CATALOG_JSON_PATH = BASE_DIR / "med_catalog.json"

SALT_MAX_DAILY_MG = {
    "Paracetamol": 3000,
    "Ibuprofen": 1600,
    "Diclofenac": 150,
    "Aceclofenac": 200,
    "Aspirin": 2000,
    "Amoxicillin": 1500,
    "Azithromycin": 500,
    "Metformin": 2000,
}

# Rules: (salt_a, salt_b, severity, title_en, title_hi, detail_en, detail_hi)
SEED_INTERACTIONS = [
    (
        "Ibuprofen",
        "Aspirin",
        "HIGH",
        "NSAID + Blood Thinner Interaction Risk",
        "Painkiller aur Khoon Patla Karne Wali Dawai Ka Khatra",
        "Combining Ibuprofen with Aspirin (Ecosprin) increases stomach bleeding risk and can block Aspirin's heart-protective effect.",
        "Ibuprofen aur Aspirin (Ecosprin) sath lene se pet me bleeding ka khatra badhta hai aur dil ki dawai ka asar kam ho sakta hai.",
    ),
    (
        "Diclofenac",
        "Aspirin",
        "HIGH",
        "Diclofenac + Aspirin Bleeding Risk",
        "Diclofenac aur Aspirin Sath Lene Ka Khatra",
        "Concurrent NSAID (Diclofenac) and Aspirin raises gastrointestinal bleeding and kidney stress risk.",
        "Diclofenac aur Aspirin sath khane se pet me ulcer/bleeding aur kidney par dabav badh sakta hai.",
    ),
    (
        "Aceclofenac",
        "Aspirin",
        "HIGH",
        "Aceclofenac + Aspirin GI Risk",
        "Aceclofenac aur Aspirin Interaction Alert",
        "Combining Aceclofenac with Aspirin increases stomach irritation and bleeding risk.",
        "Aceclofenac aur Aspirin sath lene se acidity aur bleeding ka khatra badhta hai.",
    ),
    (
        "Ibuprofen",
        "Diclofenac",
        "HIGH",
        "Duplicate NSAID Class Overlap",
        "Do Alag NSAID Painkiller Ek Sath Hain",
        "Taking two NSAID painkillers together increases kidney and stomach toxicity without extra pain relief.",
        "Do NSAID painkiller ek sath lene se dard me extra fayda nahi hota par pet aur kidney ko nuksan ho sakta hai.",
    ),
    (
        "Ibuprofen",
        "Aceclofenac",
        "HIGH",
        "Duplicate NSAID Class Overlap",
        "Do Alag NSAID Painkiller Ek Sath Hain",
        "Avoid stacking Ibuprofen and Aceclofenac; both stress the stomach lining and kidneys.",
        "Ibuprofen aur Aceclofenac ek sath lene se pet aur kidney par bura asar pad sakta hai.",
    ),
    (
        "Ciprofloxacin",
        "Calcium",
        "MODERATE",
        "Antibiotic Absorption Blocked by Calcium",
        "Calcium Antibiotic Ka Asar Kam Kar Sakta Hai",
        "Calcium (Shelcal) binds to Ciprofloxacin in the stomach; keep at least a 2-hour gap between them.",
        "Calcium goli Ciprofloxacin antibiotic ko sokhne se rokti hai — dono ke beech kam se kam 2 ghante ka gap rakhein.",
    ),
    (
        "Iron",
        "Calcium",
        "MODERATE",
        "Calcium Blocks Iron (IFA) Absorption",
        "Calcium Aur Iron (IFA) Ek Sath Na Lein",
        "Calcium competes with Iron in the gut; take IFA and Calcium D3 at least 2 hours apart.",
        "Calcium goli Iron (IFA) ko sharir me sokhne se rokti hai — dono goliyon ke beech kam se kam 2 ghante ka gap rakhein.",
    ),
    (
        "Sildenafil",
        "Isosorbide Dinitrate",
        "HIGH",
        "CRITICAL: Nitrate + Sildenafil Severe BP Drop",
        "KHATRA: Sorbitrate aur Sildenafil Ek Sath Kabhi Na Lein!",
        "Combining Nitrates (Sorbitrate) with Sildenafil causes life-threatening sudden blood pressure collapse.",
        "Sorbitrate aur Sildenafil ek sath lene se BP khatarnak tarike se gir sakta hai — bilkul alag rakhein.",
    ),
]


def load_catalog_seed():
    if CATALOG_JSON_PATH.exists():
        return json.loads(CATALOG_JSON_PATH.read_text(encoding="utf-8"))
    return []


def get_connection():
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn


def _ensure_medicine_columns(cur):
    cols = {r[1] for r in cur.execute("PRAGMA table_info(medicines)").fetchall()}
    for col in [
        "working_en",
        "working_hi",
        "working_hinglish",
        "uses_en",
        "uses_hi",
        "uses_hinglish",
    ]:
        if col not in cols:
            cur.execute(f"ALTER TABLE medicines ADD COLUMN {col} TEXT DEFAULT ''")


def _ensure_scan_history_columns(cur):
    cols = {r[1] for r in cur.execute("PRAGMA table_info(scan_history)").fetchall()}
    if "user_key" not in cols:
        cur.execute("ALTER TABLE scan_history ADD COLUMN user_key TEXT DEFAULT 'guest'")


def init_db():
    conn = get_connection()
    cur = conn.cursor()

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS medicines (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            brand_name TEXT UNIQUE NOT NULL,
            aliases TEXT NOT NULL,
            salts_json TEXT NOT NULL,
            drug_class TEXT NOT NULL,
            default_meal TEXT NOT NULL,
            info_en TEXT NOT NULL,
            info_hi TEXT NOT NULL,
            working_en TEXT DEFAULT '',
            working_hi TEXT DEFAULT '',
            working_hinglish TEXT DEFAULT '',
            uses_en TEXT DEFAULT '',
            uses_hi TEXT DEFAULT '',
            uses_hinglish TEXT DEFAULT ''
        )
        """
    )
    _ensure_medicine_columns(cur)

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS interactions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            salt_a TEXT NOT NULL,
            salt_b TEXT NOT NULL,
            severity TEXT NOT NULL,
            title_en TEXT NOT NULL,
            title_hi TEXT NOT NULL,
            detail_en TEXT NOT NULL,
            detail_hi TEXT NOT NULL
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS scan_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_key TEXT DEFAULT 'guest',
            patient_label TEXT NOT NULL,
            source_mode TEXT NOT NULL,
            extracted_json TEXT NOT NULL,
            safety_json TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
        """
    )
    _ensure_scan_history_columns(cur)

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS search_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_key TEXT NOT NULL,
            query_text TEXT NOT NULL,
            matched_brand TEXT DEFAULT '',
            source_mode TEXT DEFAULT 'catalog',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE,
            phone TEXT UNIQUE,
            provider TEXT NOT NULL,
            language TEXT DEFAULT '',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS otp_codes (
            phone TEXT PRIMARY KEY,
            code TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
        """
    )

    seed_items = load_catalog_seed()
    for item in seed_items:
        aliases_str = ",".join(item.get("aliases", []))
        uses_en = item.get("uses_en", "")
        uses_hinglish = item.get("uses_hinglish", "")
        cur.execute(
            """
            INSERT INTO medicines
            (brand_name, aliases, salts_json, drug_class, default_meal, info_en, info_hi,
             working_en, working_hi, working_hinglish, uses_en, uses_hi, uses_hinglish)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(brand_name) DO UPDATE SET
                aliases = excluded.aliases,
                salts_json = excluded.salts_json,
                drug_class = excluded.drug_class,
                default_meal = excluded.default_meal,
                info_en = excluded.info_en,
                info_hi = excluded.info_hi,
                working_en = excluded.working_en,
                working_hi = excluded.working_hi,
                working_hinglish = excluded.working_hinglish,
                uses_en = excluded.uses_en,
                uses_hi = excluded.uses_hi,
                uses_hinglish = excluded.uses_hinglish
            """,
            (
                item["brand_name"],
                aliases_str,
                json.dumps(item.get("salts", [])),
                item.get("drug_class", "Medicine"),
                item.get("default_meal", "PC"),
                item.get("info_en", uses_en),
                item.get("info_hi", uses_hinglish),
                item.get("working_en", ""),
                item.get("working_hi", ""),
                item.get("working_hinglish", ""),
                uses_en,
                item.get("uses_hi", ""),
                uses_hinglish,
            ),
        )

    for rule in SEED_INTERACTIONS:
        exists = cur.execute(
            "SELECT 1 FROM interactions WHERE salt_a = ? AND salt_b = ?",
            (rule[0], rule[1]),
        ).fetchone()
        if not exists:
            cur.execute(
                """
                INSERT INTO interactions
                (salt_a, salt_b, severity, title_en, title_hi, detail_en, detail_hi)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                rule,
            )

    conn.commit()
    conn.close()


def _row_to_med(r):
    return {
        "id": r["id"],
        "brand_name": r["brand_name"],
        "aliases": [a.strip().lower() for a in r["aliases"].split(",") if a.strip()],
        "salts": json.loads(r["salts_json"]),
        "drug_class": r["drug_class"],
        "default_meal": r["default_meal"],
        "info_en": r["info_en"],
        "info_hi": r["info_hi"],
        "working_en": r["working_en"] or "",
        "working_hi": r["working_hi"] or "",
        "working_hinglish": r["working_hinglish"] or "",
        "uses_en": r["uses_en"] or "",
        "uses_hi": r["uses_hi"] or "",
        "uses_hinglish": r["uses_hinglish"] or "",
    }


def fetch_all_medicines():
    conn = get_connection()
    rows = conn.execute("SELECT * FROM medicines ORDER BY brand_name").fetchall()
    conn.close()
    return [_row_to_med(r) for r in rows]


def search_medicines_db(query: str):
    q = f"%{query.strip().lower()}%"
    conn = get_connection()
    rows = conn.execute(
        """
        SELECT * FROM medicines
        WHERE LOWER(brand_name) LIKE ?
           OR LOWER(aliases) LIKE ?
           OR LOWER(salts_json) LIKE ?
           OR LOWER(drug_class) LIKE ?
           OR LOWER(uses_en) LIKE ?
        ORDER BY brand_name
        LIMIT 30
        """,
        (q, q, q, q, q),
    ).fetchall()
    conn.close()
    return [_row_to_med(r) for r in rows]


def fetch_all_interactions():
    conn = get_connection()
    rows = conn.execute("SELECT * FROM interactions").fetchall()
    conn.close()
    return [dict(r) for r in rows]


def send_demo_otp(phone: str):
    clean = "".join(ch for ch in phone if ch.isdigit())[-10:]
    code = f"{random.randint(100000, 999999)}"
    conn = get_connection()
    conn.execute(
        "INSERT OR REPLACE INTO otp_codes (phone, code, created_at) VALUES (?, ?, CURRENT_TIMESTAMP)",
        (clean, code),
    )
    conn.commit()
    conn.close()
    return clean, code


def _user_dict(r):
    if not r:
        return None
    return {
        "id": r["id"],
        "name": r["name"],
        "email": r["email"] or "",
        "phone": r["phone"] or "",
        "provider": r["provider"],
        "language": r["language"] or "",
    }


def verify_demo_otp(phone: str, otp: str, name: str = ""):
    clean = "".join(ch for ch in phone if ch.isdigit())[-10:]
    conn = get_connection()
    row = conn.execute("SELECT code FROM otp_codes WHERE phone = ?", (clean,)).fetchone()
    if not row or row["code"] != otp.strip():
        conn.close()
        return None

    existing = conn.execute("SELECT * FROM users WHERE phone = ?", (clean,)).fetchone()
    if existing:
        conn.execute("DELETE FROM otp_codes WHERE phone = ?", (clean,))
        conn.commit()
        user = _user_dict(existing)
        conn.close()
        return user

    display_name = name.strip() or f"User {clean[-4:]}"
    conn.execute(
        "INSERT INTO users (name, phone, provider, language) VALUES (?, ?, 'mobile_otp', '')",
        (display_name, clean),
    )
    conn.execute("DELETE FROM otp_codes WHERE phone = ?", (clean,))
    conn.commit()
    created = conn.execute("SELECT * FROM users WHERE phone = ?", (clean,)).fetchone()
    user = _user_dict(created)
    conn.close()
    return user


def upsert_google_user(email: str, name: str = ""):
    clean_email = email.strip().lower()
    display_name = name.strip() or clean_email.split("@")[0].replace(".", " ").title()
    conn = get_connection()
    existing = conn.execute("SELECT * FROM users WHERE email = ?", (clean_email,)).fetchone()
    if existing:
        user = _user_dict(existing)
        conn.close()
        return user

    conn.execute(
        "INSERT INTO users (name, email, provider, language) VALUES (?, ?, 'google', '')",
        (display_name, clean_email),
    )
    conn.commit()
    created = conn.execute("SELECT * FROM users WHERE email = ?", (clean_email,)).fetchone()
    user = _user_dict(created)
    conn.close()
    return user


def update_user_language(user_id: int, language: str):
    conn = get_connection()
    conn.execute("UPDATE users SET language = ? WHERE id = ?", (language, user_id))
    conn.commit()
    row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    user = _user_dict(row)
    conn.close()
    return user


def normalize_user_key(user_key: str) -> str:
    clean = (user_key or "").strip().lower()
    return clean if clean else "guest"


def record_search_history(user_key: str, query_text: str, matched_brand: str = "", source_mode: str = "catalog"):
    ukey = normalize_user_key(user_key)
    term = (query_text or "").strip()
    if not term:
        return []
    conn = get_connection()
    conn.execute(
        "DELETE FROM search_history WHERE user_key = ? AND LOWER(query_text) = ?",
        (ukey, term.lower()),
    )
    conn.execute(
        """
        INSERT INTO search_history (user_key, query_text, matched_brand, source_mode)
        VALUES (?, ?, ?, ?)
        """,
        (ukey, term, (matched_brand or "").strip(), source_mode or "catalog"),
    )
    conn.commit()
    rows = conn.execute(
        "SELECT id, query_text, matched_brand, source_mode, created_at FROM search_history WHERE user_key = ? ORDER BY id DESC LIMIT 15",
        (ukey,),
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


def clear_user_search_history(user_key: str):
    ukey = normalize_user_key(user_key)
    conn = get_connection()
    conn.execute("DELETE FROM search_history WHERE user_key = ?", (ukey,))
    conn.commit()
    conn.close()


def fetch_user_history(user_key: str, limit: int = 12):
    ukey = normalize_user_key(user_key)
    conn = get_connection()
    scan_rows = conn.execute(
        """
        SELECT id, user_key, patient_label, source_mode, extracted_json, safety_json, created_at
        FROM scan_history
        WHERE LOWER(COALESCE(user_key, 'guest')) = ?
        ORDER BY id DESC
        LIMIT ?
        """,
        (ukey, limit),
    ).fetchall()
    search_rows = conn.execute(
        """
        SELECT id, query_text, matched_brand, source_mode, created_at
        FROM search_history
        WHERE user_key = ?
        ORDER BY id DESC
        LIMIT ?
        """,
        (ukey, limit),
    ).fetchall()
    conn.close()

    scans = []
    for r in scan_rows:
        scans.append(
            {
                "id": r["id"],
                "user_key": r["user_key"],
                "patient_label": r["patient_label"],
                "source_mode": r["source_mode"],
                "items": json.loads(r["extracted_json"]),
                "safety": json.loads(r["safety_json"]),
                "created_at": r["created_at"],
            }
        )

    return {"scans": scans, "searches": [dict(r) for r in search_rows]}


if __name__ == "__main__":
    init_db()
    print("Seeded medicines:", len(fetch_all_medicines()))
    print("Seeded interactions:", len(fetch_all_interactions()))
