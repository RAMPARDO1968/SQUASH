/* ==========================================================================
   Anti-Gravity Roach Smasher - JavaScript Game Engine (Web Prototype)
   ========================================================================== */

// 1. Web Audio API Synthesizer (Zero asset dependencies!)
let audioCtx = null;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
}

function playSound(type) {
    if (!document.getElementById('sound-toggle').checked) return;
    try {
        initAudio();
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }

        const now = audioCtx.currentTime;

        if (type === 'tap' || type === 'standard') {
            // Thump component (low triangle sweep)
            const oscThump = audioCtx.createOscillator();
            const gainThump = audioCtx.createGain();
            oscThump.connect(gainThump);
            gainThump.connect(audioCtx.destination);
            
            oscThump.type = 'triangle';
            oscThump.frequency.setValueAtTime(150, now);
            oscThump.frequency.exponentialRampToValueAtTime(40, now + 0.15);
            gainThump.gain.setValueAtTime(0.45, now);
            gainThump.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
            
            // Cellophane crinkle component (high-pass white noise burst)
            const bufferSize = audioCtx.sampleRate * 0.18; // 0.18s burst
            const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1; // White noise
            }
            
            const noiseNode = audioCtx.createBufferSource();
            noiseNode.buffer = buffer;
            
            const filterNode = audioCtx.createBiquadFilter();
            filterNode.type = 'highpass';
            filterNode.frequency.setValueAtTime(3200, now); // Cut out low-end rumble
            filterNode.Q.setValueAtTime(2.5, now); // Add resonance spike
            
            const gainNoise = audioCtx.createGain();
            gainNoise.gain.setValueAtTime(0.85, now);
            gainNoise.gain.exponentialRampToValueAtTime(0.01, now + 0.18);
            
            noiseNode.connect(filterNode);
            filterNode.connect(gainNoise);
            gainNoise.connect(audioCtx.destination);
            
            oscThump.start(now);
            oscThump.stop(now + 0.15);
            noiseNode.start(now);
            noiseNode.stop(now + 0.18);
        } else if (type === 'golden') {
            // Shiny major arpeggio
            const freqs = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
            freqs.forEach((freq, idx) => {
                const noteOsc = audioCtx.createOscillator();
                const noteGain = audioCtx.createGain();
                noteOsc.type = 'triangle';
                noteOsc.connect(noteGain);
                noteGain.connect(audioCtx.destination);
                
                const noteTime = now + (idx * 0.08);
                noteOsc.frequency.setValueAtTime(freq, noteTime);
                noteGain.gain.setValueAtTime(0.18, noteTime);
                noteGain.gain.exponentialRampToValueAtTime(0.01, noteTime + 0.3);
                
                noteOsc.start(noteTime);
                noteOsc.stop(noteTime + 0.3);
            });
        } else if (type === 'escape') {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(180, now);
            osc.frequency.linearRampToValueAtTime(110, now + 0.22);
            gain.gain.setValueAtTime(0.12, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.22);
            osc.start(now);
            osc.stop(now + 0.22);
        } else if (type === 'win') {
            const melody = [
                { f: 261.63, t: 0 },
                { f: 329.63, t: 0.1 },
                { f: 392.00, t: 0.2 },
                { f: 523.25, t: 0.3 },
                { f: 392.00, t: 0.4 },
                { f: 523.25, t: 0.5 },
                { f: 659.25, t: 0.6 },
                { f: 783.99, t: 0.7 },
                { f: 1046.50, t: 0.8 }
            ];
            melody.forEach(item => {
                const noteOsc = audioCtx.createOscillator();
                const noteGain = audioCtx.createGain();
                noteOsc.type = 'sine';
                noteOsc.connect(noteGain);
                noteGain.connect(audioCtx.destination);
                
                const noteTime = now + item.t;
                noteOsc.frequency.setValueAtTime(item.f, noteTime);
                noteGain.gain.setValueAtTime(0.12, noteTime);
                noteGain.gain.exponentialRampToValueAtTime(0.01, noteTime + 0.35);
                
                noteOsc.start(noteTime);
                noteOsc.stop(noteTime + 0.35);
            });
        } else if (type === 'gameover') {
            const notes = [392.00, 349.23, 311.13, 261.63];
            notes.forEach((freq, idx) => {
                const noteOsc = audioCtx.createOscillator();
                const noteGain = audioCtx.createGain();
                noteOsc.type = 'sawtooth';
                noteOsc.connect(noteGain);
                noteGain.connect(audioCtx.destination);
                
                const noteTime = now + (idx * 0.18);
                noteOsc.frequency.setValueAtTime(freq, noteTime);
                noteGain.gain.setValueAtTime(0.12, noteTime);
                noteGain.gain.exponentialRampToValueAtTime(0.01, noteTime + 0.4);
                
                noteOsc.start(noteTime);
                noteOsc.stop(noteTime + 0.4);
            });
        }
    } catch (e) {
        console.warn('Audio Synth Error:', e);
    }
}

