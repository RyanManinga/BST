# BST Visualizer

An interactive browser-based Binary Search Tree visualizer for exploring common BST operations in a clean, responsive workspace.

## Features

- Insert one or many integer values at once using commas or spaces.
- Search for a value and highlight the path taken through the tree.
- Delete nodes with standard BST deletion behavior.
- Animate inorder, preorder, and postorder traversals.
- Validate the BST ordering rule.
- View live metrics for node count, tree height, and BST validity.
- Find the lowest common ancestor of two existing values.
- Load a sample tree or clear the tree.
- Review recent actions in the activity log.
- Toggle between light and dark themes, with the preference saved locally.

## Getting Started

This app has no build step and no external dependencies.

1. Download or clone the project.
2. Open `index.html` in a modern web browser.

You can also serve it with any static file server. For example:

```bash
python -m http.server 8000
```

Then visit:

```text
http://localhost:8000
```

## Project Structure

```text
.
|-- index.html    # App markup and controls
|-- script.js     # BST logic, rendering, animation, and interactions
`-- styles.css    # Layout, themes, responsive styles, and visual states
```

## Usage

Use the controls on the left side of the app to interact with the tree.

- **Insert nodes:** Enter whole numbers such as `45, 12, 90` or `45 12 90`.
- **Search:** Enter a single value to trace the search path.
- **Delete:** Enter a single value to remove it from the tree.
- **Traversals:** Run inorder, preorder, or postorder animations.
- **Tools:** Validate the tree or calculate its height.
- **Lowest common ancestor:** Enter two values to find their lowest shared ancestor.
- **Tree:** Load the default example tree or clear the current tree.

## Behavior Notes

- Only safe integer values are accepted.
- Duplicate insert values are ignored.
- An empty tree has a height of `-1`.
- The default example tree uses these values: `50, 30, 70, 20, 40, 60, 80`.
- The visualization is rendered with SVG and automatically recalculates layout after tree changes.

## Accessibility And UI

- Includes a skip link for keyboard users.
- Uses keyboard-visible focus styles.
- Announces operation status through a live status region.
- Respects reduced-motion preferences.
- Supports responsive layouts for desktop and mobile screens.
