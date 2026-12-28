"""Build clean, stratified Electronics Lab datasets for Module 2 from-scratch Transformers.

Produces JSONL train/val/test splits in data/transformers/ and documents dataset metadata.
"""

from __future__ import annotations

import json
import random
import re
from collections import Counter, defaultdict
from pathlib import Path

SEED = 42
TOPICS = [
    "Ohm's Law",
    "Diodes",
    "Filters",
    "BJT Amplifiers",
    "Op-Amps",
    "Measurements",
]

# Core curated Electronics Lab question banks per topic (expanded systematically with realistic lab phrasings)
BASE_QUESTIONS: dict[str, list[str]] = {
    "Ohm's Law": [
        "what is ohm's law and under what condition does it hold",
        "how do you calculate equivalent resistance for resistors in series",
        "how do you compute equivalent resistance for resistors in parallel",
        "why does a carbon resistor deviate from its nominal color band value",
        "what is the power dissipated by a resistor carrying current i",
        "how does temperature affect the resistance of a metallic conductor",
        "what is the slope of a voltage versus current graph for an ohmic resistor",
        "why must a resistor remain within its quarter watt power rating",
        "what happens to total current when an extra resistor is added in parallel",
        "how do you read the four band color code on a resistor",
        "what is the difference between ohmic and non ohmic conductors",
        "how is voltage divided across two resistors connected in series",
        "how is current divided between two branches in parallel",
        "what happens to power dissipation if voltage across a resistor doubles",
        "why do two equal parallel resistors have half the single resistance",
        "how do you identify the tolerance band on a five band resistor",
        "what is resistivity and how does it depend on wire length and area",
        "why should the power supply be limited before energizing a resistor network",
        "what does a linear v i plot passing through the origin indicate",
        "how do you verify kirchhoff voltage law using a series resistor string",
    ],
    "Diodes": [
        "what is the forward knee voltage of a silicon 1n4007 diode",
        "how do you identify the cathode terminal of a pn junction diode",
        "why does a diode conduct negligibly in reverse bias",
        "what is the difference between static and dynamic diode resistance",
        "what is peak inverse voltage rating in a rectifier diode",
        "why is a series current limiting resistor connected with an led",
        "how does forward voltage drop of a germanium diode compare with silicon",
        "what causes the depletion region to widen under reverse bias",
        "what happens to diode forward voltage as junction temperature rises",
        "how do you test a diode using the multimeter diode check mode",
        "why does reverse saturation current increase with temperature",
        "what is avalanche breakdown in a pn junction diode",
        "what is the role of a 1n4007 diode in a half wave rectifier",
        "how does a zener diode regulate voltage in reverse breakdown",
        "what is the barrier potential of a silicon pn junction at room temperature",
        "why is the i v characteristic curve of a diode exponential",
        "what happens if a diode is reversed in a forward bias test circuit",
        "how do you calculate dynamic resistance from the slope of the forward curve",
        "what is reverse recovery time in a switching diode",
        "why do we plot diode current in milliamperes in forward bias",
    ],
    "Filters": [
        "what is the cutoff frequency formula for a first order rc low pass filter",
        "what is the gain in decibels at the cutoff frequency of an rc filter",
        "what is the phase shift of a low pass rc filter at the cutoff frequency",
        "what is the roll off rate of a first order rc filter per decade",
        "how does capacitive reactance change as input frequency increases",
        "what is the difference between a low pass and a high pass rc filter",
        "why does a capacitor block dc signals in a high pass filter",
        "how do you measure the minus three db frequency on an oscilloscope",
        "what happens to cutoff frequency if capacitance is doubled",
        "how does a band pass filter combine low pass and high pass stages",
        "why must the load resistance be much larger than r in a passive rc filter",
        "what is the transfer function magnitude of a first order low pass filter",
        "what is the phase angle of a high pass filter at very low frequencies",
        "why is a bode plot drawn on a logarithmic frequency axis",
        "how do you compute the phase difference between input and output sine waves",
        "what is the roll off slope of a second order cascaded rc filter",
        "how does impedance matching affect filter attenuation",
        "what is the passband and stopband of a passive filter network",
        "why does output amplitude decrease at high frequencies in an rc low pass circuit",
        "what is the relation between time constant rc and cutoff frequency",
    ],
    "BJT Amplifiers": [
        "what is the purpose of the q point in a common emitter amplifier",
        "why is there a 180 degree phase shift in a common emitter bjt amplifier",
        "how does the emitter bypass capacitor affect small signal voltage gain",
        "why is voltage divider biasing preferred over fixed base biasing",
        "what is the role of input and output coupling capacitors in an amplifier",
        "what are the three operating regions of a bipolar junction transistor",
        "how do you identify collector base and emitter leads on a bc547",
        "what is the small signal emitter resistance formula for a bjt",
        "what causes clipping distortion at the positive or negative output peaks",
        "why does an unbypassed emitter resistor improve gain stability",
        "what is thermal runaway in a bipolar junction transistor",
        "how does collector resistance rc affect voltage gain of a ce stage",
        "what is current gain beta in a common emitter configuration",
        "why should the bjt remain in the active region during amplification",
        "what is the typical base emitter voltage drop for a silicon npn transistor",
        "how do coupling capacitors affect low frequency bandwidth of the amplifier",
        "what happens to midband gain when a smaller load resistor is connected",
        "how do you measure input impedance of a common emitter amplifier",
        "why is ac coupling used on the oscilloscope while viewing output swing",
        "what determines the upper cutoff frequency of a bjt amplifier",
    ],
    "Op-Amps": [
        "what is the virtual ground concept in an inverting op amp circuit",
        "what is the closed loop voltage gain of an inverting lm741 amplifier",
        "what is the closed loop gain formula for a non inverting op amp",
        "why does an inverting op amp produce a 180 degree phase inversion",
        "what are the ideal characteristics of an operational amplifier",
        "what is slew rate and how does it distort high frequency sine waves",
        "what is common mode rejection ratio in an op amp",
        "why does an lm741 require a dual positive and negative power supply",
        "what causes output saturation clipping in a closed loop op amp",
        "what is input offset voltage in a practical operational amplifier",
        "how does a voltage follower buffer circuit achieve unity gain",
        "why is negative feedback used in linear op amp amplifiers",
        "what is gain bandwidth product of an operational amplifier",
        "how do you construct a summing amplifier using an inverting op amp",
        "what is the input impedance of an inverting versus non inverting stage",
        "why does current entering the inverting input terminal stay nearly zero",
        "how do you identify pin numbers on an eight pin dip lm741 ic",
        "what happens when feedback resistor rf is ten times input resistor rin",
        "what is the difference between open loop gain and closed loop gain",
        "how does a differential amplifier subtract two input voltages",
    ],
    "Measurements": [
        "how must a digital multimeter be connected to measure dc current safely",
        "why must a voltmeter have very high internal input impedance",
        "what is loading effect during voltage measurement in a high resistance circuit",
        "how do you use a ten x oscilloscope probe to reduce circuit loading",
        "what is the purpose of probe compensation using the square wave terminal",
        "how do you measure frequency and peak to peak voltage on an oscilloscope",
        "why should the multimeter range start high before stepping down",
        "what is the difference between ac coupling and dc coupling on a scope",
        "how does grounding through oscilloscope probes cause accidental short circuits",
        "what is parallax error in analog meter readings",
        "how do you calculate percentage error between theoretical and measured values",
        "what is the difference between accuracy and precision in lab instruments",
        "why must power be turned off before measuring resistance with an ohmmeter",
        "how do you trigger a stable waveform display on a digital oscilloscope",
        "what is the rms voltage relation to peak voltage for a pure sine wave",
        "why do breadboard power rails sometimes split at the center gap",
        "how do you check continuity of jumper wires on a solderless breadboard",
        "what does an overload reading indicate on a digital multimeter display",
        "how do you measure phase difference using lissajous patterns on a scope",
        "why should loose dangling wires be kept short on high frequency circuits",
    ],
}

