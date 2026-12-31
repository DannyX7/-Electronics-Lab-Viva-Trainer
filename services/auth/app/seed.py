"""Idempotent seed data for demo users, 5 preloaded Electronics lab experiments, and sample scores."""

import os
from datetime import datetime, timezone

from pymongo.database import Database

from app.security import hash_password

EXPERIMENTS = [
    {
        "slug": "ohms-law-resistor-network",
        "code": "LAB-01",
        "title": "Ohm's Law & Series-Parallel Resistor Network",
        "topic": "Ohm's Law",
        "difficulty": "Foundational",
        "duration_minutes": 45,
        "summary": "Verify the linear V-I relationship across carbon-film resistors and compute equivalent resistance in series and parallel combinations.",
        "key_formula": "V = I * R   |   1/R_eq = 1/R1 + 1/R2",
        "components": ["DC Power Supply (0-12V)", "1k ohm Resistor", "2.2k ohm Resistor", "4.7k ohm Resistor", "Digital Multimeter"],
        "objectives": [
            "Measure voltage drop across each resistor under constant DC supply.",
            "Compare theoretical and measured current using a series ammeter.",
            "Plot V vs. I and determine resistance from the slope.",
        ],
    },
    {
        "slug": "pn-junction-diode-iv",
        "code": "LAB-02",
        "title": "PN Junction Diode (1N4007) I-V Characteristics",
        "topic": "Diodes",
        "difficulty": "Foundational",
        "duration_minutes": 60,
        "summary": "Characterize forward knee voltage and reverse leakage behavior of a silicon rectifier diode using step-wise DC bias sweeps.",
        "key_formula": "I_D = I_S * (exp(V_D / (n * V_T)) - 1)",
        "components": ["1N4007 Silicon Diode", "330 ohm Series Resistor", "Breadboard", "Digital Multimeter (2x)", "Variable DC Supply"],
        "objectives": [
            "Identify anode and cathode using the silver polarity band.",
            "Measure forward voltage drop near 0.65V-0.7V knee threshold.",
            "Calculate static and dynamic resistance in the forward region.",
        ],
    },
    {
        "slug": "rc-low-pass-filter",
        "code": "LAB-03",
        "title": "First-Order RC Low-Pass Filter Frequency Response",
        "topic": "Filters",
        "difficulty": "Intermediate",
        "duration_minutes": 60,
        "summary": "Measure gain attenuation (dB) and phase shift across a decade frequency sweep to locate the -3 dB cutoff frequency.",
        "key_formula": "f_c = 1 / (2 * pi * R * C)   |   A_v = 1 / sqrt(1 + (f/f_c)^2)",
        "components": ["1k ohm Resistor", "0.1 uF Ceramic Capacitor", "Function Generator", "Dual-Channel Oscilloscope", "BNC Probes"],
        "objectives": [
            "Compute theoretical cutoff frequency for R=1k ohm, C=0.1 uF (~1.59 kHz).",
            "Sweep input sine wave from 100 Hz to 50 kHz while logging V_out/V_in.",
            "Verify -3 dB drop and -45 degree phase lag at f_c.",
        ],
    },
    {
        "slug": "ce-bjt-amplifier",
        "code": "LAB-04",
        "title": "Common-Emitter BJT Amplifier (BC547)",
        "topic": "BJT Amplifiers",
        "difficulty": "Intermediate",
        "duration_minutes": 75,
        "summary": "Bias an NPN bipolar junction transistor with a voltage-divider network and measure small-signal AC voltage gain and bandwidth.",
        "key_formula": "A_v = -(R_C || R_L) / r_e   |   r_e = 26 mV / I_E",
        "components": ["BC547 NPN Transistor", "R1/R2 Bias Resistors", "R_C, R_E Resistors", "Coupling Capacitors (10 uF)", "Oscilloscope"],
        "objectives": [
            "Set Q-point near mid-supply for symmetrical output swing.",
            "Observe 180 degree phase inversion between base input and collector output.",
            "Compare gain with and without the emitter bypass capacitor.",
        ],
    },
    {
        "slug": "inverting-opamp-lm741",
        "code": "LAB-05",
        "title": "Inverting & Non-Inverting Op-Amp (LM741)",
        "topic": "Op-Amps",
        "difficulty": "Intermediate",
        "duration_minutes": 60,
        "summary": "Construct closed-loop inverting and non-inverting amplifier topologies using the LM741 operational amplifier and test saturation limits.",
        "key_formula": "Inverting: A_v = -R_f / R_in   |   Non-Inverting: A_v = 1 + R_f / R_in",
        "components": ["LM741 Op-Amp IC", "Dual Power Supply (+12V/-12V)", "10k ohm Resistors", "100k ohm Resistor", "Function Generator"],
        "objectives": [
            "Verify virtual ground concept at the inverting input terminal.",
            "Measure closed-loop gain for R_f = 100k ohm and R_in = 10k ohm.",
            "Demonstrate output clipping when peak swing approaches rail voltage.",
        ],
    },
]


