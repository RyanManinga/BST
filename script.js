"use strict";

const $ = (selector) => {
  const element = document.querySelector(selector);

  if (!element) {
    throw new Error(`Missing required element: ${selector}`);
  }

  return element;
};

const svg = $("#treeSvg");
const insertForm = $("#insertForm");
const searchForm = $("#searchForm");
const deleteForm = $("#deleteForm");
const lcaForm = $("#lcaForm");

const insertInput = $("#insertValue");
const searchInput = $("#searchValue");
const deleteInput = $("#deleteValue");
const lcaValueA = $("#lcaValueA");
const lcaValueB = $("#lcaValueB");

const nodeCount = $("#nodeCount");
const treeHeight = $("#treeHeight");
const bstStatus = $("#bstStatus");

const statusBar = $("#statusBar");
const statusTitle = $("#statusTitle");
const statusText = $("#statusText");

const traversalOutput = $("#traversalOutput");
const lcaOutput = $("#lcaOutput");
const eventLog = $("#eventLog");

const validateButton = $("#validateButton");
const heightButton = $("#heightButton");
const exampleButton = $("#exampleButton");
const clearButton = $("#clearButton");
const themeToggle = $("#themeToggle");

const SVG_NS = "http://www.w3.org/2000/svg";
const EXAMPLE_VALUES = [50, 30, 70, 20, 40, 60, 80];
const THEME_STORAGE_KEY = "bst-visualizer-theme";

class TreeNode {
  static nextId = 1;

  constructor(value) {
    this.value = value;
    this.left = null;
    this.right = null;
    this.id = TreeNode.nextId++;
  }
}

class BinarySearchTree {
  constructor() {
    this.root = null;
  }

  clear() {
    this.root = null;
    TreeNode.nextId = 1;
  }

  insert(value) {
    const next = new TreeNode(value);

    if (!this.root) {
      this.root = next;
      return { inserted: true, duplicate: false, node: next, path: [next] };
    }

    const path = [];
    let current = this.root;

    while (current) {
      path.push(current);

      if (value === current.value) {
        return { inserted: false, duplicate: true, node: current, path };
      }

      if (value < current.value) {
        if (!current.left) {
          current.left = next;
          path.push(next);
          return { inserted: true, duplicate: false, node: next, path };
        }
        current = current.left;
      } else {
        if (!current.right) {
          current.right = next;
          path.push(next);
          return { inserted: true, duplicate: false, node: next, path };
        }
        current = current.right;
      }
    }

    return { inserted: false, duplicate: false, node: null, path };
  }

  search(value) {
    const path = [];
    let current = this.root;

    while (current) {
      path.push(current);

      if (value === current.value) {
        return { found: true, node: current, path };
      }

      current = value < current.value ? current.left : current.right;
    }

    return { found: false, node: null, path };
  }

  remove(value) {
    const lookup = this.search(value);

    if (!lookup.found) {
      return { deleted: false, path: lookup.path };
    }

    this.root = this.deleteRecursive(this.root, value);
    return { deleted: true, path: lookup.path };
  }

  deleteRecursive(node, value) {
    if (!node) return null;

    if (value < node.value) {
      node.left = this.deleteRecursive(node.left, value);
      return node;
    }

    if (value > node.value) {
      node.right = this.deleteRecursive(node.right, value);
      return node;
    }

    if (!node.left && !node.right) return null;
    if (!node.left) return node.right;
    if (!node.right) return node.left;

    const successor = this.findMin(node.right);
    node.value = successor.value;
    node.right = this.deleteRecursive(node.right, successor.value);
    return node;
  }

  findMin(node) {
    let current = node;
    while (current?.left) current = current.left;
    return current;
  }

  inorder() {
    const result = [];
    const walk = (node) => {
      if (!node) return;
      walk(node.left);
      result.push(node);
      walk(node.right);
    };
    walk(this.root);
    return result;
  }

