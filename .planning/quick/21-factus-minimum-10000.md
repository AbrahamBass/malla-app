# Quick 21: Factus minimum charge is 10.000 in practice

The real Factus response (422 on POST /v1/collections, from the new logs) was "El campo amount debe ser al menos 10000.", so the sandbox enforces 10.000 although the public docs say 1.000. Quick 20 was reverted: default `Factus:MinimumCharge` is 10.000 again (API and web). If Factus changes it, set `Factus:MinimumCharge` without touching code.
Status: done. Confirmed by the Factus sandbox answer, not by the docs.
