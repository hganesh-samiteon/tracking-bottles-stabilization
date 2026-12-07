# Known Issues

- ASSET-BUG-001: Modified or cleared date inputs may submit previously populated date values under tested conditions. Confirmed by existing date tests.
- ASSET-BUG-002: The Pallet Template Name label is incorrect in Single Cylinder template creation mode. Observed.
- ASSET-OBS-001: Product Code displayed in the UI differs from the creation API payload. API contract confirmation pending.
- ASSET-OBS-002: Mandatory-field validation prevents submission, but validation feedback was not detected in tested scenarios.
- ASSET-OBS-003: Automatic Retest Date population requires business-rule clarification.

Test locations:

- [Single Cylinder tests](../tests/assets/single-cylinder/)
- [Template integration tests](../tests/assets/single-cylinder/template-integration/)