  preorder() {
    const result = [];
    const walk = (node) => {
      if (!node) return;
      result.push(node);
      walk(node.left);
      walk(node.right);
    };
    walk(this.root);
    return result;
  }

  postorder() {
    const result = [];
    const walk = (node) => {
      if (!node) return;
      walk(node.left);
      walk(node.right);
      result.push(node);
    };
    walk(this.root);
    return result;
  }

  height(node = this.root) {
    if (!node) return -1;
    return 1 + Math.max(this.height(node.left), this.height(node.right));
  }

  validate() {
    const walk = (node, min, max) => {
      if (!node) return { valid: true, invalidNode: null };

      if (node.value <= min || node.value >= max) {
        return { valid: false, invalidNode: node };
      }

      const left = walk(node.left, min, node.value);
      if (!left.valid) return left;

      return walk(node.right, node.value, max);
    };

    return walk(this.root, Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY);
  }

  lowestCommonAncestor(first, second) {
    const firstLookup = this.search(first);
    const secondLookup = this.search(second);

    if (!firstLookup.found || !secondLookup.found) {
      return {
        found: false,
        missing: [
          firstLookup.found ? null : first,
          secondLookup.found ? null : second
        ].filter((value) => value !== null),
        node: null,
        path: [...firstLookup.path, ...secondLookup.path]
      };
    }

    const low = Math.min(first, second);
    const high = Math.max(first, second);

    const path = [];
    let current = this.root;

    while (current) {
      path.push(current);

      if (high < current.value) {
        current = current.left;
      } else if (low > current.value) {
        current = current.right;
      } else {
        return { found: true, missing: [], node: current, path };
      }
    }

    return { found: false, missing: [], node: null, path };
  }

  nodes() {
    return this.preorder();
  }
}

const bst = new BinarySearchTree();
let animationToken = 0;
let visualState = createVisualState();

function createVisualState() {
  return {
    pathIds: new Set(),
    visitedIds: new Set(),
    activeId: null,
    foundId: null,
    lcaId: null,
    invalidId: null
  };
}

function setVisualState(nextState = {}) {
  visualState = {
    pathIds: new Set((nextState.path || []).map((node) => node.id)),
    visitedIds: new Set((nextState.visited || []).map((node) => node.id)),
    activeId: nextState.active ? nextState.active.id : null,
    foundId: nextState.found ? nextState.found.id : null,
    lcaId: nextState.lca ? nextState.lca.id : null,
    invalidId: nextState.invalid ? nextState.invalid.id : null
  };
}

function stopAnimation() {
  animationToken++;
}

function parseSingleValue(input) {
  const raw = input.value.trim();
  if (!raw) return { ok: false, value: null };
  const value = Number(raw);
  return Number.isSafeInteger(value) ? { ok: true, value } : { ok: false, value: null };
}

function parseValueList(raw) {
  const parts = raw
    .split(/[\s,]+/)
    .map((part) => part.trim())
    .filter(Boolean);

  if (!parts.length) return { ok: false, values: [] };

  const values = parts.map(Number);
  const ok = values.every(Number.isSafeInteger);
  return { ok, values: ok ? values : [] };
}

function updateStatus(title, text, tone = "info") {
  statusTitle.textContent = title;
  statusText.textContent = text;
  statusBar.dataset.tone = tone;
}

function addLog(message) {
  const item = document.createElement("li");
  const time = document.createElement("span");
  time.className = "log-time";
  time.textContent = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  item.append(time, document.createTextNode(message));
  eventLog.prepend(item);

  while (eventLog.children.length > 7) {
    eventLog.lastElementChild.remove();
  }
}

function updateMetrics() {
  const validation = bst.validate();
  nodeCount.textContent = bst.nodes().length;
  treeHeight.textContent = bst.height();
  bstStatus.textContent = validation.valid ? "Valid" : "Invalid";
  bstStatus.dataset.valid = String(validation.valid);
}

