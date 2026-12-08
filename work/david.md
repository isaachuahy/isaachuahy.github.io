---
layout: case-study
title: "How David schedules calendar changes in Telegram"
description: "A personal planning assistant that proposes calendar changes in Telegram and waits for approval."
project_slug: david
permalink: /work/david/
---

I plan my week in Telegram. David brings my goals, planning notes, and Google Calendar into that conversation. When it suggests a calendar change, I decide whether to apply it.

## Planning needs context

My calendar records commitments, but it does not explain why they matter. My goals and notes hold that background. I built David to use both when I ask what to prioritize or how to arrange the week.

David reads persistent Markdown context alongside calendar events. After a working session, a synthesis step updates its planning memory. The [repository overview](https://github.com/isaachuahy/david/blob/main/README.md) describes the Telegram interface, session synthesis, and recurring reviews.

## Approval is a separate step

The model can discuss a plan, create a draft, revise a draft, or ask for clarification. A draft remains separate from an executable calendar change. David presents each proposed event with confirmation controls so I can accept it, reject it, or send feedback.

The application enforces that separation. The [confirmation handler](https://github.com/isaachuahy/david/blob/main/bot/handlers.py#L512-L541) checks that the proposal is active before creating and executing a calendar write. It marks the proposal accepted only after the calendar action succeeds. The [proposal revision code](https://github.com/isaachuahy/david/blob/main/bot/proposal_flow.py#L346-L379) retires the old confirmation message before requesting a revision, so an old button cannot approve a proposal while it is being changed.

## Reviews can survive interruption

A weekly review takes several conversations and decisions. David saves a source snapshot, the current review stage, and proposal state in SQLite. Its [architecture](https://github.com/isaachuahy/david/blob/main/ARCHITECTURE.md#3-sunday-review-workflow) describes how later stages use confirmed outputs and how a review resumes after a restart.
