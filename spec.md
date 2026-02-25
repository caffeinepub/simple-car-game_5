# Specification

## Summary
**Goal:** Build a retro arcade-themed 2D top-down car dodging game called "Road Rush" with persistent high score tracking.

**Planned changes:**
- Render a scrolling dark asphalt road with lane markings on an HTML canvas
- Player car controllable via arrow keys or A/D keys, moving left and right
- Randomly spawning obstacle cars moving downward toward the player
- Collision detection that triggers game over
- Score counter incrementing each second the player survives; difficulty (scroll speed + spawn rate) increases over time
- Game over screen showing final score and a restart button
- Backend endpoint to get and update the all-time high score (persisted across page refreshes)
- High score displayed on the game UI alongside the current score; updates immediately if beaten
- Retro neon color scheme on dark background with bold arcade-style font for all UI text