function createSvgElement(name, attributes = {}) {
  const element = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) {
    element.setAttribute(key, value);
  }
  return element;
}

function layoutTree() {
  const positions = new Map();
  const nodes = bst.inorder();
  const maxDepth = Math.max(0, bst.height());
  const width = Math.max(880, nodes.length * 110 + 160);
  const height = Math.max(460, (maxDepth + 1) * 118 + 150);
  const horizontalGap = nodes.length > 1 ? (width - 140) / (nodes.length - 1) : 0;
  const verticalGap = 108;
  let index = 0;

  const walk = (node, depth) => {
    if (!node) return;

    walk(node.left, depth + 1);

    positions.set(node.id, {
      node,
      x: nodes.length > 1 ? 70 + index * horizontalGap : width / 2,
      y: 86 + depth * verticalGap,
      depth
    });

    index++;
    walk(node.right, depth + 1);
  };

  walk(bst.root, 0);
  return { positions, width, height };
}

function connectorPath(parentPosition, childPosition) {
  const startY = parentPosition.y + 28;
  const endY = childPosition.y - 28;
  const curveY = (startY + endY) / 2;
  return `M ${parentPosition.x} ${startY} C ${parentPosition.x} ${curveY}, ${childPosition.x} ${curveY}, ${childPosition.x} ${endY}`;
}

function renderTree() {
  updateMetrics();
  svg.replaceChildren();

  const { positions, width, height } = layoutTree();
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);

  if (!bst.root) {
    const emptyText = createSvgElement("text", {
      class: "empty-tree",
      x: width / 2,
      y: height / 2
    });
    emptyText.textContent = "Tree is empty";
    svg.append(emptyText);
    return;
  }

  const edgesGroup = createSvgElement("g", { class: "edges" });
  const nodesGroup = createSvgElement("g", { class: "nodes" });
  svg.append(edgesGroup, nodesGroup);

  const drawEdges = (node) => {
    if (!node) return;

    const parentPosition = positions.get(node.id);

    [node.left, node.right].forEach((child) => {
      if (!child) return;

      const childPosition = positions.get(child.id);
      const isPath = visualState.pathIds.has(node.id) && visualState.pathIds.has(child.id);

      const link = createSvgElement("path", {
        class: `tree-link${isPath ? " path" : ""}`,
        d: connectorPath(parentPosition, childPosition)
      });

      edgesGroup.append(link);
      drawEdges(child);
    });
  };

  const drawNodes = (node) => {
    if (!node) return;

    const position = positions.get(node.id);
    const classes = ["tree-node"];

    if (visualState.pathIds.has(node.id)) classes.push("path");
    if (visualState.visitedIds.has(node.id)) classes.push("visited");
    if (visualState.foundId === node.id) classes.push("found");
    if (visualState.lcaId === node.id) classes.push("lca");
    if (visualState.invalidId === node.id) classes.push("invalid");
    if (visualState.activeId === node.id) classes.push("active");

    const group = createSvgElement("g", {
      class: classes.join(" "),
      transform: `translate(${position.x}, ${position.y})`
    });

    const circle = createSvgElement("circle", { r: 28 });
    const text = createSvgElement("text");
    text.textContent = node.value;
    text.style.fontSize = `${Math.max(10, Math.min(16, 74 / String(node.value).length))}px`;

    group.append(circle, text);
    nodesGroup.append(group);

    drawNodes(node.left);
    drawNodes(node.right);
  };

  drawEdges(bst.root);
  drawNodes(bst.root);
}

function valuesToText(nodes) {
  return nodes.length ? nodes.map((node) => node.value).join(" -> ") : "-";
}

