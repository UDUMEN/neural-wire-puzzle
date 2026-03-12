class Node {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type; // 'source', 'target', 'relay', 'corrupt', 'amplifier', 'limited_relay'
        this.radius = type === 'source' ? 20 : (type === 'target' ? 18 : 12);
        this.connectedTo = [];
        this.isActive = type === 'source'; // Only source is active by default
        this.pulsePhase = Math.random() * Math.PI * 2;
        this.isAmplified = false; // Used to track if energy passing through is amplified
    }

    draw(ctx) {
        ctx.beginPath();
        // Amplifiers have a square/diamond aesthetic
        if (this.type === 'amplifier') {
            ctx.moveTo(this.x, this.y - this.radius);
            ctx.lineTo(this.x + this.radius, this.y);
            ctx.lineTo(this.x, this.y + this.radius);
            ctx.lineTo(this.x - this.radius, this.y);
            ctx.closePath();
        } else {
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        }

        // Core color based on type & active state
        let color = '#555'; // default inactive
        if (this.type === 'source') color = '#00e5ff';
        else if (this.type === 'target') color = this.isActive ? '#00e5ff' : '#ff0055';
        else if (this.type === 'relay') color = this.isActive ? '#00e5ff' : '#8a8a9e';
        else if (this.type === 'corrupt') color = '#ff3300';
        else if (this.type === 'amplifier') color = this.isActive ? '#00ff66' : '#225533';
        else if (this.type === 'limited_relay') color = this.isActive ? '#ffaa00' : '#885500';

        ctx.fillStyle = color;
        ctx.fill();

        // Glow effect
        if (this.isActive || this.type === 'target') {
            ctx.shadowBlur = this.isActive ? 25 + Math.sin(this.pulsePhase) * 10 : 15;
            ctx.shadowColor = color;
            ctx.fill(); // fill again to apply shadow
            ctx.shadowBlur = 0; // reset
        } else if (this.type === 'corrupt') {
            ctx.shadowBlur = 10 + Math.random() * 15;
            ctx.shadowColor = '#ff3300';
            ctx.fill();
            ctx.shadowBlur = 0;
        }

        // Inner detail
        ctx.fillStyle = '#111';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius * 0.4, 0, Math.PI * 2);
        ctx.fill();

        this.pulsePhase += 0.05;
    }
}

class Wire {
    constructor(startNode, endNode = null) {
        this.startNode = startNode;
        this.endNode = endNode;
        this.tempX = startNode.x;
        this.tempY = startNode.y;
        this.isFlowing = false;
        // Start 3 particles at different phases
        this.particles = [0, 0.33, 0.66];
    }

    draw(ctx) {
        const endX = this.endNode ? this.endNode.x : this.tempX;
        const endY = this.endNode ? this.endNode.y : this.tempY;

        ctx.beginPath();
        ctx.moveTo(this.startNode.x, this.startNode.y);
        ctx.lineTo(endX, endY);

        ctx.lineWidth = 4;
        ctx.strokeStyle = this.isFlowing ? '#00e5ff' : '#444';

        if (this.isFlowing) {
            ctx.shadowBlur = 15;
            ctx.shadowColor = '#00e5ff';
        }

        ctx.stroke();
        ctx.shadowBlur = 0; // reset

        // Draw energy packet flowing
        if (this.isFlowing && this.endNode) {
            this.particles.forEach((p, index) => {
                const flowX = this.startNode.x + (endX - this.startNode.x) * p;
                const flowY = this.startNode.y + (endY - this.startNode.y) * p;

                ctx.beginPath();
                ctx.arc(flowX, flowY, 7, 0, Math.PI * 2);
                ctx.fillStyle = '#ffffff';
                ctx.shadowBlur = 20;
                ctx.shadowColor = '#00e5ff';
                ctx.fill();
                ctx.shadowBlur = 0;

                this.particles[index] += 0.015;
                if (this.particles[index] > 1) this.particles[index] = 0;
            });
        }
    }
}

