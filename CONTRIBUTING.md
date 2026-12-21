# Contributing

Create a focused branch and pull request. Explain the problem, resulting behavior, validation, and any schema or deployment impact. Keep unrelated formatting and generated files out of changes.

Run all README validation commands before requesting review. Add meaningful coverage for business rules, evidence validation, permission boundaries, retries, and transaction behavior when those change.

Preserve these invariants:

- Project membership and permissions are backend-authoritative.
- Extracted events remain pending until an authorized person verifies them.
- Source quotes are exact evidence; unknown dates are not inferred.
- Existing verified actuals cannot be silently overwritten.
- Secrets stay server-side; hosted test data is not modified without authorization.

Add database changes as ordered migrations; do not rewrite applied migrations. Document API, environment, or operational changes in the maintained guides. Historical project notes belong outside the published source tree; Git history preserves prior checkpoints.

No contributor license agreement or open-source license is currently specified. Discuss substantial contributions and reuse with the repository owner.
