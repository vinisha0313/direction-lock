const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const startButton = document.getElementById("start-button");
const directionDisplay = document.getElementById("direction-display");

const directions = ["UP", "DOWN", "LEFT", "RIGHT"];

let currentDirection = "";
let score = 0;
let level = 1;
let timeLeft = 30;
let timerInterval;

let combo = 0;
let gameRunning = false;
let gamePaused = false;
let soundEnabled = true;

let particles = [];
let trail = [];

let audioContext;
let musicOscillators = [];

let highScore = Number(
    localStorage.getItem("directionLockHighScore") || 0
);

document.getElementById("high-score").textContent = highScore;

let player = {
    x: 280,
    y: 180,
    targetX: 280,
    targetY: 180,
    size: 30,
    color: "#00e5ff"
};


// EXTRA CONTROLS

const extraStyles = document.createElement("style");

extraStyles.textContent = `
.extra-game-controls {
    display: flex;
    justify-content: center;
    gap: 12px;
    margin: 15px auto;
    flex-wrap: wrap;
}

.extra-game-controls button {
    background: #101b2d;
    color: #00e5ff;
    border: 1px solid #00e5ff;
    border-radius: 8px;
    padding: 10px 18px;
    cursor: pointer;
    font-weight: bold;
}

.extra-game-controls button:hover {
    background: #00e5ff;
    color: #07111f;
    box-shadow: 0 0 15px #00e5ff;
}

#combo-display {
    color: #ffd700;
    font-size: 18px;
    font-weight: bold;
    text-align: center;
    margin: 10px;
}

#game-message {
    color: #00e5ff;
    text-align: center;
    font-weight: bold;
    min-height: 22px;
}
`;

document.head.appendChild(extraStyles);


// EXTRA BUTTONS

const controls = document.createElement("div");
controls.className = "extra-game-controls";

const pauseButton = document.createElement("button");
pauseButton.textContent = "PAUSE";

const soundButton = document.createElement("button");
soundButton.textContent = "🔊 SOUND ON";

controls.appendChild(pauseButton);
controls.appendChild(soundButton);

startButton.insertAdjacentElement("afterend", controls);

const comboDisplay = document.createElement("div");
comboDisplay.id = "combo-display";
comboDisplay.textContent = "COMBO: 0";

controls.insertAdjacentElement("afterend", comboDisplay);

const gameMessage = document.createElement("div");
gameMessage.id = "game-message";

comboDisplay.insertAdjacentElement("afterend", gameMessage);


// AUDIO SYSTEM

function initializeAudio() {
    if (!audioContext) {
        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioContextClass) {
            soundEnabled = false;
            soundButton.textContent = "🔇 SOUND OFF";
            return;
        }

        audioContext = new AudioContextClass();
    }

    if (audioContext.state === "suspended") {
        audioContext.resume();
    }
}

function playSound(frequency, duration, type = "sine") {
    if (!soundEnabled || !audioContext) return;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(
        frequency,
        audioContext.currentTime
    );

    gain.gain.setValueAtTime(0.15, audioContext.currentTime);

    gain.gain.exponentialRampToValueAtTime(
        0.001,
        audioContext.currentTime + duration
    );

    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
}

function playCorrectSound() {
    playSound(600, 0.12);
}

function playWrongSound() {
    playSound(170, 0.2, "triangle");
}

function playLevelUpSound() {
    playSound(750, 0.15);

    setTimeout(() => {
        playSound(1000, 0.2);
    }, 130);
}

function playGameOverSound() {
    playSound(300, 0.25, "triangle");

    setTimeout(() => {
        playSound(180, 0.4, "triangle");
    }, 200);
}


// BACKGROUND MUSIC

function startMusic() {
    if (!soundEnabled || !audioContext) return;

    stopMusic();

    [110, 164.81].forEach(frequency => {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type = "sine";
        oscillator.frequency.value = frequency;
        gain.gain.value = 0.012;

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.start();

        musicOscillators.push({ oscillator, gain });
    });
}

function stopMusic() {
    musicOscillators.forEach(item => {
        try {
            item.oscillator.stop();
        } catch (error) {}
    });

    musicOscillators = [];
}

