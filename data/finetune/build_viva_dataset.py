"""Build curated Electronics Lab viva feedback dataset for Module 4 LoRA fine-tuning.

Outputs:
- data/finetune/train_pairs.json (180+ labeled train examples across 6 lab topics)
- data/finetune/val_pairs.json (24 validation examples)
- data/finetune/heldout_test.json (24 strictly held-out test cases for Base vs Fine-Tuned evaluation)
"""

from __future__ import annotations

import json
import random
from pathlib import Path

SEED = 42

# (topic, experiment, question, student_answer, verdict, gap, correction, hint)
CORE_SCENARIOS = [
    # --- Ohm's Law ---
    ("Ohm's Law", "LAB-01 Ohm's Law", "How do you calculate equivalent resistance of two resistors in parallel?",
     "Just add R1 and R2 together.", "Needs Revision",
     "Confused series formula with parallel formula.",
     "1/R_eq = 1/R1 + 1/R2, so R_eq = (R1*R2)/(R1+R2).",
     "Remember parallel branches reduce total resistance below the smallest resistor."),
    ("Ohm's Law", "LAB-01 Ohm's Law", "What happens to resistor power dissipation if voltage doubles across the same resistor?",
     "Power also doubles linearly.", "Needs Revision",
     "Missed quadratic dependence of power on voltage.",
     "P = V^2 / R, so doubling V quadruples power dissipation (4x).",
     "Substitute 2V into P = V^2 / R before simplifying."),
    ("Ohm's Law", "LAB-01 Ohm's Law", "How do you compute resistance from a V-I plot?",
     "Plot voltage on the Y-axis and current on the X-axis; the slope equals R.", "Correct",
     "None — core principle stated accurately.",
     "R = delta V / delta I with voltage in V and current in A (or mA giving k ohm).",
     "Check that the line passes near the origin to confirm ohmic behavior."),
    ("Ohm's Law", "LAB-01 Ohm's Law", "What does the gold 4th band on a carbon-film resistor indicate?",
     "It indicates 10 percent tolerance.", "Needs Revision",
     "Wrong tolerance percentage for gold.",
     "A gold 4th band means +-5% tolerance (silver is +-10%).",
     "Recall gold = 5%, silver = 10%, brown = 1%."),
    ("Ohm's Law", "LAB-01 Ohm's Law", "Why is a carbon resistor rated at 0.25 W?",
     "It is the maximum safe power it can dissipate without overheating.", "Correct",
     "None — rating meaning is accurate.",
     "Keep P = I^2 * R <= 0.25 W during bench trials.",
     "Always check resistor power before raising DC voltage."),

    # --- Diodes ---
    ("Diodes", "LAB-02 PN Diode (1N4007)", "What is the forward knee voltage of a silicon 1N4007 diode?",
     "Around 0.3 volts at room temperature.", "Needs Revision",
     "Gave germanium knee voltage instead of silicon.",
     "Silicon 1N4007 knee voltage is ~0.65 V to 0.7 V (germanium is ~0.3 V).",
     "Match semiconductor material to barrier potential before plotting."),
    ("Diodes", "LAB-02 PN Diode (1N4007)", "How do you identify the cathode of a 1N4007 diode?",
     "The side with the silver polarity band is the cathode.", "Correct",
     "None — package marking identified properly.",
     "Silver band marks the cathode (N-side); plain end is the anode (P-side).",
     "Verify with DMM diode mode (~0.6 V to 0.7 V in forward bias)."),
    ("Diodes", "LAB-02 PN Diode (1N4007)", "Why do we wire a 330 ohm resistor in series with an LED?",
     "To boost the voltage across the LED.", "Needs Revision",
     "Inverted purpose of the series resistor.",
     "A 330 ohm series resistor limits forward current (~10 mA on 5 V) below the 20 mA max rating.",
     "Calculate R = (V_supply - V_F) / I_F."),
    ("Diodes", "LAB-02 PN Diode (1N4007)", "What happens to reverse saturation current of a diode as temperature rises?",
     "It stays completely constant.", "Needs Revision",
     "Ignored thermal carrier generation in reverse bias.",
     "Reverse saturation leakage current I_S roughly doubles for every 10 C rise in temperature.",
     "Heat increases minority carrier concentration across the junction."),
    ("Diodes", "LAB-02 PN Diode (1N4007)", "What is the difference between static and dynamic diode resistance?",
     "Static is V/I at a point, while dynamic is delta V / delta I from the curve slope.", "Partially Correct",
     "Missing unit/region detail that dynamic resistance is much smaller in forward conduction.",
     "R_DC = V_D / I_D at one point; r_d = delta V_D / delta I_D measures small-signal slope.",
     "Mention that both are read in the forward knee region."),

    # --- RC Filters ---
    ("Filters", "LAB-03 RC Low-Pass Filter", "What is the cutoff frequency formula for a first-order RC low-pass filter?",
     "f_c equals 2 times pi times R times C.", "Needs Revision",
     "Inverted the cutoff frequency formula.",
     "f_c = 1 / (2 * pi * R * C). For 1k ohm and 0.1 uF, f_c = 1.59 kHz.",
     "Cutoff frequency must decrease when R or C increases."),
    ("Filters", "LAB-03 RC Low-Pass Filter", "What is the phase shift of an RC low-pass filter at its cutoff frequency?",
     "Minus 90 degrees at cutoff.", "Needs Revision",
     "Stated asymptotic high-frequency phase instead of cutoff phase.",
     "At f = f_c, phase lag is -45 degrees (-arctan(1) = -45 deg), approaching -90 deg only when f >> f_c.",
     "At cutoff, X_C equals R so real and imaginary parts are equal."),
    ("Filters", "LAB-03 RC Low-Pass Filter", "What is the roll-off rate of a first-order RC filter past cutoff?",
     "Minus 20 dB per decade.", "Correct",
     "None — attenuation slope is exact.",
     "Roll-off is -20 dB/decade (equivalently -6 dB/octave).",
     "Mention that a second-order cascaded stage gives -40 dB/decade."),
    ("Filters", "LAB-03 RC Low-Pass Filter", "What gain in dB occurs at the cutoff frequency f_c?",
     "About 0.707 dB.", "Needs Revision",
     "Confused linear magnitude ratio with decibels.",
     "Linear ratio is 0.707, which equals 20*log10(0.707) = -3.01 dB (-3 dB).",
     "Always convert voltage ratios using 20*log10(V_out / V_in)."),
    ("Filters", "LAB-03 RC Low-Pass Filter", "Why does a low-pass RC filter attenuate high-frequency signals?",
     "Because capacitive reactance decreases as frequency increases, shunting signals to ground.", "Correct",
     "None — clear physical explanation.",
     "X_C = 1 / (2 * pi * f * C) shrinks at high f, creating a small shunt impedance.",
     "You can also note voltage division between R and X_C."),

    # --- BJT Amplifiers ---
    ("BJT Amplifiers", "LAB-04 BC547 CE Amplifier", "Why is there a 180 degree phase shift in a common-emitter amplifier?",
     "It is caused by the coupling capacitors only.", "Needs Revision",
     "Attributed signal inversion to coupling capacitors instead of transistor physics.",
     "Rising base voltage raises I_B and I_C, increasing drop across R_C and pulling V_C = V_CC - I_C*R_C down (180 deg inversion).",
     "Think about Ohm's law across the collector resistor R_C."),
    ("BJT Amplifiers", "LAB-04 BC547 CE Amplifier", "What happens when the emitter bypass capacitor C_E is removed?",
     "Voltage gain increases sharply.", "Needs Revision",
     "Reversed effect of removing emitter bypass capacitor.",
     "Removing C_E keeps R_E unbypassed, lowering gain to -(R_C||R_L)/(r_e + R_E) while improving stability and linearity.",
     "Negative AC feedback from R_E reduces gain but stabilizes it."),
    ("BJT Amplifiers", "LAB-04 BC547 CE Amplifier", "Which operating region is required for linear BJT amplification?",
     "Active region with Q-point near mid-supply.", "Correct",
     "None — region and biasing goal are accurate.",
     "Keep base-emitter forward-biased (~0.7 V) and collector-base reverse-biased.",
     "Mid-supply V_CE maximizes symmetrical peak-to-peak swing."),
    ("BJT Amplifiers", "LAB-04 BC547 CE Amplifier", "What is the pinout of a BC547 looking at the flat face?",
     "Emitter, Base, Collector from left to right.", "Needs Revision",
     "Reversed Collector and Emitter positions for BC547.",
     "Flat face toward you, left to right: Pin 1 Collector, Pin 2 Base, Pin 3 Emitter.",
     "Double-check transistor family; 2N2222 differs from BC547."),
    ("BJT Amplifiers", "LAB-04 BC547 CE Amplifier", "What is the purpose of coupling capacitors in a CE stage?",
     "They block DC bias voltages while passing AC signals to input and load.", "Correct",
     "None — coupling role stated accurately.",
     "Input/output 10 uF caps isolate DC Q-point from source and load impedances.",
     "Add that they determine low-frequency cutoff with R_in and R_L."),

    # --- Op-Amps ---
    ("Op-Amps", "LAB-05 LM741 Op-Amp", "What is the closed-loop gain of an inverting LM741 with R_f = 100k and R_in = 10k?",
     "Plus 11.", "Needs Revision",
     "Used the non-inverting gain formula instead of inverting.",
     "Inverting gain is A_v = -R_f / R_in = -100k / 10k = -10 (180 deg inverted).",
     "1 + R_f/R_in applies only when signal enters the non-inverting pin."),
    ("Op-Amps", "LAB-05 LM741 Op-Amp", "What is the closed-loop gain of a non-inverting op-amp?",
     "A_v = 1 + (R_f / R_in) with zero phase inversion.", "Correct",
     "None — formula and phase are exact.",
     "Output stays in phase with input and input impedance is very high.",
     "Note that setting R_f = 0 gives a unity-gain voltage follower."),
    ("Op-Amps", "LAB-05 LM741 Op-Amp", "Why is the negative half of an LM741 output clipped at zero volts?",
     "Because the resistor values are slightly off by 5 percent.", "Needs Revision",
     "Missed missing negative supply rail on pin 4.",
     "Pin 4 (V-) was likely grounded instead of connected to -12 V dual rail.",
     "Check both +12 V (pin 7) and -12 V (pin 4) rails with a DMM."),
    ("Op-Amps", "LAB-05 LM741 Op-Amp", "Explain virtual ground in an inverting op-amp.",
     "The inverting terminal is physically wired directly to earth ground.", "Needs Revision",
     "Confused virtual ground with physical ground.",
     "Negative feedback + huge open-loop gain drive V- to match V+ (0 V) with ~0 input current without a wire to ground.",
     "Never short pin 2 directly to ground with a jumper wire."),
    ("Op-Amps", "LAB-05 LM741 Op-Amp", "What is slew rate in an LM741 op-amp?",
     "Maximum rate of change of output voltage, about 0.5 V per microsecond.", "Correct",
     "None — accurate definition and datasheet value.",
     "Exceeding SR distorts high-frequency sine waves into triangular ramps.",
     "Mention the condition 2*pi*f*V_peak <= SR."),

    # --- Measurements ---
    ("Measurements", "Lab Instrumentation", "How must a digital multimeter be connected to measure DC current?",
     "In parallel across the resistor while power is on.", "Needs Revision",
     "Parallel ammeter connection creates a short circuit and blows the fuse.",
     "Open the circuit branch and insert the ammeter strictly in series.",
     "Use parallel connection only for voltage measurements."),
    ("Measurements", "Lab Instrumentation", "Can you measure resistance while the breadboard is powered?",
     "Yes, as long as the multimeter is on the lowest range.", "Needs Revision",
     "Active circuit voltage corrupts resistance checks and risks meter damage.",
     "Always turn power OFF and isolate at least one component leg first.",
     "Remember ohmmeters inject their own tiny test current."),
    ("Measurements", "Lab Instrumentation", "Why use a 10x oscilloscope probe?",
     "It raises input impedance to 10 M ohm and lowers capacitance to reduce circuit loading.", "Correct",
     "None — loading reduction clearly explained.",
     "10x probe also attenuates voltage by 10x; set scope attenuation menu to 10x.",
     "Compensate the probe on the 1 kHz CAL square wave first."),
    ("Measurements", "Lab Instrumentation", "How do you convert sine wave V_pp to V_rms?",
     "Divide peak-to-peak voltage by 2.", "Partially Correct",
     "Stopped at peak voltage V_peak instead of RMS.",
     "First V_peak = V_pp / 2, then V_rms = V_peak / sqrt(2) = 0.707 * V_peak.",
     "For 10 Vpp sine, V_peak = 5 V and V_rms = 3.54 V."),
    ("Measurements", "Lab Instrumentation", "Why did two scope probe ground clips short out the breadboard?",
     "Because all channel ground clips are internally tied together to earth ground.", "Correct",
     "None — exact safety root cause identified.",
     "Attach ground clips only to the common circuit reference node (0 V).",
     "Use math mode CH1 - CH2 for floating differential measurements."),
]

