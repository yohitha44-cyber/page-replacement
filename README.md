# Page Replacement Simulator

A browser-based simulator for page replacement algorithms with a dark, neon-blue interface.

## Run it
Open `index.html` in any modern browser. No install or build step.

## Features
- FIFO, LRU, Optimal, Clock (second chance) and LFU
- Frame-by-frame table with faults and hits marked
- Animate mode that reveals one request at a time
- Faults, hits and hit ratio
- Bar chart comparing all algorithms on the same input
- Random reference strings
- Belady's anomaly demo (FIFO, 3 vs 4 frames)

## Test the algorithms
Requires Node.js:

    node tests.js

## Files
- `index.html`: page structure
- `style.css`: dark and neon-blue theme
- `script.js`: algorithms (pure functions) and UI
- `tests.js`: checks against known textbook results