soundButton.addEventListener("click", function () {
    soundEnabled = !soundEnabled;

    soundButton.textContent = soundEnabled
        ? "🔊 SOUND ON"
        : "🔇 SOUND OFF";

    if (soundEnabled) {
        initializeAudio();

        if (gameRunning && !gamePaused) {
            startMusic();
        }
    } else {
        stopMusic();
    }
});


// RANDOM DIRECTION

function showRandomDirection() {
    let nextDirection;

    do {
        nextDirection =
            directions[Math.floor(Math.random() * directions.length)];
    } while (nextDirection === currentDirection);

    currentDirection = nextDirection;

    directionDisplay.textContent =
        "FOLLOW: " + currentDirection;
}


// PARTICLE EFFECTS

function createParticles() {
    for (let i = 0; i < 12; i++) {
        particles.push({
            x: player.x + player.size / 2,
            y: player.y + player.size / 2,
            size: Math.random() * 5 + 2,
            speedX: (Math.random() - 0.5) * 6,
            speedY: (Math.random() - 0.5) * 6,
            life: 1
        });
    }
}

function drawParticles() {
    particles.forEach((particle, index) => {
        particle.x += particle.speedX;
        particle.y += particle.speedY;
        particle.life -= 0.035;

        ctx.globalAlpha = Math.max(0, particle.life);
        ctx.fillStyle = "#00e5ff";

        ctx.beginPath();
        ctx.arc(
            particle.x,
            particle.y,
            particle.size,
            0,
            Math.PI * 2
        );
        ctx.fill();

        if (particle.life <= 0) {
            particles.splice(index, 1);
        }
    });

    ctx.globalAlpha = 1;
}


// SMOOTH PLAYER MOVEMENT

function updatePlayer() {
    const dx = player.targetX - player.x;
    const dy = player.targetY - player.y;

    player.x += dx * 0.18;
    player.y += dy * 0.18;

    if (Math.abs(dx) < 0.1) {
        player.x = player.targetX;
    }

    if (Math.abs(dy) < 0.1) {
        player.y = player.targetY;
    }

    // Create neon trail

    trail.push({
        x: player.x,
        y: player.y,
        life: 1
    });

    if (trail.length > 12) {
        trail.shift();
    }
}


// DRAW NEON TRAIL

function drawTrail() {
    trail.forEach((point, index) => {
        ctx.globalAlpha = (index / trail.length) * 0.4;

        ctx.fillStyle = "#00e5ff";

        ctx.fillRect(
            point.x,
            point.y,
            player.size,
            player.size
        );
    });

    ctx.globalAlpha = 1;
}


// DRAW PLAYER

function drawPlayer() {
    ctx.shadowBlur = 25;
    ctx.shadowColor = "#00e5ff";

    ctx.fillStyle = player.color;

    ctx.fillRect(
        player.x,
        player.y,
        player.size,
        player.size
    );

    ctx.shadowBlur = 0;
}


// DRAW GAME

function drawGame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawTrail();
    drawParticles();
    drawPlayer();
}


// ANIMATION LOOP

function animateGame() {
    if (!gameRunning || gamePaused) return;

    updatePlayer();
    drawGame();

    requestAnimationFrame(animateGame);
}


// START GAME

startButton.addEventListener("click", function () {
    clearInterval(timerInterval);

    initializeAudio();

    score = 0;
    level = 1;
    combo = 0;
    timeLeft = 30;

    particles = [];
    trail = [];

    player.x = 280;
    player.y = 180;
    player.targetX = 280;
    player.targetY = 180;

    gameRunning = true;
    gamePaused = false;

    document.getElementById("score").textContent = score;
    document.getElementById("level").textContent = level;
    document.getElementById("timer").textContent = "Time: 30";
    document.getElementById("final-score").textContent = "";

    comboDisplay.textContent = "COMBO: 0";
    gameMessage.textContent = "";

    startButton.textContent = "RESTART GAME";
    pauseButton.textContent = "PAUSE";

    showRandomDirection();

    drawGame();
    startTimer();
    startMusic();

    requestAnimationFrame(animateGame);
});


// PLAYER MOVEMENT