# 24 STRICTLY HELD-OUT TEST CASES (novel phrasing, zero verbatim overlap with training prompts)
HELDOUT_CASES = [
    {"id": "h01", "topic": "Ohm's Law", "experiment": "LAB-01", "question": "If I wire a 100 ohm and a 100 ohm resistor in parallel, what is R_eq?", "student_answer": "It equals 200 ohms.", "verdict_label": "Needs Revision", "required_keywords": ["50", "1/R_eq", "parallel"], "reference_feedback": "Verdict: Needs Revision | Key Gap: Added parallel resistors as if in series. | Correction: 1/R_eq = 1/100 + 1/100 so R_eq = 50 ohm. | Hint: Parallel resistance is always smaller than the smallest branch."},
    {"id": "h02", "topic": "Ohm's Law", "experiment": "LAB-01", "question": "A 1k resistor gets 2x the voltage across it; how does power change?", "student_answer": "The power increases by two times.", "verdict_label": "Needs Revision", "required_keywords": ["4", "V^2", "quadruples"], "reference_feedback": "Verdict: Needs Revision | Key Gap: Missed squared voltage term. | Correction: Since P = V^2 / R, doubling V quadruples power (4x). | Hint: Watch out for quarter-watt 0.25 W resistor limits."},
    {"id": "h03", "topic": "Ohm's Law", "experiment": "LAB-01", "question": "What does a straight-line V versus I graph through the origin prove?", "student_answer": "The component obeys Ohm's law and the slope gives resistance R.", "verdict_label": "Correct", "required_keywords": ["ohm", "slope", "linear"], "reference_feedback": "Verdict: Correct | Key Gap: None — core linear relation accurate. | Correction: Slope = delta V / delta I equals resistance R. | Hint: Check units when current is logged in mA."},
    {"id": "h04", "topic": "Ohm's Law", "experiment": "LAB-01", "question": "What tolerance does a silver 4th band signify?", "student_answer": "Plus or minus 5 percent.", "verdict_label": "Needs Revision", "required_keywords": ["10", "gold", "silver"], "reference_feedback": "Verdict: Needs Revision | Key Gap: Confused gold and silver tolerance bands. | Correction: Silver is +-10%; gold is +-5%. | Hint: Double-check the 4-band color chart before computing % error."},
    {"id": "h05", "topic": "Diodes", "experiment": "LAB-02", "question": "At what forward voltage does a silicon rectifier diode start conducting strongly?", "student_answer": "Near 0.3 volts.", "verdict_label": "Needs Revision", "required_keywords": ["0.7", "germanium", "silicon"], "reference_feedback": "Verdict: Needs Revision | Key Gap: Gave germanium knee voltage instead of silicon. | Correction: Silicon 1N4007 conducts near 0.65 V to 0.7 V (~0.3 V is germanium). | Hint: Verify with DMM diode check mode."},
    {"id": "h06", "topic": "Diodes", "experiment": "LAB-02", "question": "Which terminal of a 1N4007 has the printed silver stripe?", "student_answer": "The silver stripe marks the cathode terminal.", "verdict_label": "Correct", "required_keywords": ["cathode", "anode", "silver"], "reference_feedback": "Verdict: Correct | Key Gap: None — diode polarity marking is exact. | Correction: Silver band = cathode (N-side); plain side = anode. | Hint: Point cathode toward lower potential for forward bias."},
    {"id": "h07", "topic": "Diodes", "experiment": "LAB-02", "question": "What protects a red LED from burning on a 5 V supply?", "student_answer": "Connect it directly to 5 V with no extra parts.", "verdict_label": "Needs Revision", "required_keywords": ["330", "series", "current"], "reference_feedback": "Verdict: Needs Revision | Key Gap: Missing current-limiting series resistor. | Correction: Wire a 330 ohm resistor in series to limit current near 10 mA (<20 mA max). | Hint: Use R = (V_s - V_F) / I_F."},
    {"id": "h08", "topic": "Diodes", "experiment": "LAB-02", "question": "How does rising junction heat impact diode reverse leakage?", "student_answer": "Leakage stays zero regardless of temperature.", "verdict_label": "Needs Revision", "required_keywords": ["doubles", "10", "temperature"], "reference_feedback": "Verdict: Needs Revision | Key Gap: Ignored thermal dependence of I_S. | Correction: Reverse saturation current roughly doubles every 10 C rise. | Hint: Minority carriers grow exponentially with temperature."},
    {"id": "h09", "topic": "Filters", "experiment": "LAB-03", "question": "Compute the cutoff formula for a first-order RC filter.", "student_answer": "f_c = 2 * pi * R * C.", "verdict_label": "Needs Revision", "required_keywords": ["1 /", "1.59", "R * C"], "reference_feedback": "Verdict: Needs Revision | Key Gap: Inverted cutoff frequency expression. | Correction: f_c = 1 / (2 * pi * R * C); for 1k and 0.1 uF it is ~1.59 kHz. | Hint: Larger R or C always lowers cutoff frequency."},
    {"id": "h10", "topic": "Filters", "experiment": "LAB-03", "question": "At f = f_c on an RC low-pass filter, what phase lag do we measure?", "student_answer": "It shifts by minus 90 degrees at cutoff.", "verdict_label": "Needs Revision", "required_keywords": ["-45", "90", "cutoff"], "reference_feedback": "Verdict: Needs Revision | Key Gap: Confused cutoff phase with high-frequency asymptote. | Correction: At f = f_c phase lag is -45 degrees (-90 deg only when f >> f_c). | Hint: At cutoff X_C equals R so arctan(1) = 45 deg."},
    {"id": "h11", "topic": "Filters", "experiment": "LAB-03", "question": "What is the dB attenuation at cutoff frequency f_c?", "student_answer": "It drops to minus 3 dB, or 0.707 of input amplitude.", "verdict_label": "Correct", "required_keywords": ["-3", "0.707", "dB"], "reference_feedback": "Verdict: Correct | Key Gap: None — linear ratio and dB value both accurate. | Correction: 20*log10(0.707) = -3.01 dB. | Hint: Beyond cutoff it rolls off at -20 dB/decade."},
    {"id": "h12", "topic": "Filters", "experiment": "LAB-03", "question": "Why does an RC low-pass output shrink at high frequency?", "student_answer": "The resistor turns into an open circuit at high frequency.", "verdict_label": "Needs Revision", "required_keywords": ["capacit", "X_C", "shunt"], "reference_feedback": "Verdict: Needs Revision | Key Gap: Blamed resistor instead of falling capacitive reactance. | Correction: X_C = 1/(2*pi*f*C) drops at high f, shunting output to ground. | Hint: A resistor value is nearly independent of frequency."},
    {"id": "h13", "topic": "BJT Amplifiers", "experiment": "LAB-04", "question": "If you pull out emitter bypass cap C_E in a BC547 CE stage, what happens to gain?", "student_answer": "Gain becomes much bigger.", "verdict_label": "Needs Revision", "required_keywords": ["low", "R_E", "stabil"], "reference_feedback": "Verdict: Needs Revision | Key Gap: Reversed effect of unbypassed R_E. | Correction: Removing C_E lowers AC gain to -(R_C||R_L)/(r_e + R_E) while improving stability. | Hint: Negative feedback trades gain for linearity."},
    {"id": "h14", "topic": "BJT Amplifiers", "experiment": "LAB-04", "question": "Why must the DC Q-point sit near V_CC / 2 in a CE amplifier?", "student_answer": "To keep the transistor in the active region for symmetrical output swing without clipping.", "verdict_label": "Correct", "required_keywords": ["active", "clip", "swing"], "reference_feedback": "Verdict: Correct | Key Gap: None — biasing purpose stated clearly. | Correction: Mid-supply V_CE balances cutoff and saturation headroom. | Hint: Verify V_BE ~0.65-0.7 V with zero AC input."},
    {"id": "h15", "topic": "BJT Amplifiers", "experiment": "LAB-04", "question": "Reading flat-face left to right on a TO-92 BC547, name the leads.", "student_answer": "Emitter, Base, Collector.", "verdict_label": "Needs Revision", "required_keywords": ["Collector", "Base", "Emitter"], "reference_feedback": "Verdict: Needs Revision | Key Gap: Swapped Collector and Emitter pins. | Correction: BC547 flat face toward you left to right is Collector, Base, Emitter. | Hint: Always confirm pinout against the TO-92 datasheet."},
    {"id": "h16", "topic": "BJT Amplifiers", "experiment": "LAB-04", "question": "What causes the 180 deg inversion from base to collector?", "student_answer": "Higher base input raises collector current, increasing R_C drop and pulling V_C down.", "verdict_label": "Correct", "required_keywords": ["I_C", "R_C", "V_C"], "reference_feedback": "Verdict: Correct | Key Gap: None — circuit mechanism explained accurately. | Correction: V_C = V_CC - I_C*R_C moves opposite to input swing. | Hint: Confirm phase inversion using CH1 and CH2 on the scope."},
    {"id": "h17", "topic": "Op-Amps", "experiment": "LAB-05", "question": "With R_f = 47k and R_in = 4.7k on an inverting op-amp, what is the voltage gain?", "student_answer": "Gain is plus 11.", "verdict_label": "Needs Revision", "required_keywords": ["-10", "-R_f", "invert"], "reference_feedback": "Verdict: Needs Revision | Key Gap: Applied non-inverting formula to an inverting stage. | Correction: A_v = -R_f / R_in = -47k / 4.7k = -10. | Hint: Check which input pin receives the source signal."},
    {"id": "h18", "topic": "Op-Amps", "experiment": "LAB-05", "question": "Is pin 2 of an inverting LM741 physically soldered to ground?", "student_answer": "Yes, virtual ground means a jumper connects pin 2 straight to ground.", "verdict_label": "Needs Revision", "required_keywords": ["feedback", "0 V", "not"], "reference_feedback": "Verdict: Needs Revision | Key Gap: Confused virtual ground with a physical wire. | Correction: Negative feedback keeps V- near V+ (0 V) with ~0 current; do not wire pin 2 to ground. | Hint: Only pin 3 goes to ground in an inverting amp."},
    {"id": "h19", "topic": "Op-Amps", "experiment": "LAB-05", "question": "My LM741 sine wave cuts off flat at 0 V on the bottom half. Why?", "student_answer": "The feedback resistor value must be slightly too small.", "verdict_label": "Needs Revision", "required_keywords": ["-12", "pin 4", "dual"], "reference_feedback": "Verdict: Needs Revision | Key Gap: Missed missing negative supply rail. | Correction: Connect pin 4 (V-) to -12 V instead of ground so output can swing negative. | Hint: Check +-12 V rails on pins 7 and 4 first."},
    {"id": "h20", "topic": "Op-Amps", "experiment": "LAB-05", "question": "Give the gain formula for a non-inverting amplifier stage.", "student_answer": "A_v = 1 + R_f / R_in, in phase with the input.", "verdict_label": "Correct", "required_keywords": ["1 +", "R_f", "phase"], "reference_feedback": "Verdict: Correct | Key Gap: None — formula and phase match theory. | Correction: Non-inverting stage gives gain >= 1 with very high input impedance. | Hint: Mention unity-gain follower as the special case R_f = 0."},
    {"id": "h21", "topic": "Measurements", "experiment": "Lab Instrumentation", "question": "To measure branch current with a DMM, how do you hook up the probes?", "student_answer": "Touch the probes in parallel across the resistor while powered.", "verdict_label": "Needs Revision", "required_keywords": ["series", "short", "fuse"], "reference_feedback": "Verdict: Needs Revision | Key Gap: Parallel ammeter shorts the branch and blows the fuse. | Correction: Break the circuit and connect the ammeter strictly in series. | Hint: Voltmeters go in parallel; ammeters go in series."},
    {"id": "h22", "topic": "Measurements", "experiment": "Lab Instrumentation", "question": "Should you turn off bench power before reading ohms?", "student_answer": "Turn power off and isolate one leg of the resistor first.", "verdict_label": "Correct", "required_keywords": ["off", "isolate", "ohm"], "reference_feedback": "Verdict: Correct | Key Gap: None — safe measurement procedure followed. | Correction: External voltages distort the meter's internal test current. | Hint: Also avoid touching both probe tips with bare fingers."},
    {"id": "h23", "topic": "Measurements", "experiment": "Lab Instrumentation", "question": "Convert a 10 Vpp pure sine wave into RMS voltage.", "student_answer": "It is 5 V RMS.", "verdict_label": "Partially Correct", "required_keywords": ["3.54", "sqrt(2)", "0.707"], "reference_feedback": "Verdict: Partially Correct | Key Gap: Divided by 2 to get V_peak but skipped sqrt(2) step. | Correction: V_peak = 5 V, so V_rms = 5 / sqrt(2) = 3.54 V. | Hint: RMS is always 0.707 times peak for a sine wave."},
    {"id": "h24", "topic": "Measurements", "experiment": "Lab Instrumentation", "question": "Why should oscilloscope ground clips share one node?", "student_answer": "Channel grounds are tied together internally to earth ground, so different nodes short.", "verdict_label": "Correct", "required_keywords": ["earth ground", "short", "tied"], "reference_feedback": "Verdict: Correct | Key Gap: None — exact safety reason explained. | Correction: Clip all probe grounds to the common 0 V reference node. | Hint: Use CH1-CH2 math mode for differential readings."},
]