QUESTION_PREFIXES = [
    "",
    "during the lab viva, ",
    "in practical terms, ",
    "can you explain ",
    "briefly state ",
    "for the experiment, ",
]

QUESTION_SUFFIXES = [
    "",
    "?",
    " in the lab?",
    " during breadboard testing?",
]

PROCEDURE_TEMPLATES = [
    (
        "Ohm's Law",
        "Set the DC power supply to zero volts and verify wiring before switching on. Connect the 1k ohm, 2.2k ohm, and 4.7k ohm resistors in series on the breadboard. Place the digital multimeter in DC current mode in series with the supply. Increase voltage in 1 V steps from 1 V to 10 V and record current at each step. Repeat for the parallel configuration and plot voltage versus current to extract resistance from the slope.",
        "Connect series and parallel resistor networks, sweep DC voltage from 1 V to 10 V, record current with a series ammeter, and verify resistance from the V-I plot slope.",
    ),
    (
        "Diodes",
        "Inspect the 1N4007 silicon diode to identify the cathode silver band and test continuity using multimeter diode mode. Assemble the diode in series with a 330 ohm current limiting resistor on the breadboard. Connect a voltmeter across the diode and an ammeter in series. Gradually raise forward supply voltage from 0 V to 1.2 V while recording diode voltage and current carefully near 0.7 V knee. Reverse diode polarity and log leakage current up to 10 V.",
        "Identify 1N4007 polarity, wire in series with a 330 ohm resistor, sweep forward bias across the 0.7 V knee and reverse bias up to 10 V, then record I-V characteristics.",
    ),
    (
        "Filters",
        "Compute the theoretical cutoff frequency using f_c equal to one over two pi R C for a 1k ohm resistor and 0.1 microfarad capacitor. Build the RC low-pass network on the breadboard and feed a 2 V peak-to-peak sine wave from the function generator. Probe input on channel one and capacitor output on channel two of the oscilloscope. Sweep frequency from 100 Hz to 50 kHz recording amplitude ratio and phase shift. Locate the minus 3 dB point and confirm minus 45 degree phase lag.",
        "Assemble a 1k ohm and 0.1 uF RC low-pass filter, apply a 2 Vpp sine sweep from 100 Hz to 50 kHz, measure gain and phase on the scope, and confirm -3 dB and -45 deg at cutoff.",
    ),
    (
        "BJT Amplifiers",
        "Verify BC547 pinout for collector, base, and emitter before inserting into the breadboard. Construct the voltage divider bias network with coupling capacitors and emitter bypass capacitor. Power the circuit with 12 V DC and check base, emitter, and collector node voltages to confirm the active region Q-point. Apply a small 20 mVpp 1 kHz sine wave at the input and monitor output on channel two. Measure voltage gain, confirm 180 degree phase inversion, and repeat with the bypass capacitor removed.",
        "Bias the BC547 CE amplifier to its active Q-point using 12 V DC, inject a 20 mVpp 1 kHz signal, verify 180 deg phase inversion, and compare gain with and without the bypass capacitor.",
    ),
    (
        "Op-Amps",
        "Check pin assignments of the eight pin DIP LM741 operational amplifier and wire plus 12 V and minus 12 V dual power rails with supply off. Connect a 10k ohm input resistor and 100k ohm feedback resistor for inverting gain of minus ten. Apply a 0.5 Vpp 1 kHz sine wave and observe input and output simultaneously on the oscilloscope. Verify virtual ground voltage near zero at the inverting node. Increase input amplitude gradually until output rails clip to demonstrate saturation limits.",
        "Power the LM741 with dual +-12 V rails, build an inverting gain -10 stage using 10k and 100k resistors, verify virtual ground and gain at 1 kHz, and observe rail clipping.",
    ),
    (
        "Measurements",
        "Attach the 10x oscilloscope probe to channel one and hook the tip to the built-in square wave calibration terminal. Adjust the trimmer capacitor until the waveform edges look flat without overshoot or rounding. Connect the function generator output directly to verify amplitude and frequency cursors. Before checking a resistor on the breadboard, disconnect power and isolate one terminal. Use a series connection only for current measurements and parallel connection for voltage measurements.",
        "Compensate the 10x scope probe on the calibration square wave, verify cursors, disconnect power before resistance checks, and connect ammeters in series and voltmeters in parallel.",
    ),
]

