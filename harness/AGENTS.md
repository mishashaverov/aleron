# Design-to-Code Harness

## Scope

This directory contains a reusable, project-independent verification harness. It does not replace the installed Skills:

- `designer-to-code-translator` owns the implementation brief and acceptance criteria.
- `figma-design-to-code` owns Figma context, screenshots, and design-to-code constraints.
- `image-to-code` owns screenshot/prototype implementation workflow.
- `design-qa` owns the final QA judgment and issue prioritization.

The harness supplies executable evidence and orchestration around those Skills.

## Rules

- Keep project-specific inputs in the consuming project, not in this harness.
- Use JSON specs and manifests as the stable interchange format.
- Preserve original downloaded assets under `raw/`; write optimized derivatives separately.
- Never silently substitute missing Figma assets.
- Pixel Diff and Geometry Diff are evidence; they do not override the `design-qa` verdict.
- Correction Loop may run only an explicit user/project-provided correction command.
- Do not mutate source code during QA unless `correctionCommand` is configured.
- Keep CLI output machine-readable with `--json` where supported.
- Add tests for every new parser, diff, asset, or runner behavior.

## Required verification

Before handing off changes to this harness, run:

```bash
npm run lint
npm test
npm run doctor
```

Browser capture is external. Test missing evidence and comparison behavior without installing a browser.
