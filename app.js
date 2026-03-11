class Node {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type; // 'source', 'target', 'relay'
        this.radius = type === 'source' ? 20 : (type === 'target' ? 18 : 12);
        this.connectedTo = [];
        this.isActive = type === 'source'; // Only source is active by default
        this.pulsePhase = Math.random() * Math.PI * 2;
    }

    draw(ctx) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);

        // Core color based on type & active state
        let color = '#555'; // default inactive
        if (this.type === 'source') color = '#00e5ff';
        else if (this.type === 'target') color = this.isActive ? '#00e5ff' : '#ff0055';
        else if (this.type === 'relay') color = this.isActive ? '#00e5ff' : '#8a8a9e';

        ctx.fillStyle = color;
        ctx.fill();

        // Glow effect
        if (this.isActive || this.type === 'target') {
            ctx.shadowBlur = this.isActive ? 25 + Math.sin(this.pulsePhase) * 10 : 15;
            ctx.shadowColor = color;
            ctx.fill(); // fill again to apply shadow
            ctx.shadowBlur = 0; // reset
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
        this.flowProgress = 0;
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
            const flowX = this.startNode.x + (endX - this.startNode.x) * this.flowProgress;
            const flowY = this.startNode.y + (endY - this.startNode.y) * this.flowProgress;
            
            ctx.beginPath();
            ctx.arc(flowX, flowY, 5, 0, Math.PI * 2);
            ctx.fillStyle = '#fff';
            ctx.shadowBlur = 10;
            ctx.shadowColor = '#fff';
            ctx.fill();
            ctx.shadowBlur = 0;

            this.flowProgress += 0.02;
            if (this.flowProgress > 1) this.flowProgress = 0;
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
        
        // Levels definition: array of node configurations [x, y, type]
        // Coordinates are percentages (0-1) to be responsive
        this.levels = [
            { // Level 1 (Easy)
                wires: 3,
                nodes: [
                    {x: 0.2, y: 0.5, type: 'source'},
                    {x: 0.5, y: 0.5, type: 'relay'},
                    {x: 0.8, y: 0.5, type: 'target'}
                ]
            },
            { // Level 2
                wires: 4,
                nodes: [
                    {x: 0.15, y: 0.5, type: 'source'},
                    {x: 0.4, y: 0.2, type: 'relay'},
                    {x: 0.4, y: 0.8, type: 'relay'},
                    {x: 0.85, y: 0.5, type: 'target'}
                ]
            },
            { // Level 3 (Hard)
                wires: 6,
                nodes: [
                    {x: 0.1, y: 0.2, type: 'source'},
                    {x: 0.3, y: 0.5, type: 'relay'},
                    {x: 0.5, y: 0.2, type: 'relay'},
                    {x: 0.7, y: 0.7, type: 'relay'},
                    {x: 0.9, y: 0.2, type: 'target'},
                    {x: 0.9, y: 0.8, type: 'target'}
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
        if(this.nodes.length > 0) {
            this.loadLevel(this.currentLevel); 
        }
    }

    loadLevel(index) {
        if (index >= this.levels.length) {
            // Game beaten
            alert("Congratulations! You've restored the entire neural network!");
            this.currentLevel = 0;
            index = 0;
        }

        const levelData = this.levels[index];
        this.maxWires = levelData.wires;
        this.wires = [];
        this.nodes = [];
        this.isPlaying = false;
        this.modal.classList.add('hidden');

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

        // UI Buttons
        document.getElementById('resetLevelBtn').addEventListener('click', () => {
             this.loadLevel(this.currentLevel);
        });

        document.getElementById('runEnergyBtn').addEventListener('click', () => {
            if(!this.isPlaying) this.simulateEnergy();
        });

        document.getElementById('nextLevelBtn').addEventListener('click', () => {
            this.currentLevel++;
            this.loadLevel(this.currentLevel);
        });
    }

    // --- Interaction Logic ---
    getNodeAt(x, y) {
        for (let node of this.nodes) {
            const dx = x - node.x;
            const dy = y - node.y;
            if (Math.sqrt(dx * dx + dy * dy) <= node.radius + 10) { // 10px buffer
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
            this.currentWire.tempX = e.clientX;
            this.currentWire.tempY = e.clientY;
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
        let queue = [...sourceNodes];
        let visitedNodes = new Set(sourceNodes);

        const step = () => {
            if (queue.length === 0) {
                this.checkWinCondition();
                return;
            }

            let nextQueue = [];
            
            for (let currentNode of queue) {
                // Find wires connected to this node that lead to unvisited nodes
                for (let neighbor of currentNode.connectedTo) {
                    if (!visitedNodes.has(neighbor)) {
                        visitedNodes.add(neighbor);
                        neighbor.isActive = true;
                        nextQueue.push(neighbor);

                        // Activate the wire connecting them
                        const wire = this.wires.find(w => 
                            (w.startNode === currentNode && w.endNode === neighbor) ||
                            (w.startNode === neighbor && w.endNode === currentNode)
                        );
                        if (wire) wire.isFlowing = true;
                    }
                }
            }

            queue = nextQueue;
            // Delay next step for visual effect
            setTimeout(step, 500);
        };

        step();
    }

    checkWinCondition() {
        const targets = this.nodes.filter(n => n.type === 'target');
        const allTargetsActive = targets.every(t => t.isActive);

        if (allTargetsActive) {
            setTimeout(() => {
                this.modal.classList.remove('hidden');
            }, 800);
        } else {
            // Failed
            setTimeout(() => {
                this.isPlaying = false;
                this.updateUI();
                // Reset energy visually
                this.nodes.forEach(n => { if (n.type !== 'source') n.isActive = false; });
                this.wires.forEach(w => w.isFlowing = false);
            }, 1500);
        }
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
