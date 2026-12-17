/* =========================================
   FILAMENT COMMUTATOR
   Complete 2D Game Engine
   Updated Version - Commit 4
========================================= */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const menuScreen = document.querySelector(".menu-screen");
const gameScreen = document.getElementById("gameScreen");

const startButton = document.getElementById("startButton");
const instructionsButton = document.getElementById("instructionsButton");
const instructionsPanel = document.getElementById("instructionsPanel");

const levelLabel = document.getElementById("levelLabel");
const gameStatus = document.getElementById("gameStatus");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;

let gameRunning = false;
let gameEnded = false;
let gameWon = false;
let currentLevel = 1;

let score = 0;
let timeLeft = 120;
let currentFlow = 0;
let anodeTemperature = 25;
let rotorAngle = 0;
let electricityPulse = 0;
let playerWalk = 0;
let lastTime = 0;
let animationFrame = 0;
let levelTransitionTimer = null;

let commutatorActive = false;
let message = "SYSTEM READY";
let messageTimer = 0;

const keys = {};

const player = {
    x: 110,
    y: 260,
    width: 34,
    height: 42,
    speed: 220
};

const commutator = {
    x: 420,
    y: 270,
    radius: 43
};

const rotor = {
    x: 420,
    y: 135,
    radius: 38
};

const anodes = [
    { x: 260, y: 140, radius: 24 },
    { x: 580, y: 390, radius: 24 }
];

let targets = [];
let particles = [];

/* =========================================
   SOUND EFFECTS
========================================= */

let audioContext = null;

function initializeAudio() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) return;

    if (!audioContext) {
        audioContext = new AudioContextClass();
    }

    if (audioContext.state === "suspended") {
        audioContext.resume();
    }
}

function playTone(frequency, duration, type = "sine", volume = 0.045, endFrequency = null) {
    if (!audioContext) return;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const now = audioContext.currentTime;

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);

    if (endFrequency !== null) {
        oscillator.frequency.exponentialRampToValueAtTime(
            Math.max(1, endFrequency),
            now + duration
        );
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
}

function playCommutatorSound(isActive) {
    if (isActive) {
        playTone(520, 0.12, "square", 0.035, 760);
        playTone(780, 0.16, "sine", 0.025, 980);
    } else {
        playTone(480, 0.18, "triangle", 0.035, 220);
    }
}

function playTargetCompleteSound(targetIndex) {
    const baseFrequency = targetIndex === 0 ? 660 : 790;

    playTone(baseFrequency, 0.16, "sine", 0.045, baseFrequency * 1.35);
    playTone(baseFrequency * 1.5, 0.22, "triangle", 0.035, baseFrequency * 1.8);
}

function playLevelCompleteSound() {
    playTone(523, 0.18, "sine", 0.045);
    setTimeout(() => playTone(659, 0.18, "sine", 0.045), 150);
    setTimeout(() => playTone(784, 0.30, "sine", 0.05), 300);
}

function playGameEndSound(won) {
    if (won) {
        playTone(523, 0.20, "sine", 0.05);
        setTimeout(() => playTone(659, 0.20, "sine", 0.05), 180);
        setTimeout(() => playTone(784, 0.35, "sine", 0.05), 360);
    } else {
        playTone(300, 0.25, "sawtooth", 0.035, 180);
        setTimeout(() => playTone(170, 0.40, "triangle", 0.04, 90), 220);
    }
}

/* =========================================
   LEVEL SETUP
========================================= */

