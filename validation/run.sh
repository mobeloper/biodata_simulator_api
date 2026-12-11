#!/usr/bin/env bash
# Validates generated FHIR and HL7 v2 output with external, authoritative tools.
#   FHIR:  the official HL7 FHIR Validator (validator_cli.jar, FHIR R4 4.0.1)
#   HL7v2: HAPI (the reference open-source HL7 v2 library), v2.5.1 model + default validation rules
# Each validator is also run on known-bad inputs (validation/negative/) and must REJECT them; otherwise the run fails,
# because a validator that accepts everything proves nothing.
#
# Usage: validation/run.sh [fhir|hl7|all]      Needs: node, java 17+ (and mvn for hl7). Downloads the FHIR validator
#                                              (about 195 MB) once into validation/.cache, verified against a pinned SHA-256.
# Env:   FHIR_TX=n/a (default: no terminology server) or e.g. https://tx.fhir.org/r4 to also check LOINC/SNOMED/ICD codes
set -uo pipefail
cd "$(dirname "$0")/.."

FHIR_VALIDATOR_VERSION=7.0.6
FHIR_VALIDATOR_SHA256=2686590539f0b3ba7683149b25d78249f6886c04e2c326e884c5049d8947df89
FHIR_VERSION=4.0.1
OUT="${VALIDATION_OUT:-validation/.out}"
CACHE="${VALIDATION_CACHE:-validation/.cache}"
FHIR_TX="${FHIR_TX:-n/a}"
MODE="${1:-all}"
STATUS=0

need() { command -v "$1" >/dev/null 2>&1 || { echo "error: '$1' is required but not installed" >&2; exit 2; }; }
sha256() { if command -v sha256sum >/dev/null 2>&1; then sha256sum "$1" | cut -d' ' -f1; else shasum -a 256 "$1" | cut -d' ' -f1; fi; }

generate() {
  need node
  node validation/generate-samples.js "$OUT" || exit 2
}

validate_fhir() {
  need java; need curl
  local jar="$CACHE/validator_cli-$FHIR_VALIDATOR_VERSION.jar"
  if [ ! -f "$jar" ]; then
    mkdir -p "$CACHE"
    echo "== downloading FHIR validator $FHIR_VALIDATOR_VERSION"
    curl -fL --retry 3 -o "$jar.part" "https://github.com/hapifhir/org.hl7.fhir.core/releases/download/$FHIR_VALIDATOR_VERSION/validator_cli.jar" || exit 2
    mv "$jar.part" "$jar"
  fi
  local actual; actual="$(sha256 "$jar")"
  if [ "$actual" != "$FHIR_VALIDATOR_SHA256" ]; then
    echo "error: validator checksum mismatch (expected $FHIR_VALIDATOR_SHA256, got $actual); deleting the file" >&2
    rm -f "$jar"; exit 2
  fi

  echo; echo "== FHIR: generated output (FHIR R4 $FHIR_VERSION, terminology: $FHIR_TX)"
  java -Xmx3g -jar "$jar" "$OUT"/fhir/*.json -version "$FHIR_VERSION" -tx "$FHIR_TX" 2>&1 | tee "$OUT/fhir-report.txt"
  local rc=${PIPESTATUS[0]}
  if [ "$rc" -ne 0 ]; then echo "FAIL: the FHIR validator reported errors in generated output (exit $rc)"; STATUS=1; else echo "PASS: generated FHIR output has no validation errors"; fi

  echo; echo "== FHIR: negative controls (each must be rejected)"
  local f
  for f in validation/negative/fhir/*.json; do
    if java -Xmx2g -jar "$jar" "$f" -version "$FHIR_VERSION" -tx n/a >/dev/null 2>&1; then
      echo "FAIL: the validator ACCEPTED known-invalid $f, so it cannot be trusted"; STATUS=1
    else
      echo "ok   rejected $(basename "$f")"
    fi
  done
}

validate_hl7() {
  need java; need mvn
  echo; echo "== HL7 v2.5.1: generated output (HAPI)"
  mvn -B -ntp -q -f validation/hl7v2/pom.xml compile exec:java -Dexec.args="$OUT/hl7" 2>&1 | tee "$OUT/hl7-report.txt"
  if [ "${PIPESTATUS[0]}" -ne 0 ]; then echo "FAIL: HAPI rejected generated HL7 output"; STATUS=1; else echo "PASS: generated HL7 output parses and validates"; fi

  echo; echo "== HL7 v2: negative controls (each must be rejected)"
  mvn -B -ntp -q -f validation/hl7v2/pom.xml compile exec:java -Dexec.args="--expect-invalid validation/negative/hl7" 2>&1 | tee "$OUT/hl7-negative.txt"
  [ "${PIPESTATUS[0]}" -ne 0 ] && STATUS=1
}

mkdir -p "$OUT"
generate
case "$MODE" in
  fhir) validate_fhir ;;
  hl7)  validate_hl7 ;;
  all)  validate_fhir; validate_hl7 ;;
  *) echo "usage: $0 [fhir|hl7|all]" >&2; exit 2 ;;
esac
echo; [ "$STATUS" -eq 0 ] && echo "ALL VALIDATION CHECKS PASSED" || echo "VALIDATION FAILED"
exit "$STATUS"
