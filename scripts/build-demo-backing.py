#!/usr/bin/env python3
"""Transcribe the catalog's supplied MusicXML lead sheets for source-locked playback.

The source melody, chord symbols (including slash bass), durations and rests
remain authoritative. No missing melody or harmony is filled in.
"""
import json
import hashlib
import xml.etree.ElementTree as ET
from fractions import Fraction
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "public" / "data"
STEP = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
# Ordinary written chord tones in close position; preserve written sevenths.
INTERVALS = {
    "major": [0, 4, 7],
    "minor": [0, 3, 7],
    "dominant": [0, 4, 7, 10],
    "minor-seventh": [0, 3, 7, 10],
    "augmented": [0, 4, 8],
    "diminished": [0, 3, 6],
    "diminished-seventh": [0, 3, 6, 9],
}


def scalar(el, path, default=0):
    return int(el.findtext(path, str(default)))


def pitch(el):
    return (scalar(el, "octave") + 1) * 12 + STEP[el.findtext("step")] + scalar(el, "alter")


def pc(el, stem):
    return (STEP[el.findtext(stem + "-step")] + scalar(el, stem + "-alter")) % 12


def number(x):
    return int(x) if x.denominator == 1 else float(x)


def parse_score(file):
    raw = file.read_bytes()
    root = ET.fromstring(raw)
    parts = root.findall("part")
    if len(parts) != 1:
        raise ValueError(f"{file}: expected a single supplied melody part")
    division = 1
    time = Fraction(0)
    notes = []
    harmonies = []
    starts = []
    tied = {}
    for measure in parts[0].findall("measure"):
        starts.append(time)
        pos = time
        for child in measure:
            if child.tag == "attributes":
                division = scalar(child, "divisions", division)
            elif child.tag == "note":
                if child.find("chord") is not None or child.find("grace") is not None:
                    raise ValueError(f"{file}: unsupported simultaneous or grace note")
                duration = Fraction(scalar(child, "duration"), division)
                p = child.find("pitch")
                if duration > 0 and p is not None:
                    midi = pitch(p)
                    types = {tie.get("type") for tie in child.findall("tie")}
                    if "stop" in types:
                        previous = tied.pop(midi, None)
                        if previous is None or previous[1] != pos:
                            raise ValueError(f"{file}: noncontiguous or unmatched tie at {pos}")
                        previous[1] = pos + duration
                        event = previous
                    else:
                        event = [pos, pos + duration, midi]
                        notes.append(event)
                    if "start" in types:
                        if midi in tied:
                            raise ValueError(f"{file}: overlapping tie at {pos}")
                        tied[midi] = event
                elif duration > 0 and child.find("rest") is None:
                    raise ValueError(f"{file}: unsupported unpitched note")
                pos += duration
            elif child.tag == "harmony":
                r = child.find("root")
                kind = child.findtext("kind")
                if kind not in INTERVALS or r is None or child.find("degree") is not None:
                    raise ValueError(f"{file}: unsupported chord type {kind}")
                root_pc = pc(r, "root")
                bass = child.find("bass")
                bass_pc = pc(bass, "bass") if bass is not None else root_pc
                harmonies.append((pos + Fraction(scalar(child,"offset"), division), root_pc, kind, bass_pc))
            elif child.tag in ("backup", "forward"):
                raise ValueError(f"{file}: unsupported polyphonic timing")
        time = pos
    if tied:
        raise ValueError(f"{file}: incomplete tie; not extending beyond the written duration")
    starts.append(time)
    chords = []
    bass = []
    for i, (start, root_pc, kind, bass_pc) in enumerate(harmonies):
        end = harmonies[i + 1][0] if i + 1 < len(harmonies) else time
        if start < 0 or start >= end or end > time:
            raise ValueError(f"{file}: invalid harmony interval at {start}")
        base = 48 + root_pc
        chords.extend([[start, end, base + interval] for interval in INTERVALS[kind]])
        bass.append([start, end, 36 + bass_pc])
    # No chord is extrapolated to a pickup before the first supplied harmony.
    def serialize(events):
        return [[number(start), number(end), midi] for start, end, midi in events]
    return {"sourceHash": hashlib.sha256(raw).hexdigest(),
            "duration": number(time), "measureStarts": [number(x) for x in starts],
            "tracks": {"melody": serialize(notes), "chords": serialize(chords), "bass": serialize(bass)}}


def main():
    files = sorted(DATA.glob("*.musicxml"))
    if not files:
        raise ValueError("No supplied MusicXML files")
    scores = {file.name: parse_score(file) for file in files}
    (DATA / "backing" / "scores.js").write_text(
        "/* Generated exclusively from the supplied catalog MusicXML files. */\nwindow.BackingScores="
        + json.dumps(scores, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(f"Transcribed {len(scores)} supplied scores.")


if __name__ == "__main__":
    main()