function setupLevel(level) {
    currentLevel = level;

    score = 0;
    currentFlow = 0;
    anodeTemperature = 25;
    rotorAngle = 0;
    electricityPulse = 0;
    playerWalk = 0;

    commutatorActive = false;
    gameEnded = false;
    gameWon = false;

    player.x = 110;
    player.y = 260;

    particles = [];

    if (level === 1) {
        timeLeft = 120;

        targets = [
            {
                x: 770,
                y: 270,
                width: 75,
                height: 105,
                progress: 0,
                required: 100
            }
        ];

    } else {
        timeLeft = 100;

        targets = [
            {
                x: 770,
                y: 155,
                width: 75,
                height: 105,
                progress: 0,
                required: 100
            },
            {
                x: 770,
                y: 390,
                width: 75,
                height: 105,
                progress: 0,
                required: 100
            }
        ];
    }

    targets.forEach((target) => {
        target.soundPlayed = false;
    });

    levelLabel.textContent = "LEVEL " + level;
    gameStatus.textContent = "SYSTEM READY";

    message = "LEVEL " + level + " - RESTORE POWER";
    messageTimer = 3;
}

/* =========================================
   START GAME
========================================= */

startButton.addEventListener("click", () => {
    initializeAudio();
    clearTimeout(levelTransitionTimer);
    cancelAnimationFrame(animationFrame);

    menuScreen.style.display = "none";
    gameScreen.classList.add("active");

    setupLevel(1);

    gameRunning = true;
    lastTime = performance.now();

    animationFrame = requestAnimationFrame(gameLoop);
});

/* =========================================
   INSTRUCTIONS
========================================= */

instructionsButton.addEventListener("click", () => {
    instructionsPanel.classList.toggle("show");
});

/* =========================================
   KEYBOARD CONTROLS
========================================= */

window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();

    if (
        ["arrowup", "arrowdown", "arrowleft", "arrowright", " "]
        .includes(key)
    ) {
        event.preventDefault();
    }

    keys[key] = true;

    if (
        (key === "e" || key === " ") &&
        gameRunning &&
        !gameEnded
    ) {
        toggleCommutator();
    }

    if (key === "r" && gameEnded) {
        restartCurrentLevel();
    }
});

window.addEventListener("keyup", (event) => {
    keys[event.key.toLowerCase()] = false;
});

/* =========================================
   MOUSE CONTROL
========================================= */

canvas.addEventListener("click", (event) => {
    const rect = canvas.getBoundingClientRect();

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const mouseX = (event.clientX - rect.left) * scaleX;
    const mouseY = (event.clientY - rect.top) * scaleY;

    if (gameEnded) {
        if (
            mouseX >= 340 &&
            mouseX <= 560 &&
            mouseY >= 375 &&
            mouseY <= 435
        ) {
            restartCurrentLevel();
        }

        return;
    }

    if (!gameRunning) return;

    const distance = Math.hypot(
        mouseX - commutator.x,
        mouseY - commutator.y
    );

    if (distance <= commutator.radius + 15) {
        toggleCommutator();
    }
});

/* =========================================
   COMMUTATOR MECHANISM
========================================= */

function toggleCommutator() {
    const distance = Math.hypot(
        player.x + player.width / 2 - commutator.x,
        player.y + player.height / 2 - commutator.y
    );

    if (distance <= 115) {
        commutatorActive = !commutatorActive;

        initializeAudio();
        playCommutatorSound(commutatorActive);

        message = commutatorActive
            ? "COMMUTATOR ACTIVATED"
            : "COMMUTATOR DEACTIVATED";

        messageTimer = 1.5;

        gameStatus.textContent = commutatorActive
            ? "POWER CONNECTED"
            : "POWER DISCONNECTED";

    } else {
        message = "MOVE CLOSER TO COMMUTATOR";
        messageTimer = 1.5;
    }
}

/* =========================================
   PLAYER MOVEMENT
========================================= */

function movePlayer(deltaTime) {
    let dx = 0;
    let dy = 0;

    if (keys["w"] || keys["arrowup"]) dy -= 1;
    if (keys["s"] || keys["arrowdown"]) dy += 1;
    if (keys["a"] || keys["arrowleft"]) dx -= 1;
    if (keys["d"] || keys["arrowright"]) dx += 1;

    const moving = dx !== 0 || dy !== 0;

    if (moving) {
        const length = Math.hypot(dx, dy);

        dx /= length;
        dy /= length;

        player.x += dx * player.speed * deltaTime;
        player.y += dy * player.speed * deltaTime;

        playerWalk += deltaTime * 12;
    }

    player.x = Math.max(
        12,
        Math.min(WIDTH - player.width - 12, player.x)
    );

    player.y = Math.max(
        85,
        Math.min(HEIGHT - player.height - 15, player.y)
    );
}