function movePlayer(direction) {
    if (!gameRunning || gamePaused || !currentDirection) {
        return;
    }

    const speed = 10 + (level - 1) * 2;

    const correctMove = direction === currentDirection;

    if (correctMove) {
        score++;
        combo++;

        playCorrectSound();
        createParticles();

        gameMessage.textContent = "NICE MOVE!";

        // ACTUAL MOVEMENT FIX

        if (direction === "UP") {
            player.targetY -= speed;
        }

        else if (direction === "DOWN") {
            player.targetY += speed;
        }

        else if (direction === "LEFT") {
            player.targetX -= speed;
        }

        else if (direction === "RIGHT") {
            player.targetX += speed;
        }

        // Keep player inside canvas

        player.targetX = Math.max(
            0,
            Math.min(canvas.width - player.size, player.targetX)
        );

        player.targetY = Math.max(
            0,
            Math.min(canvas.height - player.size, player.targetY)
        );

        // COMBO BONUS

        if (combo % 3 === 0) {
            score += 2;

            gameMessage.textContent = "🔥 COMBO BONUS!";

            playSound(850, 0.15);
        }

        // LEVEL UP

        if (score >= level * 5) {
            level++;

            document.getElementById("level").textContent = level;

            playLevelUpSound();

            gameMessage.textContent =
                "⭐ LEVEL " + level + " UNLOCKED!";
        }

        showRandomDirection();
    }

    else {
        score = Math.max(0, score - 1);
        combo = 0;

        playWrongSound();

        gameMessage.textContent = "WRONG DIRECTION!";

        ctx.canvas.style.boxShadow = "0 0 20px #ff3030";

        setTimeout(() => {
            ctx.canvas.style.boxShadow =
                "0 0 15px rgba(0, 229, 255, 0.3)";
        }, 180);
    }

    comboDisplay.textContent = "COMBO: " + combo;

    document.getElementById("score").textContent = score;
}


// KEYBOARD CONTROLS

document.addEventListener("keydown", function (event) {
    const keys = {
        ArrowUp: "UP",
        ArrowDown: "DOWN",
        ArrowLeft: "LEFT",
        ArrowRight: "RIGHT"
    };

    if (keys[event.key]) {
        event.preventDefault();
        movePlayer(keys[event.key]);
    }

    if (event.code === "Space" && gameRunning) {
        event.preventDefault();
        togglePause();
    }
});


// MOBILE CONTROLS

document.querySelectorAll(".mobile-controls button")
.forEach(button => {
    button.addEventListener("click", function () {
        movePlayer(this.dataset.direction);
    });
});


// PAUSE AND RESUME

function togglePause() {
    if (!gameRunning) return;

    gamePaused = !gamePaused;

    if (gamePaused) {
        clearInterval(timerInterval);
        stopMusic();

        directionDisplay.textContent = "GAME PAUSED";

        pauseButton.textContent = "RESUME";
    }

    else {
        directionDisplay.textContent =
            "FOLLOW: " + currentDirection;

        pauseButton.textContent = "PAUSE";

        startTimerInterval();
        startMusic();

        requestAnimationFrame(animateGame);
    }
}

pauseButton.addEventListener("click", togglePause);


// TIMER

function startTimer() {
    timeLeft = 30;

    document.getElementById("timer").textContent =
        "Time: " + timeLeft;

    startTimerInterval();
}

function startTimerInterval() {
    clearInterval(timerInterval);

    timerInterval = setInterval(function () {
        if (!gameRunning || gamePaused) return;

        timeLeft--;

        document.getElementById("timer").textContent =
            "Time: " + timeLeft;

        if (timeLeft <= 0) {
            endGame();
        }

    }, 1000);
}


// GAME OVER

function endGame() {
    clearInterval(timerInterval);

    gameRunning = false;
    gamePaused = false;

    currentDirection = "";

    stopMusic();
    playGameOverSound();

    directionDisplay.textContent = "GAME OVER!";

    startButton.textContent = "PLAY AGAIN";
    pauseButton.textContent = "PAUSE";

    document.getElementById("final-score").textContent =
        "FINAL SCORE: " + score;

    gameMessage.textContent = "TIME'S UP!";

    if (score > highScore) {
        highScore = score;

        localStorage.setItem(
            "directionLockHighScore",
            highScore
        );

        document.getElementById("high-score").textContent =
            highScore;

        gameMessage.textContent = "🏆 NEW HIGH SCORE!";
    }
}


// INITIAL DISPLAY

drawGame();