/* Page Replacement Simulator: algorithms + UI.
   The simulation code is pure so it can be tested in Node (see tests.js). */

const ALGOS = {
  FIFO: "FIFO",
  LRU: "LRU",
  OPT: "Optimal",
  CLOCK: "Clock",
  LFU: "LFU",
};

/* Returns { steps, faults, hits } where each step is
   { page, frames (copy, null = empty), fault, changedSlot, evicted } */
function simulate(algo, refs, n) {
  const frames = new Array(n).fill(null);
  const steps = [];
  let faults = 0;

  let fifoPtr = 0;                 // FIFO: next slot to replace
  const lastUsed = {};             // LRU: page -> last time used
  const freq = {};                 // LFU: page -> use count
  const loadedAt = {};             // LFU tie-break: page -> load time
  const refBit = new Array(n).fill(0); // Clock
  let hand = 0;

  refs.forEach((page, i) => {
    const hitSlot = frames.indexOf(page);
    let fault = false, changedSlot = -1, evicted = null;

    if (hitSlot !== -1) {
      lastUsed[page] = i;
      freq[page] = (freq[page] || 0) + 1;
      refBit[hitSlot] = 1;
    } else {
      fault = true;
      faults++;
      let slot = frames.indexOf(null);

      if (slot === -1) {
        if (algo === "FIFO") {
          slot = fifoPtr;
          fifoPtr = (fifoPtr + 1) % n;
        } else if (algo === "LRU") {
          slot = 0;
          for (let s = 1; s < n; s++) {
            if (lastUsed[frames[s]] < lastUsed[frames[slot]]) slot = s;
          }
        } else if (algo === "OPT") {
          let farthest = -1;
          for (let s = 0; s < n; s++) {
            let next = refs.indexOf(frames[s], i + 1);
            if (next === -1) next = Infinity;
            if (next > farthest) { farthest = next; slot = s; }
          }
        } else if (algo === "LFU") {
          slot = 0;
          for (let s = 1; s < n; s++) {
            const a = frames[s], b = frames[slot];
            if (freq[a] < freq[b] || (freq[a] === freq[b] && loadedAt[a] < loadedAt[b])) slot = s;
          }
        } else if (algo === "CLOCK") {
          while (refBit[hand] === 1) {
            refBit[hand] = 0;
            hand = (hand + 1) % n;
          }
          slot = hand;
          hand = (hand + 1) % n;
        }
        evicted = frames[slot];
        delete freq[evicted];
      } else if (algo === "CLOCK") {
        hand = (slot + 1) % n;
      }

      frames[slot] = page;
      changedSlot = slot;
      lastUsed[page] = i;
      freq[page] = 1;
      loadedAt[page] = i;
      refBit[slot] = 1;
    }

    steps.push({ page, frames: frames.slice(), fault, changedSlot, evicted });
  });

  return { steps, faults, hits: refs.length - faults };
}

function parseRefs(text) {
  const parts = text.trim().split(/[\s,]+/).filter(Boolean);
  if (!parts.length) throw new Error("Enter at least one page number.");
  return parts.map((p) => {
    if (!/^\d+$/.test(p)) throw new Error(`"${p}" is not a valid page number. Use whole numbers separated by spaces.`);
    return Number(p);
  });
}

if (typeof module !== "undefined") {
  module.exports = { simulate, parseRefs };
}