/* =========================================
   GAME SYSTEM UPDATE
========================================= */

function updateGame(deltaTime) {
    if (!gameRunning || gameEnded) return;

    movePlayer(deltaTime);

    rotorAngle += deltaTime * (commutatorActive ? 2.8 : 1.2);
    electricityPulse += deltaTime * 8;

    timeLeft -= deltaTime;

    if (commutatorActive) {
        currentFlow += 25 * deltaTime;
        anodeTemperature += 8 * deltaTime;

    } else {
        currentFlow -= 18 * deltaTime;
        anodeTemperature -= 17 * deltaTime;
        anodeTemperature -= 5 * deltaTime;
    }

    currentFlow = Math.max(
        0,
        Math.min(100, currentFlow)
    );

    if (commutatorActive && currentFlow > 75) {
        anodeTemperature += 8 * deltaTime;
    }

    anodeTemperature = Math.max(
        20,
        Math.min(100, anodeTemperature)
    );

    // Independent output progress
    if (commutatorActive && currentFlow >= 30) {
        targets.forEach((target) => {
            const rate = currentLevel === 1 ? 22 : 13;

            target.progress += rate * deltaTime;

            target.progress = Math.min(
                target.required,
                target.progress
            );

            if (target.progress >= target.required && !target.soundPlayed) {
                target.soundPlayed = true;
                playTargetCompleteSound(targets.indexOf(target));
            }
        });
    }

    score = Math.floor(
        targets.reduce((total, target) => {
            return total + target.progress;
        }, 0)
    );

    updateParticles(deltaTime);

    if (messageTimer > 0) {
        messageTimer -= deltaTime;
    }

    if (anodeTemperature >= 100) {
        endGame(false, "ANODE OVERHEATED");
        return;
    }

    if (timeLeft <= 0) {
        endGame(false, "TIME EXPIRED");
        return;
    }

    const allTargetsComplete = targets.every(
        target => target.progress >= target.required
    );

    if (allTargetsComplete) {
        if (currentLevel === 1) {
            gameRunning = false;

            message = "LEVEL 1 COMPLETE";
            messageTimer = 3;

            playLevelCompleteSound();

            gameStatus.textContent = "LEVEL 1 COMPLETE";

            drawGame();

            clearTimeout(levelTransitionTimer);

            levelTransitionTimer = setTimeout(() => {
                if (gameEnded) return;

                cancelAnimationFrame(animationFrame);

                setupLevel(2);

                gameRunning = true;
                lastTime = performance.now();

                animationFrame = requestAnimationFrame(gameLoop);

            }, 1800);

        } else {
            endGame(true, "ALL OUTPUTS RESTORED");
        }
    }
}

/* =========================================
   ELECTRICITY PARTICLES
========================================= */

function updateParticles(deltaTime) {
    if (commutatorActive && Math.random() < 0.7) {
        particles.push({
            x: commutator.x + (Math.random() - 0.5) * 18,
            y: commutator.y + (Math.random() - 0.5) * 18,
            vx: (Math.random() - 0.5) * 90,
            vy: (Math.random() - 0.5) * 90,
            life: 0.4 + Math.random() * 0.5
        });
    }

    particles.forEach(particle => {
        particle.x += particle.vx * deltaTime;
        particle.y += particle.vy * deltaTime;

        particle.life -= deltaTime;
    });

    particles = particles.filter(
        particle => particle.life > 0
    );
}

/* =========================================
   GAME LOOP
========================================= */

function gameLoop(timestamp) {
    if (!gameRunning) {
        drawGame();
        return;
    }

    const deltaTime = Math.min(
        (timestamp - lastTime) / 1000,
        0.04
    );

    lastTime = timestamp;

    updateGame(deltaTime);
    drawGame();

    if (gameRunning) {
        animationFrame = requestAnimationFrame(gameLoop);
    }
}

