# Ginchy Gifts Widget Overview

## What it is

Ginchy Gifts is an AI-powered gift finder widget for jewelry websites.

It helps shoppers who are unsure what to buy by asking a few quick questions and then recommending products that fit the recipient, occasion, budget, and style.

For a shopper, it feels like:

1. Click a "Find a Gift" button
2. Answer 4 short questions
3. Get personalized product picks in under a minute
4. Click through to view the recommended piece

---

## Why it matters

Many shoppers know they need a gift, but do not know:

- what style to choose
- what is appropriate for the occasion
- what fits the budget
- what will feel meaningful

That hesitation can lead to drop-off.

The widget is designed to reduce that friction by turning "I don't know what to buy" into a guided recommendation flow.

---

## Business case

### 1. Helps convert uncertain shoppers

The widget is most useful for people who are browsing without a clear product in mind.

Instead of forcing them to search manually through a catalog, it gives them a guided path to a likely purchase.

### 2. Makes gift shopping easier

Jewelry is emotional and occasion-driven. The widget gives stores a way to support shoppers buying for:

- birthdays
- anniversaries
- holidays
- graduation gifts
- "just because" moments

### 3. Creates a more premium shopping experience

A guided gift concierge feels more thoughtful and more branded than a generic site filter.

### 4. Can increase engagement with more of the catalog

The widget can surface products a shopper may not have found on their own, especially when they enter through the homepage or category pages instead of a specific product page.

---

## What the shopper sees

The current widget flow is simple:

1. Who are you shopping for?
2. What's the occasion?
3. What's your budget?
4. What's their style?

The widget then returns product recommendations with:

- product image
- product name
- price
- a short reason or positioning line
- a direct "View piece" link

---

## What a store owner gets

A store owner gets a lightweight way to add guided product discovery without rebuilding their website.

At a high level, the value is:

- faster product discovery
- better support for gift buyers
- a more interactive shopping experience
- recommendations that feel personalized rather than generic

---

## High-level tech stack

The current version uses:

- **Vanilla JavaScript** for the widget UI
- **Netlify Functions** for the backend recommendation endpoint
- **Claude** for AI-powered recommendation logic
- **HTML/CSS/JS storefront demo** to showcase the experience

The widget can be hosted and loaded with a script tag, while the recommendation logic runs on the server.

---

## How it works at a high level

Without getting into the internal implementation details:

1. The shopper opens the widget
2. The widget collects a few simple answers
3. Those answers are sent to a backend recommendation endpoint
4. The backend returns the best matching product recommendations
5. The shopper clicks through to the suggested product

The important point is that the shopper gets a fast, guided recommendation experience, while the store keeps control over which products are shown.

---

## Integration model

For a real client site, the widget is designed to be lightweight to integrate.

Typical setup:

- host the widget script
- host the backend recommendation endpoint
- connect it to the store's product catalog
- add the script to the client's website

This means a merchant does not need a full website rebuild to use it.

---

## Security and operations

At a high level:

- the AI API key stays on the server
- the browser only talks to the hosted widget/backend
- product recommendations are returned to the shopper without exposing secrets

This makes it suitable for production-style deployment with normal website integration patterns.

---

## Best fit

This widget is especially well suited for:

- jewelry brands
- gift-oriented ecommerce
- stores with emotionally driven purchases
- merchants who want a guided concierge-style experience

It is a strong fit when shoppers often need help choosing between multiple visually similar products.

---

## Current demo

This repository includes a mock jewelry storefront called **Lumière Jewels**.

That storefront is a demo environment used to show how the widget feels in context.

The storefront itself is not the core product.

The core product is:

- the widget experience
- the recommendation backend
- the product catalog connection

---

## One-line summary

Ginchy Gifts turns gift-shopping uncertainty into a short guided journey that helps shoppers discover the right product faster and helps stores convert more high-intent buyers.