PROC_VARIATIONS = [
    ("Carefully ", " Finally, compare observed readings with calculated theory."),
    ("First, ", " Log all measurements neatly in the lab observation table."),
    ("To begin the trial, ", " Calculate percentage error and document deviations."),
    ("Before applying power, ", " Save waveform snapshots for the viva report."),
    ("Ensure safety limits are set. ", " Present the plotted curve during evaluation."),
    ("Confirm bench grounding first. ", " Repeat once to confirm measurement repeatability."),
]


def clean_text(text: str) -> str:
    text = text.lower().strip()
    text = re.sub(r"\s+", " ", text)
    text = re.sub(r"[^a-z0-9\s\-\.\+\?\,\(\)\/]", "", text)
    text = re.sub(r"\s*\?\s*$", "?", text)
    return text.strip()


def write_json(path: Path, rows: list[dict]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(rows, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def main() -> None:
    rng = random.Random(SEED)
    root = Path(__file__).resolve().parents[3]
    out_dir = root / "data" / "transformers"
    out_dir.mkdir(parents=True, exist_ok=True)

    # 1. Encoder-only (classification) & Decoder-only (viva question generation)
    qa_rows: list[dict] = []
    seen: set[str] = set()
    for topic, questions in BASE_QUESTIONS.items():
        for q in questions:
            for pref in QUESTION_PREFIXES:
                suf = rng.choice(QUESTION_SUFFIXES)
                raw = f"{pref}{q}{suf}"
                cleaned = clean_text(raw)
                if not cleaned.endswith("?"):
                    cleaned += "?"
                if cleaned not in seen:
                    seen.add(cleaned)
                    qa_rows.append({"topic": topic, "question": cleaned})

    rng.shuffle(qa_rows)

    # Stratified split 70 / 15 / 15
    by_topic: dict[str, list[dict]] = defaultdict(list)
    for row in qa_rows:
        by_topic[row["topic"]].append(row)

    cls_train, cls_val, cls_test = [], [], []
    for topic, items in by_topic.items():
        n = len(items)
        n_train = int(n * 0.70)
        n_val = int(n * 0.15)
        cls_train.extend(items[:n_train])
        cls_val.extend(items[n_train : n_train + n_val])
        cls_test.extend(items[n_train + n_val :])

    rng.shuffle(cls_train)
    rng.shuffle(cls_val)
    rng.shuffle(cls_test)

    write_json(out_dir / "cls_train.json", cls_train)
    write_json(out_dir / "cls_val.json", cls_val)
    write_json(out_dir / "cls_test.json", cls_test)

    # 2. Encoder-decoder (procedure -> concise summary)
    sum_rows: list[dict] = []
    for topic, base_proc, base_sum in PROCEDURE_TEMPLATES:
        sentences = [s.strip() for s in base_proc.split(".") if s.strip()]
        for i in range(60):
            pref, suf = PROC_VARIATIONS[i % len(PROC_VARIATIONS)]
            # Keep sentence ordering logically sound with small realistic phrasing swaps
            selected = list(sentences)
            if i % 3 == 1 and len(selected) >= 4:
                selected[1], selected[2] = selected[2], selected[1]
            if i % 4 == 2:
                extra = f" This check verifies the {topic.lower()} objective."
            elif i % 4 == 3:
                extra = f" Record bench notes for the {topic.lower()} experiment."
            else:
                extra = ""
            proc_text = clean_text(f"{pref}{'. '.join(selected)}.{extra}{suf}")
            sum_text = clean_text(base_sum)
            sum_rows.append({"topic": topic, "procedure": proc_text, "summary": sum_text})

    rng.shuffle(sum_rows)
    n_sum = len(sum_rows)
    s_train_end = int(n_sum * 0.75)
    s_val_end = int(n_sum * 0.875)
    sum_train = sum_rows[:s_train_end]
    sum_val = sum_rows[s_train_end:s_val_end]
    sum_test = sum_rows[s_val_end:]

    write_json(out_dir / "sum_train.json", sum_train)
    write_json(out_dir / "sum_val.json", sum_val)
    write_json(out_dir / "sum_test.json", sum_test)

    # Metadata summary
    meta = {
        "name": "VoltViva Curated Electronics Lab Corpus v1",
        "source": "Project-authored from standard undergraduate electronics lab syllabus (Ohm's Law, 1N4007 Diode, RC Filter, BC547 CE Amplifier, LM741 Op-Amp, Lab Measurements)",
        "license": "CC-BY-4.0 (original project dataset)",
        "topics": TOPICS,
        "cleaning": [
            "Lowercase normalization",
            "Whitespace collapsing and punctuation sanitization",
            "Duplicate removal (exact string deduplication)",
            "Stratified splitting with fixed random seed (42)",
        ],
        "splits": {
            "classification_and_generation": {
                "total": len(qa_rows),
                "train": len(cls_train),
                "val": len(cls_val),
                "test": len(cls_test),
                "per_topic": dict(Counter(r["topic"] for r in qa_rows)),
            },
            "summarization": {
                "total": len(sum_rows),
                "train": len(sum_train),
                "val": len(sum_val),
                "test": len(sum_test),
            },
        },
    }
    (out_dir / "dataset_meta.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")

    # Write dataset card markdown
    card = f"""# Module 2 Dataset Card — Electronics Lab Corpus v1

- **Name:** {meta['name']}
- **Source:** {meta['source']}
- **License:** {meta['license']}
- **Random Seed:** `{SEED}`

## Cleaning Pipeline
1. Lowercase normalization across all questions, procedures, and summaries.
2. Regex sanitization retaining alphanumeric characters and electronics punctuation (`.`, `-`, `+`, `/`, `?`, `,`, `(`, `)`).
3. Exact-string deduplication across augmented question templates.
4. Stratified train / validation / test split so every lab topic is evenly represented.

## Dataset Size & Splits

| Task | Total | Train | Validation | Test | Split Ratio |
| :--- | ---: | ---: | ---: | ---: | :--- |
| Topic Classification (Encoder-only) | {len(qa_rows)} | {len(cls_train)} | {len(cls_val)} | {len(cls_test)} | 70 / 15 / 15 (stratified) |
| Viva Question Generation (Decoder-only) | {len(qa_rows)} | {len(cls_train)} | {len(cls_val)} | {len(cls_test)} | 70 / 15 / 15 (stratified) |
| Procedure Summarization (Encoder-Decoder) | {len(sum_rows)} | {len(sum_train)} | {len(sum_val)} | {len(sum_test)} | 75 / 12.5 / 12.5 |

## Class Distribution (Questions)
| Topic | Count |
| :--- | ---: |
""" + "\n".join(f"| {t} | {meta['splits']['classification_and_generation']['per_topic'].get(t, 0)} |" for t in TOPICS) + "\n"
    docs_dir = root / "docs"
    docs_dir.mkdir(parents=True, exist_ok=True)
    (docs_dir / "module2_dataset_card.json").write_text(json.dumps({**meta, "notes": card.splitlines()}, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    print(f"Built dataset: QA total={len(qa_rows)} (train={len(cls_train)}, val={len(cls_val)}, test={len(cls_test)})")
    print(f"Built summarization: total={len(sum_rows)} (train={len(sum_train)}, val={len(sum_val)}, test={len(sum_test)})")


if __name__ == "__main__":
    main()