// 2. Class Definitions
class Roach {
    constructor(canvas, type, level) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.type = type; // 'standard' or 'golden'
        
        // Scale dimensions
        this.width = 30;
        this.height = 45;
        this.radius = 22; // Hitbox radius
        
        // Progression speed formula
        const baseSpeed = 2.0 + (level - 1) * 0.25;
        this.speed = this.type === 'golden' ? baseSpeed * 1.8 : baseSpeed;
        
        // Colors
        this.bodyColor = this.type === 'golden' ? '#ffdf00' : '#8B4513';
        this.legColor = this.type === 'golden' ? '#daa520' : '#5c2d0c';
        
        // Coordinate state
        this.spawnOffScreen();
        
        // Pathing Waypoints (Generates erratic coordinate nodes)
        this.waypoints = [];
        const numWaypoints = Math.floor(Math.random() * 3) + 3; // 3-5 waypoints
        for (let i = 0; i < numWaypoints; i++) {
            this.waypoints.push({
                x: Math.random() * (canvas.width - 80) + 40,
                y: Math.random() * (canvas.height - 180) + 90
            });
        }
        
        // Final exit coordinate offscreen
        this.waypoints.push(this.getRandomOffScreenPoint());
        this.currentWaypointIndex = 0;
        this.isFinished = false;
        
