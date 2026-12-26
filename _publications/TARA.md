---
title: "TARA: Token-Aware LoRA for Composable Personalization in Diffusion Models"
collection: publications
layout: horizon
view: project
question: "How can two personalized subjects share an image without mixing up their features?"
summary: "TARA restricts each LoRA update to its associated rare token. An alignment loss helps the token focus on the right region. At inference time, independently trained modules can be combined without another training run."
category: conferences
permalink: /publication/TARA
excerpt: 
date: 2025-8-12
venue: 'AAAI 2026'
paperurl: 'https://arxiv.org/abs/2508.08812'
codeurl: 'https://github.com/YuqiPeng77/TARA'
slidesurl: 
videourl: 
author: '<strong>Yuqi Peng</strong>, Lingtao Zheng, Yufeng Yang, Yi Huang, Mingfu Yan, Jianzhuang Liu, Shifeng Chen'
header:
  teaser: images/TARA_teaser.png
---
Personalized text-to-image generation aims to synthesize novel images of a specific subject or style using only a few reference images. Recent methods based on Low-Rank Adaptation (LoRA) enable efficient single-concept customization by injecting lightweight, concept-specific adapters into pre-trained diffusion models. However, combining multiple LoRA modules for multi-concept generation often leads to identity missing and visual feature leakage. In this work, we identify two key issues behind these failures: (1) token-wise interference among different LoRA modules, and (2) spatial misalignment between the attention map of a rare token and its corresponding concept-specific region. To address these issues, we propose Token-Aware LoRA (TARA), which introduces a token mask to explicitly constrain each module to focus on its associated rare token to avoid interference, and a training objective that encourages the spatial attention of a rare token to align with its concept region. Our method enables training-free multi-concept composition by directly injecting multiple independently trained TARA modules at inference time. Experimental results demonstrate that TARA enables efficient multi-concept inference and effectively preserving the visual identity of each concept by avoiding mutual interference between LoRA modules.
