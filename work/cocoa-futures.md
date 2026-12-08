---
layout: case-study
title: "Comparing three models for cocoa price forecasts"
description: "A comparison of ARIMA-GARCH, ETS, and VARX forecasts, with attention to the information each model uses."
project_slug: cocoa-futures
permalink: /work/cocoa-futures/
---

I compared ARIMA-GARCH, exponential smoothing, and VARX models on historical cocoa prices. The project asked whether a model using related economic series could improve on models using cocoa's own history.

## Compare different assumptions

ARIMA-GARCH models price changes and changing volatility. Exponential smoothing uses the price series' level and trend. VARX adds relationships with other series, including coffee prices, consumer price indices, and exchange rates.

The [model script](https://github.com/isaachuahy/STA457_Project/blob/main/Models.R) fits the univariate models and computes mean absolute error and root mean squared error on held-out observations. These metrics describe typical error and give larger misses more weight, respectively.

The [VARX script](https://github.com/isaachuahy/STA457_Project/blob/main/VARX/VARX.R#L612-L721) compares several lag lengths. One evaluation trains on September 2014 through August 2024 and forecasts September 2024 through February 2025. It converts forecasts of price changes back to price levels before calculating errors.

## The forecast depends on its inputs

The VARX evaluation supplies observed consumer price indices and exchange rates from the forecast period. Its result is conditional on having those values. An advance forecast would need forecasts or assumptions for those inputs too.

## Read the result cautiously

The [project README](https://github.com/isaachuahy/STA457_Project/blob/main/README.md#methodology--models) reports VARX as the strongest model in the comparison. Its VARX error row lists a root mean squared error below the mean absolute error. Those values cannot describe the same set of errors, so I do not use the table to claim a numerical improvement here.

The scripts preserve the fitting and evaluation steps for inspection. A fresh comparison would need consistent holdout periods, checked error calculations, and an explicit policy for future economic inputs before I would treat the reported ranking as a forecast I could rely on.