/* =========================================
   BACKGROUND
   COMMIT 4 - ENHANCED CANVAS PRESENTATION
========================================= */

function drawBackground() {
    const gradient = ctx.createLinearGradient(
        0, 0, 0, HEIGHT
    );

    gradient.addColorStop(0, "#14283b");
    gradient.addColorStop(1, "#09121d");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Laboratory wall grid
    ctx.strokeStyle = "rgba(90, 160, 200, 0.13)";
    ctx.lineWidth = 1;

    for (let x = 30; x < WIDTH; x += 90) {
        ctx.beginPath();
        ctx.moveTo(x, 70);
        ctx.lineTo(x, HEIGHT - 20);
        ctx.stroke();
    }

    for (let y = 100; y < HEIGHT; y += 80) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(WIDTH, y);
        ctx.stroke();
    }

    // Laboratory floor
    ctx.fillStyle = "#0a1724";
    ctx.fillRect(0, 475, WIDTH, 75);

    ctx.strokeStyle = "rgba(80, 160, 210, 0.25)";

    for (let x = 0; x < WIDTH; x += 55) {
        ctx.beginPath();
        ctx.moveTo(x, 475);
        ctx.lineTo(x - 35, HEIGHT);
        ctx.stroke();
    }

    // Laboratory ceiling lights
    for (let x = 90; x < WIDTH; x += 180) {
        ctx.fillStyle = "#4b9abb";
        ctx.fillRect(x, 73, 55, 4);

        ctx.fillStyle = "rgba(65, 190, 255, 0.07)";
        ctx.fillRect(x - 10, 77, 75, 35);
    }

    // Decorative pipes
    ctx.strokeStyle = "#42647a";
    ctx.lineWidth = 8;

    ctx.beginPath();
    ctx.moveTo(20, 90);
    ctx.lineTo(20, 45);
    ctx.lineTo(350, 45);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(650, 45);
    ctx.lineTo(850, 45);
    ctx.lineTo(850, 90);
    ctx.stroke();

    // NEW: Animated laboratory status indicators
    const lightPulse = 0.5 + Math.sin(electricityPulse * 0.5) * 0.5;

    for (let x = 110; x < WIDTH; x += 180) {
        ctx.save();

        ctx.shadowColor = "#45dfff";
        ctx.shadowBlur = 8 + lightPulse * 8;

        ctx.fillStyle = `rgba(69, 223, 255, ${0.35 + lightPulse * 0.55})`;

        ctx.beginPath();
        ctx.arc(x, 65, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    // NEW: Soft floor highlight
    const floorGlow = ctx.createLinearGradient(
        0, 475, 0, HEIGHT
    );

    floorGlow.addColorStop(0, "rgba(49, 217, 255, 0.12)");
    floorGlow.addColorStop(1, "rgba(49, 217, 255, 0)");

    ctx.fillStyle = floorGlow;
    ctx.fillRect(0, 475, WIDTH, HEIGHT - 475);
}

/* =========================================
   ROBOT CHARACTER
========================================= */

function drawPlayer() {
    const x = player.x;
    const y = player.y;

    const walk = Math.sin(playerWalk) * 4;

    ctx.save();

    // Robot shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.4)";

    ctx.beginPath();
    ctx.ellipse(
        x + 17,
        y + 42,
        20,
        6,
        0,
        0,
        Math.PI * 2
    );
    ctx.fill();

    // Backpack
    ctx.fillStyle = "#8c4c12";
    ctx.fillRect(x - 5, y + 13, 10, 20);

    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(x - 6, y + 17, 4, 9);

    ctx.fillStyle = "#3bc9ff";
    ctx.fillRect(x - 4, y + 22, 3, 5);

    // Legs
    ctx.save();

    ctx.translate(x + 11, y + 31);
    ctx.rotate(walk * 0.035);

    ctx.fillStyle = "#d97706";
    ctx.fillRect(-4, 0, 9, 11);

    ctx.fillStyle = "#202e3c";
    ctx.fillRect(-5, 8, 11, 5);

    ctx.restore();

    ctx.save();

    ctx.translate(x + 23, y + 31);
    ctx.rotate(-walk * 0.035);

    ctx.fillStyle = "#d97706";
    ctx.fillRect(-4, 0, 9, 11);

    ctx.fillStyle = "#202e3c";
    ctx.fillRect(-5, 8, 11, 5);

    ctx.restore();

    // Main body
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(x + 5, y + 13, 25, 22);

    ctx.fillStyle = "#ffd166";
    ctx.fillRect(x + 8, y + 15, 19, 4);

    // Chest control panel
    ctx.fillStyle = "#172b3d";
    ctx.fillRect(x + 12, y + 22, 12, 9);

    ctx.fillStyle = "#35d8ff";
    ctx.fillRect(x + 14, y + 24, 3, 3);

    ctx.fillStyle = "#62e6a5";
    ctx.fillRect(x + 19, y + 24, 3, 3);

    // Arms
    ctx.fillStyle = "#e68a0c";

    ctx.fillRect(x, y + 17, 7, 16);
    ctx.fillRect(x + 29, y + 17, 7, 16);

    ctx.fillStyle = "#263c50";

    ctx.fillRect(x - 1, y + 30, 8, 5);
    ctx.fillRect(x + 29, y + 30, 8, 5);

    // Shoulder lights
    ctx.fillStyle = "#64e8a2";

    ctx.beginPath();

    ctx.arc(x + 7, y + 17, 2.5, 0, Math.PI * 2);
    ctx.arc(x + 29, y + 17, 2.5, 0, Math.PI * 2);

    ctx.fill();

    // Helmet glow
    ctx.shadowColor = "#ffb52b";
    ctx.shadowBlur = 12;

    ctx.fillStyle = "#f5a623";

    ctx.beginPath();
    ctx.roundRect(x + 5, y, 26, 20, 7);
    ctx.fill();

    ctx.shadowBlur = 0;

    // Helmet top
    ctx.fillStyle = "#ffd166";
    ctx.fillRect(x + 11, y - 2, 14, 4);

    // Blue visor
    ctx.fillStyle = "#103b57";

    ctx.beginPath();
    ctx.roundRect(x + 8, y + 7, 20, 8, 3);
    ctx.fill();

    ctx.fillStyle = "#48d8ff";
    ctx.fillRect(x + 11, y + 9, 10, 2);

    ctx.fillStyle = "#d6f7ff";
    ctx.fillRect(x + 12, y + 8, 4, 1);

    // Helmet side details
    ctx.fillStyle = "#d97706";

    ctx.fillRect(x + 3, y + 7, 4, 8);
    ctx.fillRect(x + 29, y + 7, 4, 8);

    ctx.restore();
}

/* =========================================
   ROTATING ROTOR
========================================= */

function drawRotor() {
    ctx.save();

    ctx.translate(rotor.x, rotor.y);

    ctx.strokeStyle = "#8ba7b8";
    ctx.lineWidth = 7;

    ctx.beginPath();
    ctx.arc(0, 0, rotor.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(rotorAngle);

    for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);

        const gradient = ctx.createLinearGradient(
            0, 0, 0, -35
        );

        gradient.addColorStop(0, "#e9a23b");
        gradient.addColorStop(1, "#6f8da3");

        ctx.fillStyle = gradient;
        ctx.fillRect(-7, -35, 14, 35);
    }

    ctx.fillStyle = "#f5a623";

    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    ctx.fillStyle = "#5d788e";

    ctx.beginPath();
    ctx.arc(rotor.x, rotor.y, 4, 0, Math.PI * 2);
    ctx.fill();
}

