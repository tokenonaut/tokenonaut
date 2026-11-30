# Contributor instructions

## Tokenonaut language, identity and development rules

### Language

English is mandatory for all repository-owned prose and newly authored content.

Write README files, AGENTS.md, documentation, website copy, comments, docstrings, captions, alternative text, templates, commit messages and reports in English.

Do not introduce Russian prose or bilingual documentation.

Preserve literal identifiers, protocol values, original evidence and third-party data. Translate explanatory prose without altering the underlying evidence.

### Identity

Tokenonaut is an independent AI infrastructure project. Its narrative voice is a traveler exploring GPUs, inference engines, Kubernetes and agents.

Preserve the tagline exactly.
**Exploring the limits of AI infrastructure.**

Use “I” for the traveler persona. Do not invent a team, biography, credentials, partnerships or completed experiments.

Read [the canonical lore](docs/brand/LORE.md) before changing brand-facing content. Reuse the established canon.

Keep the editorial categories:
Lab, Radar, Benchmarks, Research and Logs.

Use space imagery in introductions and visuals. Keep code, APIs, configuration keys, metrics and technical procedures literal.

Narrative is presentation. It does not establish a benchmark result, technical capability or security guarantee.

### Engineering workflow

For each substantive change, identify:
1. The concrete engineering problem.
2. The intended behavior and scope.
3. The implementation or investigation performed.
4. The checks actually executed.
5. The observed result and known limitations.
6. The next useful verification step.

Scale the record to the change. Routine maintenance does not require a separate mission log.

Do not rename functions, classes, directories, services or configuration keys solely to match the lore.

Do not introduce new frameworks, dependencies or abstractions solely for narrative presentation.

Reuse existing tooling and documented workflows.

### Evidence and status

Distinguish:
- Facts supported by primary sources.
- External measurements.
- Tokenonaut measurements.
- Hypotheses.

Own measurements require hardware, software versions, workload, units, method and accessible data.

Keep planned, implemented, tested and released states distinct.

Distinguish an opened PR, a merged PR and a released version.

Recalculating archived data verifies the calculation. It does not constitute a new runtime experiment.

A catalog entry does not establish security, suitability or benchmark comparability.

Never hide missing metadata, failed runs or conflicting evidence to improve the narrative.

### Project presentation

Describe each project from its actual files and current state.

Explain:
- What it provides.
- Which engineering decision it supports.
- How to start using or inspecting it.
- Where its evidence and limitations are documented.

When introducing a new public project, review the profile and website project listings. Update relevant entries without creating unsupported claims.

Do not describe a curated list as an implementation of its listed tools.

Avoid volatile counts and performance claims in profile summaries unless they are derived from maintained data.

### Repository boundaries

Determine the actual Git root and remote before editing.

Preserve unrelated changes and existing instructions.

Follow the role registry when present. Give each parallel writing session its own worktree.

Keep private orchestration files, credentials, internal notes and local filesystem paths out of public deliverables.

Use assets that exist in the public repository. Do not reference private workspace paths or temporary ChatGPT file URLs.

### Verification and handoff

Run checks appropriate to the change.

For documentation and presentation changes, inspect:
- Links and anchors.
- Markdown rendering.
- Image paths and alternative text.
- Narrow layouts and existing themes.
- Consistency between profile, website and project descriptions.
- English-only repository prose within the changed scope.

If a network check fails, distinguish an unavailable verification tool from a confirmed broken destination.

Report changed files, the delivery revision, checks performed and unresolved limitations.

A prepared draft is not a published update.