function animateTraversal(order) {
  stopAnimation();
  const token = animationToken;
  const traversal = bst[order]();
  const label = order.charAt(0).toUpperCase() + order.slice(1);

  traversalOutput.textContent = valuesToText(traversal);
  lcaOutput.textContent = "-";

  if (!traversal.length) {
    setVisualState();
    renderTree();
    updateStatus(`${label} traversal`, "The tree is empty.", "warning");
    addLog(`${label} traversal on empty tree`);
    return;
  }

  let index = 0;

  const step = () => {
    if (token !== animationToken) return;

    const visited = traversal.slice(0, index + 1);
    setVisualState({ visited, active: traversal[index] });
    renderTree();

    if (index === traversal.length - 1) {
      setTimeout(() => {
        if (token === animationToken) {
          setVisualState({ visited: traversal });
          renderTree();
        }
      }, 260);

      updateStatus(`${label} traversal`, valuesToText(traversal), "info");
      addLog(`${label}: ${valuesToText(traversal)}`);
      return;
    }

    index++;
    setTimeout(step, 320);
  };

  step();
}

function handleInsert(event) {
  event.preventDefault();
  stopAnimation();

  const parsed = parseValueList(insertInput.value);

  if (!parsed.ok) {
    updateStatus("Insert blocked", "Enter whole numbers separated by commas or spaces.", "warning");
    return;
  }

  let inserted = 0;
  let skipped = 0;
  let lastResult = null;

  parsed.values.forEach((value) => {
    lastResult = bst.insert(value);
    if (lastResult.inserted) inserted++;
    else if (lastResult.duplicate) skipped++;
  });

  if (lastResult) {
    setVisualState({
      path: lastResult.path,
      found: lastResult.node
    });
  }

  renderTree();
  insertInput.value = "";

  const detail = skipped
    ? `${inserted} inserted, ${skipped} duplicate ${skipped === 1 ? "ignored" : "values ignored"}.`
    : `${inserted} ${inserted === 1 ? "node" : "nodes"} inserted.`;

  updateStatus("Insert complete", detail, "success");
  addLog(`Inserted: ${parsed.values.join(", ")}`);
}

function handleSearch(event) {
  event.preventDefault();
  stopAnimation();

  const parsed = parseSingleValue(searchInput);

  if (!parsed.ok) {
    updateStatus("Search blocked", "Enter one whole number.", "warning");
    return;
  }

  const result = bst.search(parsed.value);

  setVisualState({
    path: result.path,
    found: result.node
  });

  renderTree();

  if (result.found) {
    updateStatus("Search found", `${parsed.value} exists in the BST.`, "success");
    addLog(`Found ${parsed.value}`);
  } else {
    updateStatus("Search missed", `${parsed.value} is not in the BST.`, "warning");
    addLog(`${parsed.value} not found`);
  }
}

function handleDelete(event) {
  event.preventDefault();
  stopAnimation();

  const parsed = parseSingleValue(deleteInput);

  if (!parsed.ok) {
    updateStatus("Delete blocked", "Enter one whole number.", "warning");
    return;
  }

  const result = bst.remove(parsed.value);
  setVisualState({ path: result.path });
  renderTree();
  deleteInput.value = "";

  if (result.deleted) {
    updateStatus("Delete complete", `${parsed.value} was removed from the BST.`, "success");
    addLog(`Deleted ${parsed.value}`);
  } else {
    updateStatus("Delete missed", `${parsed.value} was not found.`, "warning");
    addLog(`Delete missed ${parsed.value}`);
  }
}

function handleValidate() {
  stopAnimation();
  const result = bst.validate();

  setVisualState({ invalid: result.invalidNode });
  renderTree();

  if (result.valid) {
    updateStatus("BST valid", "Every left value is smaller and every right value is larger.", "success");
    addLog("BST validation passed");
  } else {
    updateStatus("BST invalid", `${result.invalidNode.value} breaks the ordering rule.`, "error");
    addLog(`BST validation failed at ${result.invalidNode.value}`);
  }
}