/* =========================================
   COMMUTATOR
========================================= */

function drawCommutator() {
    ctx.save();

    const glow = commutatorActive ? 22 : 5;

    ctx.shadowColor = commutatorActive
        ? "#44eaff"
        : "#f5a623";

    ctx.shadowBlur = glow;

    ctx.strokeStyle = commutatorActive
        ? "#48eaff"
        : "#e6a23b";

    ctx.lineWidth = 7;

    ctx.beginPath();

    ctx.arc(
        commutator.x,
        commutator.y,
        commutator.radius,
        0,
        Math.PI * 2
    );

    ctx.stroke();

    ctx.shadowBlur = 0;

    ctx.fillStyle = "#142b3e";

    ctx.beginPath();

    ctx.arc(
        commutator.x,
        commutator.y,
        33,
        0,
        Math.PI * 2
    );

    ctx.fill();

    ctx.strokeStyle = "#71899b";
    ctx.lineWidth = 3;

    ctx.beginPath();

    ctx.moveTo(commutator.x - 20, commutator.y);
    ctx.lineTo(commutator.x + 20, commutator.y);

    ctx.stroke();

    ctx.fillStyle = commutatorActive
        ? "#62e6a5"
        : "#f5a623";

    ctx.beginPath();

    ctx.arc(
        commutator.x,
        commutator.y,
        9,
        0,
        Math.PI * 2
    );

    ctx.fill();

    ctx.fillStyle = "#d7eaf5";
    ctx.font = "bold 12px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
        "COMMUTATOR",
        commutator.x,
        commutator.y + 62
    );

    ctx.restore();
}

