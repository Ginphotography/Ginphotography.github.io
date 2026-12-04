---
title: 我的文章标题
date: 2026-12-04
tags: [随笔]
---


A 14-year-old boy in Serbia built an interactive AI called “Lyra-326M” from scratch using just one 8GB RTX 3060 Ti at home and a mere 57kWh of electricity (about ¥1,800 in electricity costs).

Honestly, when I found this project (luka0x12) on GitHub, it completely shattered my assumption that only huge companies with massive funding and tens of thousands of GPUs could build an LLM.

This is neither fine-tuning an existing model nor a wrapper around an external API. From designing the Transformer architecture to building the data loader, training monitor, and terminal chat interface, he wrote everything himself, line by line, and trained it on 6.4 billion tokens over 180 hours.

No server cluster, no sponsors—just one old consumer GPU. Naturally, development was a string of failures. But far from hiding them, he has documented the nine fatal bugs he encountered in raw detail on GitHub as a “Failure Ledger.”

How the loss spiked to 35.2 during training, and when he despaired that everything had collapsed, it turned out to be a division bug in his custom UI.
How running the resume command rolled the training back 20,000 steps, wiping out 10 hours of computation in an instant.
How, at 1.5 billion tokens, it was “drunk” and confidently answered “The capital of France is Luxembourg” in fluent grammar.

Even so, he didn’t give up. Working within the extreme constraint of 8GB, he systematically eliminated memory conflicts and training loop issues one by one, completing a model capable of coherent responses. Even more remarkably, he not only released all the code under Apache-2.0 but also waived copyright (CC0) on the 1,000-entry personality dataset he created, making it available for anyone to use.

If you’re interested in training LLMs, please consider starring his repository. Here’s the project link👇.