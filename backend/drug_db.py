import json
import os
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent / "aushadhiscan.db"

# Curated Indian medicine catalog: (brand_name, aliases, salts_json, drug_class, default_meal, info_en, info_hi)
SEED_MEDICINES = [
    (
        "Dolo 650",
        "dolo,dolo-650,dolo 650mg,paracetamol 650",
        [{"salt": "Paracetamol", "mg": 650}],
        "Analgesic / Antipyretic",
        "PC",
        "Used for fever and mild-to-moderate pain relief.",
        "Bukhar aur halka ya madhyam dard kam karne ke liye.",
    ),
    (
        "Crocin Advance",
        "crocin,crocin 500,paracetamol 500",
        [{"salt": "Paracetamol", "mg": 500}],
        "Analgesic / Antipyretic",
        "PC",
        "Fever and headache relief tablet.",
        "Bukhar aur sir dard kam karne ki dawai.",
    ),
    (
        "Calpol 650",
        "calpol,calpol 650mg,calpol 500",
        [{"salt": "Paracetamol", "mg": 650}],
        "Analgesic / Antipyretic",
        "PC",
        "Paracetamol tablet for fever and body ache.",
        "Bukhar aur sharir dard ke liye Paracetamol goli.",
    ),
    (
        "Combiflam",
        "combiflam,combiflam tablet,ibuprofen paracetamol",
        [{"salt": "Ibuprofen", "mg": 400}, {"salt": "Paracetamol", "mg": 325}],
        "NSAID + Analgesic",
        "PC",
        "Combination painkiller and anti-inflammatory; take strictly after food.",
        "Dard aur sujan ki tez dawai; hamesha khane ke baad lein.",
    ),
    (
        "Brufen 400",
        "brufen,brufen 400mg,ibuprofen 400",
        [{"salt": "Ibuprofen", "mg": 400}],
        "NSAID",
        "PC",
        "Anti-inflammatory pain reliever; avoid on empty stomach.",
        "Sujan aur dard kam karne ke liye; khali pet na lein.",
    ),
    (
        "Zerodol P",
        "zerodol p,zerodol-p,aceclofenac paracetamol",
        [{"salt": "Aceclofenac", "mg": 100}, {"salt": "Paracetamol", "mg": 325}],
        "NSAID + Analgesic",
        "PC",
        "Joint, dental, or muscle pain tablet.",
        "Jodon, daant ya maanspeshi ke dard ke liye.",
    ),
    (
        "Zerodol SP",
        "zerodol sp,zerodol-sp",
        [
            {"salt": "Aceclofenac", "mg": 100},
            {"salt": "Paracetamol", "mg": 325},
            {"salt": "Serratiopeptidase", "mg": 15},
        ],
        "NSAID + Enzyme",
        "PC",
        "Pain and swelling relief after injury or dental procedures.",
        "Chot ya sujan ke sath dard kam karne ki dawai.",
    ),
    (
        "Voveran SR 100",
        "voveran,voveran sr,diclofenac 100",
        [{"salt": "Diclofenac", "mg": 100}],
        "NSAID",
        "PC",
        "Strong NSAID painkiller; avoid mixing with other NSAIDs or blood thinners.",
        "Tez dard ki dawai; khane ke baad lein aur dusre painkiller ke sath na milayein.",
    ),
    (
        "Ecosprin 75",
        "ecosprin,ecosprin 75,aspirin 75",
        [{"salt": "Aspirin", "mg": 75}],
        "Antiplatelet",
        "PC",
        "Low-dose blood thinner for heart/vascular protection.",
        "Khoon patla rakhne aur dil ki suraksha ke liye low-dose Aspirin.",
    ),
    (
        "Disprin",
        "disprin,aspirin 350",
        [{"salt": "Aspirin", "mg": 350}],
        "NSAID / Antiplatelet",
        "PC",
        "Soluble aspirin for acute headache; dissolve in water after food.",
        "Sir dard ke liye paani me ghol kar khane ke baad lein.",
    ),
    (
        "Clopivas 75",
        "clopivas,clopidogrel 75,clopilet 75",
        [{"salt": "Clopidogrel", "mg": 75}],
        "Antiplatelet",
        "PC",
        "Blood thinner preventing clot formation.",
        "Khoon ke thakke banne se rokne wali dawai.",
    ),
    (
        "Augmentin 625 Duo",
        "augmentin,augmentin 625,amoxicillin clavulanate,amoxyclav 625",
        [{"salt": "Amoxicillin", "mg": 500}, {"salt": "Clavulanic Acid", "mg": 125}],
        "Antibiotic (Penicillin)",
        "PC",
        "Broad-spectrum antibiotic; complete full prescribed course.",
        "Bacterial infection ka antibiotic; poora course samay par khatam karein.",
    ),
    (
        "Moxikind CV 625",
        "moxikind,moxikind cv,moxikind cv 625",
        [{"salt": "Amoxicillin", "mg": 500}, {"salt": "Clavulanic Acid", "mg": 125}],
        "Antibiotic (Penicillin)",
        "PC",
        "Amoxicillin + Clavulanic Acid antibiotic.",
        "Infection theek karne ka antibiotic; khane ke baad lein.",
    ),
    (
        "Azithral 500",
        "azithral,azithral 500,azithromycin 500,azee 500",
        [{"salt": "Azithromycin", "mg": 500}],
        "Antibiotic (Macrolide)",
        "OD",
        "Once-daily antibiotic for throat, respiratory, or bacterial infections.",
        "Din me ek baar lene wala antibiotic; poora course zaroor lein.",
    ),
    (
        "Taxim O 200",
        "taxim o,cefixime 200,zifi 200",
        [{"salt": "Cefixime", "mg": 200}],
        "Antibiotic (Cephalosporin)",
        "PC",
        "Bacterial infection antibiotic; take at fixed intervals.",
        "Bacterial infection ke liye antibiotic; samay par khane ke baad lein.",
    ),
    (
        "Ciplox 500",
        "ciplox,ciprofloxacin 500",
        [{"salt": "Ciprofloxacin", "mg": 500}],
        "Antibiotic (Fluoroquinolone)",
        "PC",
        "Take with a full glass of water; avoid taking right alongside dairy/calcium.",
        "Poore gilaas paani ke sath lein; doodh ya calcium tablet se 2 ghante alag rakhein.",
    ),
    (
        "Pan-D",
        "pan d,pan-d,pantoprazole domperidone",
        [{"salt": "Pantoprazole", "mg": 40}, {"salt": "Domperidone", "mg": 30}],
        "PPI + Prokinetic",
        "AC",
        "Controls acidity, gas, and nausea; take 30 min before breakfast.",
        "Gas, acidity aur ulti rokne ke liye; subah khali pet nashte se 30 min pehle lein.",
    ),
    (
        "Pan 40",
        "pan 40,pan-40,pantoprazole 40,pantocid 40",
        [{"salt": "Pantoprazole", "mg": 40}],
        "PPI Antacid",
        "AC",
        "Reduces stomach acid; best taken empty stomach in morning.",
        "Pet ki acidity kam karne ke liye; subah khali pet lein.",
    ),
    (
        "Omez 20",
        "omez,omez 20,omeprazole 20",
        [{"salt": "Omeprazole", "mg": 20}],
        "PPI Antacid",
        "AC",
        "Proton pump inhibitor for acidity and gastritis; take before food.",
        "Acidity aur jalan kam karne ki goli; khane se pehle lein.",
    ),
    (
        "Allegra 120",
        "allegra,allegra 120,fexofenadine 120",
        [{"salt": "Fexofenadine", "mg": 120}],
        "Non-Drowsy Antihistamine",
        "PC",
        "Relieves sneezing, runny nose, and skin allergy without heavy drowsiness.",
        "Chheenk, zukam aur skin allergy ke liye (neend kam aati hai).",
    ),
    (
        "Okacet 10",
        "okacet,cetirizine,cetirizine 10,cetzine",
        [{"salt": "Cetirizine", "mg": 10}],
        "Sedating Antihistamine",
        "HS",
        "Allergy relief; may cause mild drowsiness — avoid driving after taking.",
        "Allergy aur khujli ke liye; halka aalas/neend aa sakti hai, raat me lena behtar hai.",
    ),
    (
        "Montair LC",
        "montair lc,montair-lc,montelukast levocetirizine",
        [{"salt": "Montelukast", "mg": 10}, {"salt": "Levocetirizine", "mg": 5}],
        "Sedating Antihistamine + Leukotriene",
        "HS",
        "Treats allergic rhinitis and night wheezing; usually taken at bedtime.",
        "Naak behna, allergy aur saans ki taklif ke liye; raat ko sone se pehle lein.",
    ),
    (
        "Sinarest",
        "sinarest,sinarest new,sinarest tablet",
        [
            {"salt": "Paracetamol", "mg": 500},
            {"salt": "Phenylephrine", "mg": 10},
            {"salt": "Chlorpheniramine", "mg": 2},
        ],
        "Cold Combo (Contains Paracetamol!)",
        "PC",
        "Multi-symptom cold tablet containing Paracetamol + Antihistamine.",
        "Zukam aur bukhar ki combo dawai — isme Paracetamol pehle se mila hota hai!",
    ),
    (
        "Cheston Cold",
        "cheston cold,cheston-cold",
        [
            {"salt": "Cetirizine", "mg": 5},
            {"salt": "Phenylephrine", "mg": 10},
            {"salt": "Paracetamol", "mg": 325},
        ],
        "Cold Combo (Contains Paracetamol!)",
        "PC",
        "Cold & fever combination tablet; beware of Paracetamol overlap.",
        "Sardi-zukam ki combo goli — isme Cetirizine aur Paracetamol dono hain.",
    ),
    (
        "Glycomet 500",
        "glycomet,glycomet 500,metformin 500",
        [{"salt": "Metformin", "mg": 500}],
        "Antidiabetic",
        "PC",
        "Controls blood sugar; take with or right after meals to reduce stomach upset.",
        "Sugar control ke liye; pet kharab na ho isliye khane ke turant baad lein.",
    ),
    (
        "Telma 40",
        "telma,telma 40,telmisartan 40",
        [{"salt": "Telmisartan", "mg": 40}],
        "Antihypertensive (ARB)",
        "OD",
        "Blood pressure medicine; take at the same time every day.",
        "Blood pressure control karne ki dawai; roz ek hi samay par lein.",
    ),
    (
        "Amlong 5",
        "amlong,amlong 5,amlodipine 5",
        [{"salt": "Amlodipine", "mg": 5}],
        "Antihypertensive (CCB)",
        "OD",
        "Relaxes blood vessels to control blood pressure.",
        "BP control karne ke liye roz niyamit samay par lein.",
    ),
    (
        "Atorva 10",
        "atorva,atorva 10,atorvastatin 10",
        [{"salt": "Atorvastatin", "mg": 10}],
        "Statin (Cholesterol)",
        "HS",
        "Lowers cholesterol; commonly advised at bedtime.",
        "Cholesterol kam karne ki goli; aksar raat ko sone se pehle li jaati hai.",
    ),
    (
        "Shelcal 500",
        "shelcal,shelcal 500,calcium vitamin d3",
        [{"salt": "Calcium", "mg": 500}, {"salt": "Vitamin D3", "mg": 0}],
        "Supplement",
        "PC",
        "Bone health supplement; keep 2-hour gap from certain antibiotics (like Ciprofloxacin).",
        "Haddiyon ki mazbooti ke liye; khane ke baad lein (kuch antibiotics se alag rakhein).",
    ),
    (
        "Limcee 500",
        "limcee,vitamin c 500",
        [{"salt": "Ascorbic Acid", "mg": 500}],
        "Vitamin C Supplement",
        "PC",
        "Chewable Vitamin C immunity supplement.",
        "Immunity badhane ke liye chabane wali Vitamin C goli.",
    ),
    (
        "Neurobion Forte",
        "neurobion,neurobion forte",
        [{"salt": "Vitamin B Complex", "mg": 0}],
        "Vitamin B Supplement",
        "PC",
        "Nerve health and vitamin B-complex supplement.",
        "Nason ki kamzori aur Vitamin B ki kami poori karne ke liye.",
    ),
    (
        "PCM 500",
        "pcm 500,pcm,p 500,paracetamol 500mg",
        [{"salt": "Paracetamol", "mg": 500}],
        "Analgesic / Antipyretic",
        "PC",
        "Generic Paracetamol 500mg tablet for fever and body pain.",
        "Bukhar aur sharir dard ke liye Paracetamol 500mg goli.",
    ),
    (
        "Aceclo + Para",
        "aceclo para,aceclo p,aceclofenac paracetamol,aceclof para",
        [{"salt": "Aceclofenac", "mg": 100}, {"salt": "Paracetamol", "mg": 325}],
        "NSAID + Analgesic",
        "PC",
        "Pain and body-ache combo containing Aceclofenac + Paracetamol; beware of Paracetamol overlap.",
        "Dard aur sujan ki combo goli — isme Aceclofenac ke sath Paracetamol 325mg bhi hai!",
    ),
    (
        "B-Complex",
        "b complex,bcomplex,vitamin b complex,becosules",
        [{"salt": "Vitamin B Complex", "mg": 0}],
        "Vitamin Supplement",
        "PC",
        "B-complex vitamin tablet for weakness and mouth/nerve recovery.",
        "Kamzori aur takat ke liye Vitamin B-Complex goli.",
    ),
    (
        "IFA Tablet",
        "ifa,iron folic acid,ferrous sulphate",
        [{"salt": "Iron", "mg": 100}, {"salt": "Folic Acid", "mg": 0.5}],
        "Hematinic Supplement",
        "PC",
        "Iron + Folic Acid supplement; keep a 2-hour gap from Calcium tablets for full absorption.",
        "Khoon badhane ki Iron + Folic Acid goli; Calcium goli se 2 ghante alag lein.",
    ),
    (
        "Calcium D3",
        "calcium d3,calcium,cal d3,calsium",
        [{"salt": "Calcium", "mg": 500}, {"salt": "Vitamin D3", "mg": 0}],
        "Mineral Supplement",
        "PC",
        "Calcium + Vitamin D3; separate from Iron (IFA) and Ciprofloxacin by 2 hours.",
        "Haddiyon ke liye Calcium + D3; Iron (IFA) ya Ciprofloxacin se 2 ghante gap par lein.",
    ),
    (
        "Levocetirizine 5",
        "levocet,levocetirizine,levocet 5,levocetirizine 5",
        [{"salt": "Levocetirizine", "mg": 5}],
        "Sedating Antihistamine",
        "HS",
        "Allergy/cold relief tablet; best taken at bedtime due to mild drowsiness.",
        "Allergy aur zukam ke liye; halka aalas aa sakta hai isliye raat ko lein.",
    ),
    (
        "ORS Powder",
        "ors,electral,oral rehydration salts",
        [{"salt": "Electrolytes (ORS)", "mg": 0}],
        "Rehydration Salts",
        "SOS",
        "Dissolve 1 packet in 1 litre clean drinking water for dehydration or loose motions.",
        "Dast ya kamzori me 1 packet 1 litre saaf paani me ghol kar thoda-thoda piyein.",
    ),
]