/* =========================================
   ELECTRICITY EFFECTS
   LEVEL 1: SINGLE OUTPUT
   LEVEL 2: TWO OUTPUT BRANCHES
========================================= */

function drawElectricity() {
    ctx.save();

    if (commutatorActive) {
        ctx.strokeStyle = "#45dfff";
        ctx.lineWidth = 4;
        ctx.shadowColor = "#45dfff";
        ctx.shadowBlur = 14;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        // Rotor to commutator connection
        ctx.beginPath();

        ctx.moveTo(rotor.x, rotor.y + 38);
        ctx.lineTo(rotor.x, commutator.y - 43);

        ctx.stroke();

        if (currentLevel === 1) {
            // LEVEL 1: SINGLE OUTPUT LINE
            ctx.beginPath();

            ctx.moveTo(
                commutator.x + 43,
                commutator.y
            );

            ctx.lineTo(755, 270);

            ctx.stroke();

        } else {
            // LEVEL 2: MAIN POWER LINE
            const junctionX = 650;
            const junctionY = 270;

            ctx.beginPath();

            ctx.moveTo(
                commutator.x + 43,
                commutator.y
            );

            ctx.lineTo(junctionX, junctionY);

            ctx.stroke();

            // VERTICAL SPLIT
            ctx.beginPath();

            ctx.moveTo(junctionX, 155);
            ctx.lineTo(junctionX, 390);

            ctx.stroke();

            // UPPER OUTPUT BRANCH
            ctx.beginPath();

            ctx.moveTo(junctionX, 155);
            ctx.lineTo(755, 155);

            ctx.stroke();

            // LOWER OUTPUT BRANCH
            ctx.beginPath();

            ctx.moveTo(junctionX, 390);
            ctx.lineTo(755, 390);

            ctx.stroke();

            // Junction glow
            ctx.fillStyle = "#ffffff";

            ctx.beginPath();

            ctx.arc(
                junctionX,
                junctionY,
                7,
                0,
                Math.PI * 2
            );

            ctx.fill();

            // Upper branch energy point
            ctx.fillStyle = "#a6f5ff";

            ctx.beginPath();

            ctx.arc(
                650 + Math.sin(electricityPulse) * 3,
                155,
                4,
                0,
                Math.PI * 2
            );

            ctx.fill();

            // Lower branch energy point
            ctx.beginPath();

            ctx.arc(
                650 + Math.sin(electricityPulse) * 3,
                390,
                4,
                0,
                Math.PI * 2
            );

            ctx.fill();
        }

        // Moving energy pulse
        const pulseX = commutator.x + 45 +
            ((electricityPulse * 55) % 170);

        ctx.fillStyle = "#ffffff";

        ctx.beginPath();

        ctx.arc(
            pulseX,
            commutator.y,
            4,
            0,
            Math.PI * 2
        );

        ctx.fill();
    }

    ctx.shadowBlur = 0;

    // Electricity particles
    particles.forEach(particle => {
        ctx.globalAlpha = Math.max(0, particle.life);

        ctx.fillStyle = "#65eaff";
        ctx.shadowColor = "#65eaff";
        ctx.shadowBlur = 10;

        ctx.beginPath();

        ctx.arc(
            particle.x,
            particle.y,
            2.5,
            0,
            Math.PI * 2
        );

        ctx.fill();
    });

    ctx.globalAlpha = 1;

    ctx.restore();
}