function handleHeight() {
  stopAnimation();
  setVisualState();
  renderTree();

  const height = bst.height();
  const detail = height === -1
    ? "Empty tree height is -1."
    : `${height} ${height === 1 ? "edge" : "edges"}.`;

  updateStatus("Tree height", detail, "info");
  addLog(`Height is ${height}`);
}

function handleLca(event) {
  event.preventDefault();
  stopAnimation();

  const first = parseSingleValue(lcaValueA);
  const second = parseSingleValue(lcaValueB);

  if (!first.ok || !second.ok) {
    updateStatus("LCA blocked", "Enter two whole numbers.", "warning");
    return;
  }

  const result = bst.lowestCommonAncestor(first.value, second.value);

  setVisualState({
    path: result.path,
    lca: result.node
  });

  renderTree();

  if (!result.found) {
    const missingText = result.missing.length
      ? `Missing value: ${result.missing.join(", ")}.`
      : "No common ancestor found.";

    lcaOutput.textContent = "-";
    updateStatus("LCA missed", missingText, "warning");
    addLog(`LCA missed for ${first.value} and ${second.value}`);
    return;
  }

  lcaOutput.textContent = result.node.value;
  updateStatus("LCA found", `${result.node.value} is the lowest common ancestor.`, "success");
  addLog(`LCA(${first.value}, ${second.value}) = ${result.node.value}`);
}

function loadExample() {
  stopAnimation();
  bst.clear();
  EXAMPLE_VALUES.forEach((value) => bst.insert(value));
  setVisualState();
  traversalOutput.textContent = "-";
  lcaOutput.textContent = "-";
  renderTree();
  updateStatus("Ready", "Example tree loaded.", "ready");
  addLog("Loaded example tree");
}

function clearTree() {
  stopAnimation();
  bst.clear();
  setVisualState();
  traversalOutput.textContent = "-";
  lcaOutput.textContent = "-";
  renderTree();
  updateStatus("Tree cleared", "The BST is empty.", "info");
  addLog("Cleared tree");
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  themeToggle.innerHTML = theme === "dark"
    ? `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M21 12.79A9 9 0 1 1 11.21 3A7 7 0 0 0 21 12.79Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `
    : `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="4.5" stroke="currentColor" stroke-width="2"/>
        <path d="M12 2V4.5M12 19.5V22M4.93 4.93L6.7 6.7M17.3 17.3L19.07 19.07M2 12H4.5M19.5 12H22M4.93 19.07L6.7 17.3M17.3 6.7L19.07 4.93" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      </svg>
    `;
  themeToggle.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
  themeToggle.setAttribute("aria-pressed", String(theme === "dark"));
  themeToggle.setAttribute("title", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
}

function getStoredTheme() {
  try {
    const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
    return storedTheme === "light" || storedTheme === "dark" ? storedTheme : null;
  } catch {
    return null;
  }
}

function storeTheme(theme) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Theme persistence is optional; the app still works without storage access.
  }
}

function initTheme() {
  const preferredDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  let currentTheme = getStoredTheme() || (preferredDark ? "dark" : "light");

  applyTheme(currentTheme);

  themeToggle.addEventListener("click", () => {
    currentTheme = currentTheme === "dark" ? "light" : "dark";
    applyTheme(currentTheme);
    storeTheme(currentTheme);
  });
}

insertForm.addEventListener("submit", handleInsert);
searchForm.addEventListener("submit", handleSearch);
deleteForm.addEventListener("submit", handleDelete);
lcaForm.addEventListener("submit", handleLca);

validateButton.addEventListener("click", handleValidate);
heightButton.addEventListener("click", handleHeight);
exampleButton.addEventListener("click", loadExample);
clearButton.addEventListener("click", clearTree);

document.querySelectorAll("[data-traversal]").forEach((button) => {
  button.addEventListener("click", () => animateTraversal(button.dataset.traversal));
});

initTheme();
loadExample();
