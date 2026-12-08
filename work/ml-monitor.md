---
layout: case-study
title: "Monitoring data drift and prediction quality"
description: "A monitoring project that separates changes in input data from measured prediction performance."
project_slug: ml-monitor
permalink: /work/ml-monitor/
---

A model can keep returning predictions while its inputs change. I built this project to inspect those changes and track prediction performance separately.

## Two different questions

The FastAPI service records predictions in PostgreSQL. An evaluation worker computes metrics, and a Streamlit dashboard displays them. The [repository overview](https://github.com/isaachuahy/ml-monitor/blob/main/README.md#architecture) describes that split.

The drift check asks whether recent inputs resemble a reference sample. The performance check asks whether predictions match known outcomes. Those questions need different evidence. A change in inputs can justify investigation before labels arrive, but it does not by itself show that predictions got worse.

## Drift without outcome labels

The [drift evaluator](https://github.com/isaachuahy/ml-monitor/blob/main/eval/drift.py) applies a two-sample Kolmogorov-Smirnov test to the income feature. It compares recent prediction inputs with a reference sample, saves the p-value, and sends a Discord alert when the p-value falls below 0.05.

The default reference sample contains synthetic incomes.

The repository also includes a [replay verifier](https://github.com/isaachuahy/ml-monitor/blob/main/replay/scenario.py). It trains a seeded model, submits a baseline batch and a batch with shifted incomes, and checks saved predictions against API responses. It then runs the drift evaluator against the fixed training sample. This makes the input shift reproducible. It does not evaluate prediction accuracy.

## Performance needs known outcomes

The [performance evaluator](https://github.com/isaachuahy/ml-monitor/blob/main/eval/compute_metrics.py) joins predictions to outcome labels by request ID. It computes accuracy and F1 over the last seven days and saves those metrics separately from drift.

The demo's [label generator](https://github.com/isaachuahy/ml-monitor/blob/main/eval/simulate_ground_truth.py) simulates outcomes. Its metrics demonstrate the monitoring workflow. They are not evidence of performance on real applicants.