/* =========================================
   GLASS ANODE HAZARDS
========================================= */

function drawAnodes() {
    anodes.forEach((anode, index) => {
        const hot = anodeTemperature > 70;

        ctx.save();

        ctx.shadowColor = hot
            ? "#ff3b30"
            : "#ff9b3b";

        ctx.shadowBlur = hot ? 20 : 7;

        ctx.fillStyle = "#243e50";

        ctx.beginPath();

        ctx.roundRect(
            anode.x - 14,
            anode.y - 28,
            28,
            56,
            7
        );

        ctx.fill();

        ctx.fillStyle = hot
            ? "#ff4b36"
            : "#f5a623";

        ctx.fillRect(
            anode.x - 5,
            anode.y - 18,
            10,
            36
        );

        ctx.fillStyle = "#d8f5ff";

        ctx.fillRect(
            anode.x - 2,
            anode.y - 14,
            4,
            25
        );

        ctx.restore();

        ctx.fillStyle = "#b3c7d6";
        ctx.font = "10px Arial";
        ctx.textAlign = "center";

        ctx.fillText(
            "ANODE " + (index + 1),
            anode.x,
            anode.y + 42
        );
    });
}

/* =========================================
   OUTPUT TARGETS
========================================= */

function drawTargets() {
    targets.forEach((target, index) => {
        ctx.save();

        ctx.fillStyle = "#172c3e";

        ctx.fillRect(
            target.x - 15,
            target.y - target.height / 2,
            target.width,
            target.height
        );

        ctx.strokeStyle = "#62859c";
        ctx.lineWidth = 3;

        ctx.strokeRect(
            target.x - 15,
            target.y - target.height / 2,
            target.width,
            target.height
        );

        // Output fill
        const fillHeight =
            target.height * (target.progress / 100);

        ctx.fillStyle = "#31d9a0";

        ctx.fillRect(
            target.x - 8,
            target.y + target.height / 2 - fillHeight,
            target.width - 14,
            fillHeight
        );

        ctx.fillStyle = "#e9f6ff";
        ctx.font = "bold 11px Arial";
        ctx.textAlign = "center";

        ctx.fillText(
            currentLevel === 1
                ? "OUTPUT"
                : "CHUTE " + (index + 1),

            target.x + 22,
            target.y - target.height / 2 - 10
        );

        ctx.restore();
    });
}

/* =========================================
   HUD
========================================= */