        this.rotation = 0;
        this.legsPhase = 0;
    }
    
    spawnOffScreen() {
        const pt = this.getRandomOffScreenPoint();
        this.x = pt.x;
        this.y = pt.y;
    }
    
    getRandomOffScreenPoint() {
        const buffer = 60;
        const edge = Math.floor(Math.random() * 4);
        switch (edge) {
            case 0: return { x: Math.random() * this.canvas.width, y: -buffer }; // Top
            case 1: return { x: Math.random() * this.canvas.width, y: this.canvas.height + buffer }; // Bottom
            case 2: return { x: -buffer, y: Math.random() * this.canvas.height }; // Left
            default: return { x: this.canvas.width + buffer, y: Math.random() * this.canvas.height }; // Right
        }
    }
    
    update() {
        if (this.isFinished) return;
        
        const target = this.waypoints[this.currentWaypointIndex];
        const dx = target.x - this.x;
        const dy = target.y - this.y;
        const dist = Math.hypot(dx, dy);
        
        if (dist < 8) {
            // Advanced to next waypoint target
            this.currentWaypointIndex++;
            if (this.currentWaypointIndex >= this.waypoints.length) {
                this.isFinished = true; // Exited the boundary
            }
        } else {
            // Move towards waypoint coordinate
            this.x += (dx / dist) * this.speed;
            this.y += (dy / dist) * this.speed;
            
            // Adjust rotation angle towards heading vector
            const targetRotation = Math.atan2(dy, dx) + Math.PI / 2;
            
            // Interpolate rotation angle to avoid jarring angle flips
            let diff = targetRotation - this.rotation;
            while (diff < -Math.PI) diff += Math.PI * 2;
            while (diff > Math.PI) diff -= Math.PI * 2;
            this.rotation += diff * 0.15;
            
            // Leg wiggle frequency proportional to travel speed
            this.legsPhase += this.speed * 0.15;
        }
    }
    
    draw() {
        this.ctx.save();
        this.ctx.translate(this.x, this.y);
        this.ctx.rotate(this.rotation);
        
        // 1. Draw Legs (6 wiggle segments)
        this.ctx.strokeStyle = this.legColor;
        this.ctx.lineWidth = 2.5;
        this.ctx.lineCap = 'round';
        
        const legPositionsY = [-this.height * 0.1, this.height * 0.05, this.height * 0.2];
        const wiggleFactor = Math.sin(this.legsPhase) * 6;
        
        legPositionsY.forEach((y, idx) => {
            const sideFactor = idx % 2 === 0 ? 1 : -1;
            
            // Left leg
            this.ctx.beginPath();
            this.ctx.moveTo(-this.width * 0.3, y);
            this.ctx.quadraticCurveTo(
                -this.width * 0.7, y - 5, 
                -this.width * 0.9 - (sideFactor * wiggleFactor), y + (sideFactor * wiggleFactor)
            );
            this.ctx.stroke();
            
            // Right leg
            this.ctx.beginPath();
            this.ctx.moveTo(this.width * 0.3, y);
            this.ctx.quadraticCurveTo(
                this.width * 0.7, y - 5, 
                this.width * 0.9 + (sideFactor * wiggleFactor), y - (sideFactor * wiggleFactor)
            );
            this.ctx.stroke();
        });
        
        // 2. Draw Antennae (Wiggling dynamically based on legsPhase)
        this.ctx.strokeStyle = this.legColor;
        this.ctx.lineWidth = 1.5;
        
        const antennaWiggle = Math.sin(this.legsPhase * 1.2) * 5;
        
        // Left
        this.ctx.beginPath();
        this.ctx.moveTo(-this.width * 0.15, -this.height * 0.35);
        this.ctx.quadraticCurveTo(
            -this.width * 0.45 + (antennaWiggle * 0.5), -this.height * 0.6, 
            -this.width * 0.6 + antennaWiggle, -this.height * 0.75
        );
        this.ctx.stroke();
        
        // Right
        this.ctx.beginPath();
        this.ctx.moveTo(this.width * 0.15, -this.height * 0.35);
        this.ctx.quadraticCurveTo(
            this.width * 0.45 + (antennaWiggle * 0.5), -this.height * 0.6, 
            this.width * 0.6 - antennaWiggle, -this.height * 0.75
        );
        this.ctx.stroke();
        
        // 3. Draw Body carapace
        this.ctx.fillStyle = this.bodyColor;
        
        // Outer body shadow/glow if golden
        if (this.type === 'golden') {
            this.ctx.shadowColor = '#ffe600';
            this.ctx.shadowBlur = 8;
        }
        
        // Main oval shell
        this.ctx.beginPath();
        this.ctx.ellipse(0, this.height * 0.05, this.width * 0.35, this.height * 0.35, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Head
        this.ctx.beginPath();
        this.ctx.ellipse(0, -this.height * 0.3, this.width * 0.22, this.height * 0.1, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Shine/High-spec details
        if (this.type === 'golden') {
            this.ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
            this.ctx.beginPath();
            this.ctx.ellipse(-this.width * 0.1, -this.height * 0.1, 2, 8, -0.3, 0, Math.PI * 2);
            this.ctx.fill();
        }
        
        this.ctx.restore();
    }
    
    checkHit(tapX, tapY) {
        // Simple radial collision bounds
        const dist = Math.hypot(this.x - tapX, this.y - tapY);
        return dist <= this.radius;
    }
}

class Splatter {
    constructor(ctx, x, y, isGolden) {
        this.ctx = ctx;
        this.x = x;
        this.y = y;
        this.isGolden = isGolden;
        this.life = 1.0; // Decay rate
        this.particles = [];
        
        const color = this.isGolden ? '#f6bd60' : '#2e8b57';
        
        // Generate splatter droplet structures
        for (let i = 0; i < 12; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 4 + 2;
            this.particles.push({
                x: this.x,
                y: this.y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: Math.random() * 3 + 2,
                color: color
            });
        }
    }
    
    update() {
        this.life -= 0.04;
        this.particles.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.vx *= 0.94; // Friction
            p.vy *= 0.94;
        });
    }
    
    draw() {
        if (this.life <= 0) return;
        
        this.ctx.save();
        this.ctx.globalAlpha = this.life;
        
        this.particles.forEach(p => {
            this.ctx.fillStyle = p.color;
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            this.ctx.fill();
        });
        
        this.ctx.restore();
    }
}