/* ---------------- UI ---------------- */
if (typeof document !== "undefined") {
  const $ = (id) => document.getElementById(id);
  let timer = null;

  function readInputs() {
    const refs = parseRefs($("refs").value);
    const n = parseInt($("frames").value, 10);
    if (!Number.isInteger(n) || n < 1 || n > 10) throw new Error("Frames must be a whole number from 1 to 10.");
    return { refs, n, algo: $("algo").value };
  }

  function renderStats(result, total) {
    const ratio = total ? ((result.hits / total) * 100).toFixed(1) : "0.0";
    $("stats").innerHTML =
      `<div class="stat"><b>${result.faults}</b><span>Page faults</span></div>` +
      `<div class="stat"><b>${result.hits}</b><span>Hits</span></div>` +
      `<div class="stat"><b>${ratio}%</b><span>Hit ratio</span></div>`;
  }

  /* visible = how many request columns to show */
  function renderTable(refs, n, result, visible) {
    const steps = result.steps.slice(0, visible);
    let html = "<tr><th class='rowhead'>Request</th>" +
      refs.map((p, i) => `<th class="req" style="${i < visible ? "" : "opacity:.25"}">${p}</th>`).join("") + "</tr>";
    for (let s = 0; s < n; s++) {
      html += `<tr><th class="rowhead">Frame ${s + 1}</th>`;
      refs.forEach((_, i) => {
        const st = steps[i];
        if (!st) { html += "<td></td>"; return; }
        const v = st.frames[s];
        html += `<td class="${st.changedSlot === s ? "changed" : ""}">${v === null ? "" : v}</td>`;
      });
      html += "</tr>";
    }
    html += "<tr><th class='rowhead'>Result</th>" + refs.map((_, i) => {
      const st = steps[i];
      if (!st) return "<td></td>";
      return `<td class="status ${st.fault ? "fault" : "hit"}">${st.fault ? "Fault" : "Hit"}</td>`;
    }).join("") + "</tr>";
    $("table").innerHTML = html;
  }

  function renderChart(refs, n, selected) {
    const results = Object.keys(ALGOS).map((k) => ({ k, faults: simulate(k, refs, n).faults }));
    const max = Math.max(...results.map((r) => r.faults), 1);
    $("chart").innerHTML = results.map((r) =>
      `<div class="bar ${r.k === selected ? "selected" : ""}">` +
      `<span class="name">${ALGOS[r.k]}</span>` +
      `<div class="track"><div class="fill" style="width:${(r.faults / max) * 100}%"></div></div>` +
      `<span class="val">${r.faults} faults</span></div>`
    ).join("");
  }

  function run(animate) {
    clearInterval(timer);
    $("error").textContent = "";
    let inputs;
    try { inputs = readInputs(); } catch (e) { $("error").textContent = e.message; return; }
    const { refs, n, algo } = inputs;
    const result = simulate(algo, refs, n);
    renderStats(result, refs.length);
    renderChart(refs, n, algo);

    if (!animate) { renderTable(refs, n, result, refs.length); return; }
    let shown = 0;
    renderTable(refs, n, result, 0);
    timer = setInterval(() => {
      shown++;
      renderTable(refs, n, result, shown);
      if (shown >= refs.length) clearInterval(timer);
    }, 600);
  }

  function randomString() {
    const len = 15 + Math.floor(Math.random() * 6);
    const pages = 5 + Math.floor(Math.random() * 4);
    $("refs").value = Array.from({ length: len }, () => Math.floor(Math.random() * pages)).join(" ");
    run(false);
  }

  function belady() {
    const s = "1 2 3 4 1 2 5 1 2 3 4 5";
    const refs = parseRefs(s);
    const f3 = simulate("FIFO", refs, 3).faults;
    const f4 = simulate("FIFO", refs, 4).faults;
    $("refs").value = s;
    $("frames").value = 3;
    $("algo").value = "FIFO";
    run(false);
    $("beladyText").textContent =
      `With FIFO on this string, 3 frames give ${f3} faults and 4 frames give ${f4} faults. ` +
      `More memory made FIFO worse. LRU and Optimal never behave this way.`;
    $("beladyPanel").hidden = false;
  }

  $("run").addEventListener("click", () => run(false));
  $("animate").addEventListener("click", () => run(true));
  $("random").addEventListener("click", randomString);
  $("belady").addEventListener("click", belady);
  $("algo").addEventListener("change", () => run(false));
  run(false);
}