def seed_database(db: Database) -> None:
    now = datetime.now(timezone.utc)

    # 1. Demo Users (idempotent by email)
    demo_users = [
        {
            "email": "student@voltviva.edu",
            "full_name": "Aarav Sharma",
            "role": "student",
            "password": os.getenv("DEMO_STUDENT_PASSWORD", "Student@123"),
        },
        {
            "email": "student2@voltviva.edu",
            "full_name": "Diya Nair",
            "role": "student",
            "password": os.getenv("DEMO_STUDENT2_PASSWORD", "Student@123"),
        },
        {
            "email": "instructor@voltviva.edu",
            "full_name": "Dr. Meera Kulkarni",
            "role": "lab_instructor",
            "password": os.getenv("DEMO_INSTRUCTOR_PASSWORD", "Instructor@123"),
        },
        {
            "email": "admin@voltviva.edu",
            "full_name": "Rohan Verma",
            "role": "admin",
            "password": os.getenv("DEMO_ADMIN_PASSWORD", "Admin@123"),
        },
    ]

    user_ids: dict[str, str] = {}
    for entry in demo_users:
        existing = db.users.find_one({"email": entry["email"]})
        if existing:
            user_ids[entry["email"]] = str(existing["_id"])
        else:
            res = db.users.insert_one(
                {
                    "email": entry["email"],
                    "full_name": entry["full_name"],
                    "role": entry["role"],
                    "password_hash": hash_password(entry["password"]),
                    "created_at": now,
                }
            )
            user_ids[entry["email"]] = str(res.inserted_id)

    # 2. Preloaded Experiments
    for exp in EXPERIMENTS:
        db.experiments.update_one(
            {"slug": exp["slug"]},
            {"$setOnInsert": {**exp, "created_at": now}},
            upsert=True,
        )

    # 3. Sample Viva Scores (only if collection is empty)
    if db.scores.count_documents({}) == 0:
        sample_scores = [
            {
                "student_id": user_ids["student@voltviva.edu"],
                "student_email": "student@voltviva.edu",
                "student_name": "Aarav Sharma",
                "experiment_slug": "pn-junction-diode-iv",
                "experiment_title": "PN Junction Diode (1N4007) I-V Characteristics",
                "module": "module1_audio",
                "score": 84.0,
                "max_score": 100.0,
                "gaps": ["Mention reverse saturation current temperature dependence."],
                "created_at": now,
            },
            {
                "student_id": user_ids["student@voltviva.edu"],
                "student_email": "student@voltviva.edu",
                "student_name": "Aarav Sharma",
                "experiment_slug": "rc-low-pass-filter",
                "experiment_title": "First-Order RC Low-Pass Filter Frequency Response",
                "module": "module1_audio",
                "score": 76.5,
                "max_score": 100.0,
                "gaps": ["Forgot the -45 degree phase lag at cutoff frequency."],
                "created_at": now,
            },
            {
                "student_id": user_ids["student2@voltviva.edu"],
                "student_email": "student2@voltviva.edu",
                "student_name": "Diya Nair",
                "experiment_slug": "inverting-opamp-lm741",
                "experiment_title": "Inverting & Non-Inverting Op-Amp (LM741)",
                "module": "module1_audio",
                "score": 91.0,
                "max_score": 100.0,
                "gaps": ["Briefly clarify open-loop gain assumption for virtual ground."],
                "created_at": now,
            },
        ]
        db.scores.insert_many(sample_scores)

    # 4. Preloaded Troubleshooting & Viva FAQs (idempotent by question)
    seed_faqs = [
        {
            "slug": "led-burnout-5v",
            "question": "Why does an LED burn out immediately on a 5 V supply without a resistor?",
            "answer": "Above its ~2 V forward drop, an LED has a steep exponential I-V curve. Without a series current-limiting resistor (such as 330 ohm on a 5 V rail), excess current far above 20 mA overheats and destroys the junction.",
        },
        {
            "slug": "ammeter-fuse-blown",
            "question": "Why did the digital multimeter fuse blow while measuring current?",
            "answer": "An ammeter has very low internal shunt resistance and must always be connected in series with a branch. Placing it in parallel across a voltage source creates a near short circuit and blows the fuse.",
        },
        {
            "slug": "ohmmeter-power-off",
            "question": "Can I measure resistance while the breadboard power supply is ON?",
            "answer": "No. Always switch power OFF and isolate at least one component leg before reading ohms. External circuit voltages interfere with the meter's tiny test current and can damage the instrument.",
        },
        {
            "slug": "lm741-negative-clipping",
            "question": "Why is the negative half of my LM741 sine wave clipped at 0 V?",
            "answer": "The LM741 requires dual rails (+12 V on pin 7 and -12 V on pin 4). If pin 4 is accidentally wired to ground instead of -12 V, the output cannot swing negative and clips the lower half-cycle.",
        },
        {
            "slug": "split-breadboard-rails",
            "question": "Why is there 0 V on the right half of my breadboard power rail?",
            "answer": "Many full-size solderless breadboards split their red and blue power rails at the center gap. Add short jumper wires bridging both halves of the + and - rails.",
        },
        {
            "slug": "scope-ground-short",
            "question": "Why did connecting two oscilloscope ground clips to different nodes short the circuit?",
            "answer": "On standard multi-channel bench oscilloscopes, all channel ground alligator clips are internally tied together to earth ground. Attach them only to your circuit's common 0 V reference node.",
        },
    ]
    if db.faqs.count_documents({}) == 0:
        for faq in seed_faqs:
            db.faqs.update_one(
                {"slug": faq["slug"]},
                {"$setOnInsert": {**faq, "created_at": now}},
                upsert=True,
            )

    # Indexes
    db.users.create_index("email", unique=True)
    db.experiments.create_index("slug", unique=True)
    db.faqs.create_index("slug", unique=True)
    db.refresh_tokens.create_index("token_hash", unique=True)
    db.scores.create_index("student_id")