// 3. State Management & Event Loops
const Game = {
    canvas: null,
    ctx: null,
    level: 1,
    score: 0,
    remaining: 0,
    lives: 3,
    state: 'menu', // 'menu', 'playing', 'win', 'fail'
    
    roaches: [],
    splatters: [],
    
    bestLevel: 1,
    bestScore: 0,
    
    init() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
        
        // Load High scores
        this.bestLevel = parseInt(localStorage.getItem('RoachSmasher_BestLevel')) || 1;
        this.bestScore = parseInt(localStorage.getItem('RoachSmasher_BestScore')) || 0;
        this.updateRecordPanel();
        
        // DOM Listeners
        document.getElementById('start-btn').addEventListener('click', () => {
            playSound('tap');
            this.startGame();
        });
        
        document.getElementById('next-level-btn').addEventListener('click', () => {
            playSound('tap');
            this.startNextLevel();
        });
        
        document.getElementById('retry-btn').addEventListener('click', () => {
            playSound('tap');
            this.startGame();
        });
        
        document.getElementById('menu-btn').addEventListener('click', () => {
            playSound('tap');
            this.showMenu();
        });
        
        this.canvas.addEventListener('mousedown', (e) => this.handleTap(e));
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.handleTap(e.touches[0]);
        });
        
        // Start animation loop
        this.tick();
    },
    
    resizeCanvas() {
        const parent = this.canvas.parentElement;
        this.canvas.width = parent.clientWidth;
        this.canvas.height = parent.clientHeight;
    },
    
    updateRecordPanel() {
        document.getElementById('best-level-val').textContent = this.bestLevel;
        document.getElementById('best-score-val').textContent = this.bestScore;
    },
    
    startGame() {
        this.level = 1;
        this.score = 0;
        this.lives = 3;
        this.state = 'playing';
        this.roaches = [];
        this.splatters = [];
        
        this.hideAllOverlays();
        this.setupLevel();
    },
    
    setupLevel() {
        this.roaches = [];
        this.remaining = this.level;
        
        // Update DOM displays
        document.getElementById('level-val').textContent = this.level;
        document.getElementById('remaining-val').textContent = this.remaining;
        document.getElementById('score-val').textContent = this.score;
        this.updateHearts();
        
        // 15% Chance of Golden Roach spawning
        const spawnGolden = Math.random() < 0.15;
        const spawnList = [];
        
        if (spawnGolden) {
            spawnList.push('golden');
            for (let i = 1; i < this.level; i++) {
                spawnList.push('standard');
            }
        } else {
            for (let i = 0; i < this.level; i++) {
                spawnList.push('standard');
            }
        }
        
        // Spawn after brief delay
        spawnList.forEach((type, idx) => {
            setTimeout(() => {
                if (this.state === 'playing') {
                    this.roaches.push(new Roach(this.canvas, type, this.level));
                }
            }, idx * 400);
        });
    },
    
    updateHearts() {
        const box = document.getElementById('lives-box');
        box.innerHTML = '';
        for (let i = 0; i < 3; i++) {
            const heart = document.createElement('i');
            heart.className = `fa-solid fa-heart ${i < this.lives ? 'active' : ''}`;
            box.appendChild(heart);
        }
    },
    
    handleTap(e) {
        if (this.state !== 'playing') return;
        
        const rect = this.canvas.getBoundingClientRect();
        const tapX = e.clientX - rect.left;
        const tapY = e.clientY - rect.top;
        
        // Hit-test cockroaches
        for (let i = this.roaches.length - 1; i >= 0; i--) {
            const roach = this.roaches[i];
            if (roach.checkHit(tapX, tapY)) {
                // Smashed successfully!
                this.roaches.splice(i, 1);
                
                // Add splatter effect
                this.splatters.push(new Splatter(this.ctx, roach.x, roach.y, roach.type === 'golden'));
                
                // Play Synth Sound
                playSound(roach.type);
                
                // Score updates
                const value = roach.type === 'golden' ? 5 : 1;
                this.score += value;
                document.getElementById('score-val').textContent = this.score;
                
                if (roach.type === 'golden') {
                    // Golden roach instantly completes the level
                    this.remaining = 0;
                    this.handleLevelWin();
                } else {
                    this.remaining = Math.max(0, this.remaining - 1);
                    document.getElementById('remaining-val').textContent = this.remaining;
                    if (this.remaining === 0) {
                        this.handleLevelWin();
                    }
                }
                break; // Tap hit one roach max
            }
        }
    },
    
    handleLevelWin() {
        this.state = 'win';
        playSound('win');
        
        // Update high scores
        this.level++;
        if (this.level > this.bestLevel) {
            this.bestLevel = this.level;
            localStorage.setItem('RoachSmasher_BestLevel', this.bestLevel);
        }
        if (this.score > this.bestScore) {
            this.bestScore = this.score;
            localStorage.setItem('RoachSmasher_BestScore', this.bestScore);
        }
        this.updateRecordPanel();
        
        // Display Level Win Modal
        document.getElementById('win-overlay').classList.add('overlayactive');
    },
    
    startNextLevel() {
        this.state = 'playing';
        this.hideAllOverlays();
        this.setupLevel();
    },
    
    handleEscape(roach) {
        if (roach.type === 'standard') {
            this.lives = Math.max(0, this.lives - 1);
            this.updateHearts();
            playSound('escape');
            
            if (this.lives === 0) {
                this.handleGameOver();
            } else {
                // Respawn replacement standard roach so user doesn't block progression
                this.roaches.push(new Roach(this.canvas, 'standard', this.level));
            }
        } else {
            // Golden roach escapes. No life penalty, but it is gone.
            // Check win conditions
            if (this.remaining === 0) {
                this.handleLevelWin();
            }
        }
    },
    
    handleGameOver() {
        this.state = 'fail';
        playSound('gameover');
        
        // Final score persistence check
        if (this.score > this.bestScore) {
            this.bestScore = this.score;
            localStorage.setItem('RoachSmasher_BestScore', this.bestScore);
        }
        this.updateRecordPanel();
        
        document.getElementById('final-score-val').textContent = this.score;
        document.getElementById('fail-overlay').classList.add('overlayactive');
    },
    
    showMenu() {
        this.state = 'menu';
        this.hideAllOverlays();
        document.getElementById('menu-overlay').classList.add('overlayactive');
    },
    
    hideAllOverlays() {
        const overlays = document.querySelectorAll('.overlay, #menu-overlay');
        overlays.forEach(o => o.classList.remove('overlayactive'));
    },
    
    tick() {
        // Render tick loop
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 1. Update & Render splatters
        for (let i = this.splatters.length - 1; i >= 0; i--) {
            const s = this.splatters[i];
            s.update();
            s.draw();
            if (s.life <= 0) {
                this.splatters.splice(i, 1);
            }
        }
        
        // 2. Update & Render cockroaches
        if (this.state === 'playing') {
            for (let i = this.roaches.length - 1; i >= 0; i--) {
                const r = this.roaches[i];
                r.update();
                r.draw();
                
                if (r.isFinished) {
                    this.roaches.splice(i, 1);
                    this.handleEscape(r);
                }
            }
        }
        
        requestAnimationFrame(() => this.tick());
    }
};

window.onload = () => Game.init();