function drawHUD() {
    ctx.save();

    ctx.fillStyle = "rgba(5, 13, 22, 0.92)";
    ctx.fillRect(15, 15, 280, 78);

    ctx.strokeStyle = "#31536c";
    ctx.strokeRect(15, 15, 280, 78);

    ctx.textAlign = "left";
    ctx.font = "bold 12px Arial";
    ctx.fillStyle = "#eaf5ff";

    ctx.fillText("CURRENT FLOW", 28, 37);
    ctx.fillText("ANODE TEMP", 28, 61);

    ctx.fillText(
        "TIME: " + Math.max(0, Math.ceil(timeLeft)),
        175,
        37
    );

    ctx.fillText(
        "SCORE: " + score,
        175,
        61
    );

    // Current bar
    ctx.fillStyle = "#263b4c";
    ctx.fillRect(110, 27, 55, 9);

    ctx.fillStyle = "#38d9ff";

    ctx.fillRect(
        110,
        27,
        55 * currentFlow / 100,
        9
    );

    // Temperature bar
    ctx.fillStyle = "#263b4c";
    ctx.fillRect(110, 51, 55, 9);

    ctx.fillStyle = anodeTemperature > 70
        ? "#ff453a"
        : "#f5a623";

    ctx.fillRect(
        110,
        51,
        55 * anodeTemperature / 100,
        9
    );

    // Output progress
    ctx.fillStyle = "#eaf5ff";
    ctx.font = "bold 11px Arial";

    ctx.fillText("OUTPUT PROGRESS", 28, 112);

    targets.forEach((target, index) => {
        const barY = 122 + index * 20;

        ctx.fillStyle = "#243b4e";
        ctx.fillRect(28, barY, 180, 10);

        ctx.fillStyle = "#32d9a0";

        ctx.fillRect(
            28,
            barY,
            180 * target.progress / 100,
            10
        );

        ctx.fillStyle = "#eaf5ff";
        ctx.font = "10px Arial";

        ctx.fillText(
            Math.floor(target.progress) + "%",
            216,
            barY + 9
        );
    });

    // Message
    if (messageTimer > 0) {
        ctx.textAlign = "center";
        ctx.font = "bold 17px Arial";
        ctx.fillStyle = "#ffe08a";

        ctx.fillText(
            message,
            WIDTH / 2,
            35
        );
    }

    ctx.restore();
}

/* =========================================
   GAME DRAWING
========================================= */

function drawGame() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    drawBackground();
    drawRotor();
    drawAnodes();
    drawElectricity();
    drawCommutator();
    drawTargets();
    drawPlayer();
    drawHUD();

    if (gameEnded) {
        drawEndScreen();
    }
}

/* =========================================
   WIN / GAME OVER
========================================= */

function endGame(won, reason) {
    clearTimeout(levelTransitionTimer);

    gameRunning = false;
    gameEnded = true;
    gameWon = won;

    playGameEndSound(won);

    message = reason;

    gameStatus.textContent = won
        ? "MISSION COMPLETE"
        : "SYSTEM FAILURE";

    drawGame();
}

/* =========================================
   RESTART CURRENT LEVEL
========================================= */

function restartCurrentLevel() {
    clearTimeout(levelTransitionTimer);
    cancelAnimationFrame(animationFrame);

    setupLevel(currentLevel);

    gameRunning = true;
    gameEnded = false;

    lastTime = performance.now();

    animationFrame = requestAnimationFrame(gameLoop);
}

/* =========================================
   GAME OVER SCREEN
========================================= */

function drawEndScreen() {
    ctx.save();

    ctx.fillStyle = "rgba(2, 8, 15, 0.88)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.textAlign = "center";

    ctx.fillStyle = gameWon
        ? "#62e6a5"
        : "#ff645c";

    ctx.font = "bold 38px Arial";

    ctx.fillText(
        gameWon
            ? "MISSION COMPLETED"
            : "MISSION FAILED",

        WIDTH / 2,
        220
    );

    ctx.fillStyle = "#eaf5ff";
    ctx.font = "17px Arial";

    ctx.fillText(
        message,
        WIDTH / 2,
        265
    );

    ctx.fillText(
        "FINAL SCORE: " + score,
        WIDTH / 2,
        305
    );

    // Clickable restart button
    ctx.fillStyle = "#f5a623";

    ctx.fillRect(
        340,
        375,
        220,
        60
    );

    ctx.strokeStyle = "#ffe0a0";
    ctx.lineWidth = 2;

    ctx.strokeRect(
        340,
        375,
        220,
        60
    );

    ctx.fillStyle = "#111923";
    ctx.font = "bold 17px Arial";

    ctx.fillText(
        "RESTART GAME",
        WIDTH / 2,
        412
    );

    ctx.fillStyle = "#ffffff";
    ctx.font = "12px Arial";

    ctx.fillText(
        "OR PRESS R",
        WIDTH / 2,
        460
    );

    ctx.restore();
}