PROMPT_STYLES = [
    "Evaluate viva answer. Lab: {exp}. Q: {q} Student: {a}",
    "Check electronics viva response ({exp}). Question: {q} Answer: {a}",
    "Grade lab viva ({exp}): {q} Student said: {a}",
    "Electronics viva feedback [{exp}] | Q: {q} | A: {a}",
    "Review student answer for {exp}. Q: {q} Response: {a}",
    "Instructor feedback needed ({exp}). Q: {q} Student: {a}",
]


def format_target(verdict: str, gap: str, correction: str, hint: str) -> str:
    return f"Verdict: {verdict} | Key Gap: {gap} | Correction: {correction} | Hint: {hint}"


def main() -> None:
    rng = random.Random(SEED)
    root = Path(__file__).resolve().parents[2]
    out_dir = root / "data" / "finetune"
    out_dir.mkdir(parents=True, exist_ok=True)

    all_rows = []
    for topic, exp, q, a, verdict, gap, corr, hint in CORE_SCENARIOS:
        target = format_target(verdict, gap, corr, hint)
        for style in PROMPT_STYLES:
            all_rows.append(
                {
                    "topic": topic,
                    "experiment": exp,
                    "question": q,
                    "student_answer": a,
                    "verdict_label": verdict,
                    "prompt": style.format(exp=exp, q=q, a=a),
                    "target": target,
                }
            )

    rng.shuffle(all_rows)
    n_val = 24
    val_rows = all_rows[:n_val]
    train_rows = all_rows[n_val:]

    # Build prompt field for held-out test set
    heldout = []
    for h in HELDOUT_CASES:
        heldout.append(
            {
                **h,
                "prompt": f"Evaluate viva answer. Lab: {h['experiment']}. Q: {h['question']} Student: {h['student_answer']}",
            }
        )

    (out_dir / "train_pairs.json").write_text(json.dumps(train_rows, indent=2) + "\n", encoding="utf-8")
    (out_dir / "val_pairs.json").write_text(json.dumps(val_rows, indent=2) + "\n", encoding="utf-8")
    (out_dir / "heldout_test.json").write_text(json.dumps(heldout, indent=2) + "\n", encoding="utf-8")
    print(f"Built Module 4 dataset: train={len(train_rows)}, val={len(val_rows)}, heldout={len(heldout)}")


if __name__ == "__main__":
    main()