SALT_MAX_DAILY_MG = {
    "Paracetamol": 3000,      # Conservative clinical caution threshold (4000mg absolute adult limit)
    "Ibuprofen": 1600,
    "Diclofenac": 150,
    "Aceclofenac": 200,
    "Aspirin": 2000,
    "Amoxicillin": 1500,
    "Azithromycin": 500,
    "Metformin": 2000,
}

# Rules: (salt_or_class_a, salt_or_class_b, severity, title_en, title_hi, detail_en, detail_hi)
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
]


def get_connection():
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn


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
            info_hi TEXT NOT NULL
        )
        """
    )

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
            patient_label TEXT NOT NULL,
            source_mode TEXT NOT NULL,
            extracted_json TEXT NOT NULL,
            safety_json TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        """
    )

    for row in SEED_MEDICINES:
        cur.execute(
            """
            INSERT OR IGNORE INTO medicines
            (brand_name, aliases, salts_json, drug_class, default_meal, info_en, info_hi)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (row[0], row[1], json.dumps(row[2]), row[3], row[4], row[5], row[6]),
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


def fetch_all_medicines():
    conn = get_connection()
    rows = conn.execute("SELECT * FROM medicines ORDER BY brand_name").fetchall()
    conn.close()
    return [
        {
            "id": r["id"],
            "brand_name": r["brand_name"],
            "aliases": [a.strip().lower() for a in r["aliases"].split(",") if a.strip()],
            "salts": json.loads(r["salts_json"]),
            "drug_class": r["drug_class"],
            "default_meal": r["default_meal"],
            "info_en": r["info_en"],
            "info_hi": r["info_hi"],
        }
        for r in rows
    ]


def fetch_all_interactions():
    conn = get_connection()
    rows = conn.execute("SELECT * FROM interactions").fetchall()
    conn.close()
    return [dict(r) for r in rows]


if __name__ == "__main__":
    init_db()
    print("Seeded medicines:", len(fetch_all_medicines()))
    print("Seeded interactions:", len(fetch_all_interactions()))
