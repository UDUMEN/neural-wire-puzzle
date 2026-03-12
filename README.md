# Neural Wire Puzzle 🧠🔌

A cyber-themed logic puzzle game where your objective is to restore a corrupted neural network by routing energy from Source nodes to Target receptors. 

![Level Preview](https://github.com/UDUMEN/neural-wire-puzzle/assets/preview.png) *(Note: Replace with an actual screenshot if desired)*

## 🎮 How to Play
- **Click and Drag:** Draw wires from one node to another to create a continuous energetic path.
- **Right-Click a Node:** Instantly remove all wires connected to that specific node to correct mistakes without resetting the entire board.
- **Power On:** Once you believe your circuit is correct, click "POWER ON" to simulate the energy flow and test your connections.

## ⚙️ Core Mechanics & Node Types
* 🔵 **Source (Cyan):** The origin of the energy pulse.
* 🔴 **Target (Magenta):** The endpoints. Every target must receive power to clear the level.
* ⚪ **Relay (Grey):** Standard bridge nodes used to route power around obstacles.
* 🛑 **Corrupt (Glitching Red):** **AVOID THESE.** Routing power into a corrupt node will cause an immediate Short Circuit and fail the level.

### Advanced Mechanics (Levels 7-10)
* 🟢 **Amplifier (Spinning Green):** The signal is too weak on its own. You MUST route the energy through an amplifier before it reaches the targets.
* 🟠 **Limited Relay (Orange):** A fragile connector. It can only support a **maximum of 1 outgoing wire**. Adding two or more active out-paths will cause an Overload.

## 🚀 Features
* **10 Puzzle Levels:** Ranging from basic tutorials to a massive 11-node boss puzzle.
* **Pre-Level Briefings:** Informational modals that dynamically explain new mechanics as they are introduced.
* **Responsive Visuals:** Neon glows, particle flow animations, and snap-to-node drawing mechanics.

## 🖥️ Installation / Setup
This project runs entirely on client-side web technologies (HTML, CSS, Vanilla JavaScript)—no build steps required!

1. Clone or download the repository.
2. Serve the folder using a local web server (e.g., `python -m http.server 8080`, Live Server extension in VS Code, or Node's `http-server`).
3. Open `index.html` in your favorite modern browser.
