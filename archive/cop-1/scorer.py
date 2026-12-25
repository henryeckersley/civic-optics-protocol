#!/usr/bin/env python3
"""COP-1 weighted score calculator.

Pure calculator only. An audit also requires inspection and evidence.
"""
from __future__ import annotations

import argparse
import json
import math

CRITERIA = ("Legibility", "Understandability", "Navigability", "Currency", "Actionability")
WEIGHTS = (0.20, 0.30, 0.20, 0.15, 0.15)


def compute_coi(scores: list[float] | tuple[float, ...]) -> float:
    """Return a score on 0–10, without formatting or rounding."""
    if len(scores) != len(CRITERIA):
        raise ValueError("Exactly five scores are required (L U N C A).")
    values = []
    for name, value in zip(CRITERIA, scores):
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            raise ValueError(f"{name} must be numeric.")
        if not math.isfinite(value) or not 0 <= value <= 10:
            raise ValueError(f"{name} must be finite and between 0 and 10.")
        values.append(float(value))
    return sum(w * v for w, v in zip(WEIGHTS, values))


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Compute the COP-1 weighted index.")
    parser.add_argument("scores", metavar="SCORE", nargs="*", type=float,
                        help="Five scores on 0–10, in L U N C A order.")
    parser.add_argument("--json", action="store_true", help="Print machine-readable output.")
    args = parser.parse_args(argv)
    if args.scores and len(args.scores) != 5:
        parser.error("provide all five scores or none for interactive entry")
    values = list(args.scores)
    if not values:
        for criterion in CRITERIA:
            while True:
                try:
                    entry = input(f"{criterion} (0–10): ")
                except EOFError:
                    parser.error("input ended before all scores were entered")
                try:
                    score = float(entry)
                    compute_coi([score] * 5)
                except ValueError:
                    print("Enter a finite number from 0 to 10.")
                    continue
                values.append(score)
                break
    try:
        result = compute_coi(values)
    except ValueError as error:
        parser.error(str(error))
    if args.json:
        print(json.dumps({"criteria": dict(zip(CRITERIA, values)),
                          "score_out_of_10": round(result, 3),
                          "score_out_of_100": round(result * 10, 1)}))
    else:
        print(f"COI: {result:.2f}/10 ({result * 10:.1f}/100)")
        print("A calculated index does not establish that the page has been reviewed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
