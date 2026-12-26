---
layout: horizon
view: lesson
title: How to draw a reflection with a sine wave
date: 2026-12-26
permalink: /blog/ripples/
summary: A short experiment with amplitude, phase and a sunrise.
---

Start with a column of short horizontal strokes under the sun. Leave their heights alone. Move each stroke sideways by a slightly different amount.

~~~javascript
function ripple(y, t, A) {
  return A * Math.sin(0.17 * y - 2 * t)
}
~~~

## What does amplitude do?

Imagine setting A to zero. The main ripple disappears. Set it to 30 instead, and each stroke can move up to 30 pixels either way because sine stays between −1 and 1. The [homepage]({{ '/' | relative_url }}) uses 16 pixels and adds a second wave for texture.

## Why the pattern moves

Here y is the distance below the horizon in pixels, and t is time in seconds. At any fixed instant the phase changes by 2π every 2π / 0.17 ≈ 37 pixels. Two strokes that far apart share the same main offset.

To keep the phase 0.17y − 2t constant as time advances, y must increase by 2 / 0.17 ≈ 11.8 pixels per second. That’s why the ripples travel toward you.