class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');

        // UI Elements
        this.levelDisplay = document.getElementById('levelDisplay');
        this.wiresDisplay = document.getElementById('wiresDisplay');
        this.modal = document.getElementById('levelCompleteModal');

        // Game State
        this.currentLevel = 0;
        this.nodes = [];
        this.wires = [];
        this.maxWires = 0;
        this.isDragging = false;
        this.currentWire = null;
        this.isPlaying = false; // "Power On" mode
        this.requiresAmplification = false;

        // UI Modals
        this.infoModal = document.getElementById('levelInfoModal');
        this.infoTitle = document.getElementById('infoTitle');
        this.infoDesc = document.getElementById('infoDesc');
        this.infoLegend = document.getElementById('infoLegend');

        // Levels definition: array of node configurations [x, y, type]
        this.levels = [
            { // Level 1
                wires: 3,
                title: "Level 1: Initialization",
                desc: "Connect the blue Source to the red Target using the grey Relays. Click and drag to draw a wire.",
                nodes: [
                    { x: 0.2, y: 0.5, type: 'source' },
                    { x: 0.5, y: 0.5, type: 'relay' },
                    { x: 0.8, y: 0.5, type: 'target' }
                ]
            },
            { // Level 2
                wires: 4,
                title: "Level 2: Dual Routing",
                desc: "Route the energy efficiently to reach the target.",
                nodes: [
                    { x: 0.15, y: 0.5, type: 'source' },
                    { x: 0.4, y: 0.2, type: 'relay' },
                    { x: 0.4, y: 0.8, type: 'relay' },
                    { x: 0.85, y: 0.5, type: 'target' }
                ]
            },
            { // Level 3
                wires: 6,
                title: "Level 3: Branching",
                desc: "Multiple targets require branching paths. Right-click a node to easily remove all its wires if you make a mistake.",
                nodes: [
                    { x: 0.1, y: 0.5, type: 'source' },
                    { x: 0.3, y: 0.35, type: 'relay' },
                    { x: 0.3, y: 0.65, type: 'relay' },
                    { x: 0.6, y: 0.35, type: 'relay' },
                    { x: 0.6, y: 0.65, type: 'relay' },
                    { x: 0.8, y: 0.3, type: 'target' },
                    { x: 0.8, y: 0.7, type: 'target' }
                ]
            },
            { // Level 4
                wires: 5,
                title: "Level 4: Corruption",
                desc: "WARNING! Avoid the red glitching Corrupt nodes. Routing energy through them will cause a short circuit.",
                nodes: [
                    { x: 0.15, y: 0.5, type: 'source' },
                    { x: 0.45, y: 0.5, type: 'corrupt' },
                    { x: 0.45, y: 0.25, type: 'relay' },
                    { x: 0.45, y: 0.75, type: 'relay' },
                    { x: 0.75, y: 0.5, type: 'target' }
                ]
            },
            { // Level 5
                wires: 8,
                title: "Level 5: The Maze",
                desc: "Navigate the corrupt clusters carefully.",
                nodes: [
                    { x: 0.1, y: 0.4, type: 'source' },
                    { x: 0.3, y: 0.4, type: 'corrupt' },
                    { x: 0.3, y: 0.2, type: 'relay' },
                    { x: 0.3, y: 0.7, type: 'relay' },
                    { x: 0.6, y: 0.4, type: 'corrupt' },
                    { x: 0.6, y: 0.7, type: 'relay' },
                    { x: 0.6, y: 0.2, type: 'relay' },
                    { x: 0.85, y: 0.5, type: 'target' }
                ]
            },
            { // Level 6
                wires: 10,
                title: "Level 6: Entanglement",
                desc: "Dense corruption fields detected. Map your route efficiently.",
                nodes: [
                    { x: 0.5, y: 0.5, type: 'source' },
                    { x: 0.3, y: 0.35, type: 'corrupt' },
                    { x: 0.7, y: 0.7, type: 'corrupt' },
                    { x: 0.3, y: 0.7, type: 'relay' },
                    { x: 0.7, y: 0.35, type: 'relay' },
                    { x: 0.5, y: 0.25, type: 'relay' },
                    { x: 0.5, y: 0.75, type: 'relay' },
                    { x: 0.15, y: 0.6, type: 'target' },
                    { x: 0.85, y: 0.5, type: 'target' }
                ]
            },
            { // Level 7 (New)
                wires: 5,
                title: "Level 7: Amplification",
                desc: "NEW MECHANIC: The signal is too weak to reach the target directly. You MUST route the energy through the spinning Green Amplifier node first.",
                nodes: [
                    { x: 0.15, y: 0.5, type: 'source' },
                    { x: 0.5, y: 0.2, type: 'amplifier' },
                    { x: 0.5, y: 0.8, type: 'relay' },
                    { x: 0.85, y: 0.5, type: 'target' }
                ]
            },
            { // Level 8 (New)
                wires: 7,
                title: "Level 8: Capacity Limit",
                desc: "NEW MECHANIC: Orange Limited Relays can ONLY handle 1 outgoing connection. If you tie 2 or more outgoing paths to them, they will overload.",
                nodes: [
                    { x: 0.1, y: 0.5, type: 'source' },
                    { x: 0.3, y: 0.3, type: 'relay' },
                    { x: 0.3, y: 0.7, type: 'limited_relay' },
                    { x: 0.6, y: 0.5, type: 'limited_relay' },
                    { x: 0.85, y: 0.2, type: 'target' },
                    { x: 0.85, y: 0.8, type: 'target' }
                ]
            },
            { // Level 9 (New)
                wires: 9,
                title: "Level 9: Precision Routing",
                desc: "Combine Amplifiers, avoid Corruption, and respect Limited Relays.",
                nodes: [
                    { x: 0.1, y: 0.5, type: 'source' },
                    { x: 0.3, y: 0.5, type: 'limited_relay' },
                    { x: 0.3, y: 0.2, type: 'corrupt' },
                    { x: 0.3, y: 0.8, type: 'corrupt' },
                    { x: 0.5, y: 0.2, type: 'amplifier' },
                    { x: 0.5, y: 0.8, type: 'amplifier' },
                    { x: 0.7, y: 0.5, type: 'corrupt' },
                    { x: 0.85, y: 0.3, type: 'target' },
                    { x: 0.85, y: 0.7, type: 'target' }
                ]
            },
            { // Level 10 (Boss)
                wires: 12,
                title: "Level 10: System Core Override",
                desc: "The final puzzle. Every target requires amplified energy. Limited wires. Perfect routing is essential.",
                nodes: [
                    { x: 0.5, y: 0.5, type: 'source' },
                    { x: 0.25, y: 0.5, type: 'corrupt' },
                    { x: 0.75, y: 0.5, type: 'corrupt' },
                    { x: 0.5, y: 0.25, type: 'limited_relay' },
                    { x: 0.5, y: 0.75, type: 'limited_relay' },
                    { x: 0.35, y: 0.25, type: 'amplifier' },
                    { x: 0.65, y: 0.75, type: 'amplifier' },
                    { x: 0.25, y: 0.75, type: 'relay' },
                    { x: 0.75, y: 0.25, type: 'relay' },
                    { x: 0.15, y: 0.35, type: 'target' },
                    { x: 0.85, y: 0.65, type: 'target' }
                ]
            }
        ];

        this.init();
        this.addEventListeners();
        requestAnimationFrame(() => this.loop());
    }

    init() {
        this.resize();
        window.addEventListener('resize', () => this.resize());
        this.loadLevel(this.currentLevel);
    }

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        // On resize, we should ideally reposition nodes, but for simplicity reloading level works
        if (this.nodes.length > 0) {
            this.loadLevel(this.currentLevel);
        }
    }

    loadLevel(index) {
        if (index >= this.levels.length) {
            alert("Congratulations! You've restored the entire neural network (All 10 Levels)!");
            this.currentLevel = 0;
            index = 0;
        }

        const levelData = this.levels[index];
        this.maxWires = levelData.wires;
        this.wires = [];
        this.nodes = [];
        this.isPlaying = false;
        this.modal.classList.add('hidden');

        // Show info modal
        this.infoTitle.innerText = levelData.title;
        this.infoDesc.innerText = levelData.desc;

        // Check if level requires amplification
        this.requiresAmplification = levelData.nodes.some(n => n.type === 'amplifier');

        // Dynamic Legend
        this.infoLegend.innerHTML = '';
        const typesInLevel = [...new Set(levelData.nodes.map(n => n.type))];
        const legendData = {
            'source': { color: '#00e5ff', text: 'Source (Start)' },
            'target': { color: '#ff0055', text: 'Target (End)' },
            'relay': { color: '#8a8a9e', text: 'Relay (Bridge)' },
            'corrupt': { color: '#ff3300', text: 'Corrupt (Avoid)' },
            'amplifier': { color: '#00ff66', text: 'Amplifier (Must route through)' },
            'limited_relay': { color: '#ffaa00', text: 'Limited Relay (Max 1 outgoing wire)' }
        };

        typesInLevel.forEach(type => {
            if (legendData[type]) {
                const item = document.createElement('div');
                item.className = 'legend-item';
                item.innerHTML = `<div class="legend-node" style="color: ${legendData[type].color}; background: ${legendData[type].color}"></div> <span>${legendData[type].text}</span>`;
                this.infoLegend.appendChild(item);
            }
        });

        this.infoModal.classList.remove('hidden');

        // Create nodes
        levelData.nodes.forEach(n => {
            const x = this.canvas.width * n.x;
            const y = this.canvas.height * n.y;
            this.nodes.push(new Node(x, y, n.type));
        });

        this.updateUI();
    }

    updateUI() {
        this.levelDisplay.innerText = this.currentLevel + 1;
        this.wiresDisplay.innerText = this.maxWires - this.wires.length;

        const btn = document.getElementById('runEnergyBtn');
        btn.innerText = this.isPlaying ? "Powering..." : "Power On";
        btn.classList.toggle('pulse', !this.isPlaying);
    }

    addEventListeners() {
        // Drawing Wires Mechanics
        this.canvas.addEventListener('mousedown', (e) => this.onMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
        this.canvas.addEventListener('mouseup', (e) => this.onMouseUp(e));
        this.canvas.addEventListener('contextmenu', (e) => this.onRightClick(e));

        // UI Buttons
        document.getElementById('resetLevelBtn').addEventListener('click', () => {
            this.loadLevel(this.currentLevel);
        });

        document.getElementById('runEnergyBtn').addEventListener('click', () => {
            if (!this.isPlaying && this.infoModal.classList.contains('hidden')) this.simulateEnergy();
        });

        document.getElementById('startLevelBtn').addEventListener('click', () => {
            this.infoModal.classList.add('hidden');
        });

        // Note: nextLevelBtn listener removed here to fix double level skipping.
        // Handled via onclick inside checkWinCondition.
    }

    // --- Interaction Logic ---
    getNodeAt(x, y) {
        for (let node of this.nodes) {
            const dx = x - node.x;
            const dy = y - node.y;
            if (Math.sqrt(dx * dx + dy * dy) <= node.radius + 10) { // Reduced from 25px back to 10px for tighter precision
                return node;
            }
        }
        return null;
    }

    onMouseDown(e) {
        if (this.isPlaying) return; // Lock if running
        if (this.wires.length >= this.maxWires) return; // Out of wires

        const clickedNode = this.getNodeAt(e.clientX, e.clientY);
        if (clickedNode) {
            this.isDragging = true;
            this.currentWire = new Wire(clickedNode);
            this.wires.push(this.currentWire);
        }
    }

    onMouseMove(e) {
        if (this.isDragging && this.currentWire) {
            // Visual snapping if near node
            const hoverNode = this.getNodeAt(e.clientX, e.clientY);
            if (hoverNode && hoverNode !== this.currentWire.startNode) {
                this.currentWire.tempX = hoverNode.x;
                this.currentWire.tempY = hoverNode.y;
            } else {
                this.currentWire.tempX = e.clientX;
                this.currentWire.tempY = e.clientY;
            }
        }
    }

    onRightClick(e) {
        e.preventDefault();
        if (this.isPlaying) return; // Lock if running

        const clickedNode = this.getNodeAt(e.clientX, e.clientY);
        if (clickedNode) {
            // Filter out all wires connected to this node
            const initialCount = this.wires.length;
            this.wires = this.wires.filter(w => {
                if (w.startNode === clickedNode || w.endNode === clickedNode) {
                    // Sever bidirectional graph connections
                    w.startNode.connectedTo = w.startNode.connectedTo.filter(n => n !== w.endNode);
                    if (w.endNode) w.endNode.connectedTo = w.endNode.connectedTo.filter(n => n !== w.startNode);
                    return false;
                }
                return true;
            });
            if (this.wires.length < initialCount) {
                this.updateUI();
            }
        }
    }

    onMouseUp(e) {
        if (!this.isDragging) return;
        this.isDragging = false;

        const endNode = this.getNodeAt(e.clientX, e.clientY);

        // Validation: must drop on a node, cannot connect to itself, cannot duplicate connections
        const startNode = this.currentWire.startNode;

        let valid = false;
        if (endNode && endNode !== startNode) {
            // Check for duplicate wire
            const isDuplicate = this.wires.some(w =>
                (w !== this.currentWire) &&
                ((w.startNode === startNode && w.endNode === endNode) ||
                    (w.startNode === endNode && w.endNode === startNode))
            );

            if (!isDuplicate) {
                this.currentWire.endNode = endNode;
                // Bidirectional graph connection built for traversal
                startNode.connectedTo.push(endNode);
                endNode.connectedTo.push(startNode);
                valid = true;
            }
        }

        if (!valid) {
            // Drop wire
            this.wires.pop();
        }

        this.currentWire = null;
        this.updateUI();
    }

    // --- Graph Traversal / Game Logic ---
    simulateEnergy() {
        this.isPlaying = true;
        this.updateUI();

        // Recursively or iteratively activate nodes starting from source.
        // We will use a simple BFS (Breadth-First Search) to simulate flow step-by-step

        // Reset all nodes to inactive (except source)
        this.nodes.forEach(n => {
            if (n.type !== 'source') n.isActive = false;
        });
        this.wires.forEach(w => w.isFlowing = false);

        const sourceNodes = this.nodes.filter(n => n.type === 'source');
        // Queue holds objects: {node, isAmplified}
        let queue = sourceNodes.map(n => ({ node: n, isAmplified: false }));
        let visitedNodes = new Map(); // node => maxAmplifiedValue reached it
        sourceNodes.forEach(n => visitedNodes.set(n, false));

        const step = () => {
            if (queue.length === 0) {
                this.checkWinCondition();
                return;
            }

            let nextQueue = [];
            let shortCircuitTriggered = false;
            let overloadTriggered = false;

            for (let qItem of queue) {
                let currentNode = qItem.node;
                let isSignalAmplified = qItem.isAmplified || currentNode.type === 'amplifier';

                // Track outgoing connections from this specific node explicitly
                // A wire is "outgoing" if energy has flowed to the neighbor in THIS tick/simulation
                let outgoingConnections = 0;

                for (let neighbor of currentNode.connectedTo) {
                    // Check if we haven't visited this neighbor OR if we are reaching it now with an amplified signal, superseding a weak signal
                    const prevAmplifiedState = visitedNodes.get(neighbor);
                    if (prevAmplifiedState === undefined || (isSignalAmplified && !prevAmplifiedState)) {

                        outgoingConnections++;

                        visitedNodes.set(neighbor, isSignalAmplified);
                        neighbor.isActive = true;
                        if (isSignalAmplified) neighbor.isAmplified = true;

                        // Activate the wire connecting them
                        const wire = this.wires.find(w =>
                            (w.startNode === currentNode && w.endNode === neighbor) ||
                            (w.startNode === neighbor && w.endNode === currentNode)
                        );
                        if (wire) wire.isFlowing = true;

                        if (neighbor.type === 'corrupt') {
                            shortCircuitTriggered = true;
                        } else {
                            nextQueue.push({ node: neighbor, isAmplified: isSignalAmplified });
                        }
                    }
                }

                // Enforce Limited Relay
                if (currentNode.type === 'limited_relay' && outgoingConnections > 1) {
                    overloadTriggered = true;
                }
            }

            if (shortCircuitTriggered) {
                this.handleFailure("SHORT CIRCUIT DETECTED! Corrupt node active.");
                return;
            }
            if (overloadTriggered) {
                this.handleFailure("OVERLOAD DETECTED! Limited Relay handled too many outgoing connections.");
                return;
            }

            queue = nextQueue;
            setTimeout(step, 500);
        };

        step();
    }

    checkWinCondition() {
        const targets = this.nodes.filter(n => n.type === 'target');
        const allTargetsActive = targets.every(t => t.isActive);

        // Secondary check: If the level REQUIRES amplification, ALL targets must have received amplified signal
        let meetsAmplication = true;
        if (this.requiresAmplification) {
            meetsAmplication = targets.every(t => t.isAmplified);
        }

        if (allTargetsActive && meetsAmplication) {
            setTimeout(() => {
                document.getElementById('levelCompleteModal').querySelector('h2').innerText = "Network Restored!";
                document.getElementById('levelCompleteModal').querySelector('p').innerText = "Energy flow stabilized.";
                document.getElementById('nextLevelBtn').innerText = "Next Level";
                document.getElementById('nextLevelBtn').onclick = () => {
                    this.currentLevel++;
                    this.loadLevel(this.currentLevel);
                };
                this.modal.classList.remove('hidden');
            }, 800);
        } else {
            if (allTargetsActive && !meetsAmplication) {
                this.handleFailure("INSUFFICIENT SIGNAL STRENGTH. Must route through an Amplifier.");
            } else {
                this.handleFailure("ENERGY FAILED TO REACH ALL TARGETS.");
            }
        }
    }

    handleFailure(reasonText) {
        setTimeout(() => {
            document.getElementById('levelCompleteModal').querySelector('h2').innerText = "System Failure";
            document.getElementById('levelCompleteModal').querySelector('h2').style.color = "#ff0055";
            document.getElementById('levelCompleteModal').querySelector('p').innerText = reasonText;
            document.getElementById('nextLevelBtn').innerText = "Try Again";
            document.getElementById('nextLevelBtn').onclick = () => {
                // Reset failure styling
                document.getElementById('levelCompleteModal').querySelector('h2').style.color = "";
                this.loadLevel(this.currentLevel);
            };
            this.modal.classList.remove('hidden');

            this.isPlaying = false;
            this.updateUI();
        }, 1000);
    }

    loop() {
        // Dark transparent background for slight trail effect
        this.ctx.fillStyle = 'rgba(7, 7, 10, 0.4)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw connections
        this.wires.forEach(w => w.draw(this.ctx));

        // Draw nodes
        this.nodes.forEach(n => n.draw(this.ctx));

        requestAnimationFrame(() => this.loop());
    }
}

// Boot game
window.onload = () => {
    new Game();
};
