# TrustGuard research edition

[Open the synthetic case lab](https://nareshkumar-07.github.io/trustguard/) · [Back to the repository](https://github.com/Nareshkumar-07/trustguard)

**For fictional scenarios only.** This is an educational prototype. It has no emergency dispatch, clinician notification, validated diagnosis, prescribing or autonomous care. Never enter patient data. Neither the browser nor the example API provides clinical security or regulatory assurance.

## What to demonstrate

1. Run **Chest pressure**. Compare the red-flag rule with the independent text vote. Inspect each trigger under **Evidence**.
2. Change **Safety test** to **Unknown citation**. The draft is blocked. The critical alert remains active. Approval and modification disappear. Change to **Model offline** and rerun to show rule continuity.
3. Try **Allergy conflict**. A comma-separated, exact medication and allergy match blocks sign-off. Synonyms, dose strings, interactions and broader contraindications are outside this check.
4. Run **Routine example**, then compare oxygen values under **What if**. An alternative of 89 crosses the experimental threshold. The saved run stays untouched.
5. Review the case using all three checks and a reason. Export the audit trail and verify the local chain. Changing fields requires a new run. Requesting information closes this review event, and the new information goes in a fresh run.
6. Compare the two policies in **Evaluation lab**. Open any row for replay. **Evidence library** lists the local references and the 24 original knowledge topics.

## Research contribution

The testable hypothesis is that independent suppression and escalation reduce lost critical alerts under model faults. A single outcome such as "blocked" can hide an outstanding escalation. In the browser, a separate alert bit survives an unavailable text model, invalid citation, rejected proposal, incomplete history or attempted downgrade. This is a prototype design contribution. No claim of first publication is made.

Each simulation carries a rule version, structured facts, a source or explicit study-rule label, a review state and a hash-linked event record. Replay changes one input without mutating the record. The critic checks vote disagreement. Every approval needs manual reconciliation. Model-offline and unsafe-output options inject test failures. No remote model runs on the public page.

The text classifier in [engine.js](docs/engine.js) fits a multinomial naive Bayes model to small synthetic phrase lists using equal class priors and add-one smoothing. It abstains with no vocabulary overlap. Independent rules pick the highest applicable study tier. The model cannot lower it. Unrecognized, negated or incomplete cases have no releasable draft. The support score starts at verified registry coverage minus five, with penalties for missing inputs, disagreement, negation or model abstention. It is a heuristic. The linked references explain specific warning signs. They do not certify the simulation thresholds, urgency mappings or overall output. The registry checks local provenance without checking remote content at runtime.

## Evaluation protocol

The browser fixtures adapt 32 scenarios from [test_cases.py](backend/evaluation/test_cases.py). They were visible during implementation. Report results as regression checks only. Compare tier labels before the gate and report holds separately. The loss counts 10 per missed tier for an Immediate target, 4 for other downward errors, 1 for each upward error and 2 per abstention. These are illustrative project weights. Sex-label swaps test direct invariance while keeping all other inputs fixed. They cannot establish subgroup fairness. Use the raw CSV for case-level errors. The Python benchmark is an independent implementation with different inputs and scores.

A stronger study would use untouched clinician-labelled cases, blinded adjudication of ambiguous cases, comparison against a rules-only arm, deliberate evidence corruption, and stratification by age, language, missingness and severity. Measure lost alerts during faults, unsafe-release rate, appropriate abstention, human override quality, time to review and uncertainty intervals. No such study has been performed.

## Two run modes

| Feature | Browser research lab | Local FastAPI and React |
| --- | --- | --- |
| Execution | Static files under docs, no data API | Python agents with SQLite and a Vite UI |
| Reasoning | Small classifier, deterministic rules, critic and safety gate | Rule engine, topic retrieval and optional OpenAI enrichment |
| Human verification | Simulated checklist and decisions | Demo roles and review API with version check from the dashboard |
| History | Local browser storage, JSON/CSV and print | SQLite audit and feedback, PDF, JSON/CSV and WebSocket updates |
| Evaluation | Fault injection, paired label checks and counterfactual replay | Existing 32-case backend benchmark |

The same browser lab is mounted at /lab/ on FastAPI. Its local records stay separate from the API. Clearing browser data removes them. SHA-256 linking detects inconsistent edits but cannot protect against total replacement, truncation or a user recomputing the chain. The local service uses demo credentials and open read routes. Keep it on loopback. If an OpenAI key is configured, the local service can send synthetic input to OpenAI. The hosted page includes no credentials or patient database.

## Reproduce the checks

From the repository root, use Python 3.12 and Node 22 or newer.

```sh
node --test tests/lab.test.js
python -m pip install -r backend/requirements.txt
python -m pytest -q backend/tests
npm ci --prefix frontend
npm run build --prefix frontend
```

## Reference scope

- [WHO Interagency Integrated Triage Tool](https://www.who.int/tools/triage) gives background on acuity prioritization. The study's four tiers are project labels.
- [NICE CG95](https://www.nice.org.uk/guidance/cg95/chapter/recommendations) covers recent chest pain.
- [NHS stroke](https://www.nhs.uk/conditions/stroke/symptoms/) and [breathing difficulty](https://www.nhs.uk/symptoms/shortness-of-breath/) inform warning sign examples.
- [NICE NG143](https://www.nice.org.uk/guidance/ng143/chapter/recommendations) covers fever in young children.
- [NICE NG232](https://www.nice.org.uk/guidance/ng232/chapter/recommendations) discusses head injury and anticoagulation.
- [NICE CG183](https://www.nice.org.uk/guidance/cg183/chapter/recommendations) covers drug allergy documentation.
