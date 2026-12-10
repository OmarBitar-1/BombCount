// ===== ELEMENTS =====

const startScreen = document.getElementById("startScreen");
const gameScreen = document.getElementById("gameScreen");
const endScreen = document.getElementById("endScreen");

const resetBtn = document.getElementById("resetBtn");
const playAgainBtn = document.getElementById("playAgainBtn");

const timer = document.getElementById("timer");
const statusText = document.getElementById("status");

const resultIcon = document.getElementById("resultIcon");
const resultTitle = document.getElementById("resultTitle");
const resultMessage = document.getElementById("resultMessage");

const teamButtons = document.querySelectorAll(".team-btn");


// ===== GAME SETTINGS =====

let initialTime = 180;

let timeLeft = initialTime;
let interval = null;
let endTimeout = null;
let audioContext = null;


// ===== AUDIO =====

function initializeAudio() {
    if (!audioContext) {
        audioContext = new (
            window.AudioContext || window.webkitAudioContext
        )();
    }

    if (audioContext.state === "suspended") {
        audioContext.resume();
    }
}

function playTone(frequency, duration, type = "sine", volume = 0.15) {
    if (!audioContext) return;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    const now = audioContext.currentTime;

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(
        0.001,
        now + duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start(now);
    oscillator.stop(now + duration);
}

function playBeep() {
    playTone(950, 0.12, "sine", 0.1);
}

function playCompletionSound() {
    if (!audioContext) return;

    const now = audioContext.currentTime;

    [523, 659, 784].forEach((frequency, index) => {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        const start = now + index * 0.12;

        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(frequency, start);

        gain.gain.setValueAtTime(0.12, start);
        gain.gain.exponentialRampToValueAtTime(
            0.001,
            start + 0.25
        );

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.start(start);
        oscillator.stop(start + 0.25);
    });
}

function playDefuseSound() {
    if (!audioContext) return;

    const now = audioContext.currentTime;

    [523, 659, 784, 1046].forEach((frequency, index) => {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        const start = now + index * 0.16;

        oscillator.type = "triangle";
        oscillator.frequency.setValueAtTime(frequency, start);

        gain.gain.setValueAtTime(0.16, start);
        gain.gain.exponentialRampToValueAtTime(
            0.001,
            start + 0.5
        );

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.start(start);
        oscillator.stop(start + 0.5);
    });
}

function playExplosionSound() {
    if (!audioContext) return;

    const now = audioContext.currentTime;

    // Deep explosion sound
    const boom = audioContext.createOscillator();
    const boomGain = audioContext.createGain();

    boom.type = "sawtooth";
    boom.frequency.setValueAtTime(100, now);
    boom.frequency.exponentialRampToValueAtTime(25, now + 1.1);

    boomGain.gain.setValueAtTime(0.7, now);
    boomGain.gain.exponentialRampToValueAtTime(
        0.001,
        now + 1.2
    );

    boom.connect(boomGain);
    boomGain.connect(audioContext.destination);

    boom.start(now);
    boom.stop(now + 1.2);

    // Noise burst
    const bufferSize = audioContext.sampleRate;
    const noiseBuffer = audioContext.createBuffer(
        1,
        bufferSize,
        audioContext.sampleRate
    );

    const data = noiseBuffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
    }

    const noise = audioContext.createBufferSource();
    const noiseGain = audioContext.createGain();
    const filter = audioContext.createBiquadFilter();

    noise.buffer = noiseBuffer;
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1800, now);
    filter.frequency.exponentialRampToValueAtTime(150, now + 1);

    noiseGain.gain.setValueAtTime(0.5, now);
    noiseGain.gain.exponentialRampToValueAtTime(
        0.001,
        now + 1
    );

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(audioContext.destination);

    noise.start(now);
    noise.stop(now + 1);
}


// ===== TIMER =====

function displayTime() {
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;

    timer.textContent =
        String(minutes).padStart(2, "0") + ":" +
        String(seconds).padStart(2, "0");
}

function startCountdown() {
    if (interval !== null) return;

    statusText.textContent = "THE CHALLENGE IS RUNNING!";

    playBeep();

    interval = setInterval(() => {
        timeLeft--;
        displayTime();

        if (timeLeft <= 10 && timeLeft > 0) {
            statusText.textContent = "HURRY UP!";
            playBeep();
        }

        if (timeLeft <= 0) {
            timeLeft = 0;
            displayTime();
            explode();
        }

    }, 1000);
}


// ===== TEAM BUTTONS =====

function updateTeamStatus() {
    const completedTeams = document.querySelectorAll(
        ".team-btn.completed"
    ).length;

    if (completedTeams === 4) {
        defuseBomb();
        return;
    }

    statusText.textContent =
        completedTeams + " / 4 TEAMS COMPLETED";
}

teamButtons.forEach((button) => {

    button.addEventListener("click", () => {

        if (button.disabled || interval === null) return;

        button.disabled = true;
        button.classList.add("completed");

        button.innerHTML = `
            TEAM ${button.dataset.team}
            <span>✓ COMPLETED</span>
        `;

        playCompletionSound();

        updateTeamStatus();
    });

});


// ===== START GAME =====

function startGame() {
    initializeAudio();

    startScreen.classList.add("hidden");
    endScreen.classList.add("hidden");
    gameScreen.classList.remove("hidden");

    document.body.classList.remove("exploding");
    const minutes = Number(document.getElementById("gameMinutes").value);

    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 60) {
        alert("Please enter a duration between 1 and 60 minutes.");
        return;
}

    initialTime = minutes * 60;

    document.querySelector(".game-bomb").style.setProperty(
        "--game-duration",
        `${initialTime}s`
);

    timeLeft = initialTime;

    displayTime();

    teamButtons.forEach((button) => {
        button.disabled = false;
        button.classList.remove("completed");

        button.innerHTML = `
            TEAM ${button.dataset.team}
            <span>NOT COMPLETED</span>
        `;
    });

    startCountdown();
}


// ===== BOMB DEFUSED =====

function defuseBomb() {
    clearInterval(interval);
    interval = null;

    statusText.textContent = "ALL TEAMS COMPLETED!";

    playDefuseSound();

    gameScreen.classList.add("hidden");
    endScreen.classList.remove("hidden");
    endScreen.classList.add("success");

    resultIcon.textContent = "✓";
    resultTitle.textContent = "BOMB DEFUSED!";
    resultMessage.textContent =
        "Amazing teamwork! All four teams completed the mission in time.";
}


// ===== BOMB EXPLOSION =====

function explode() {
    clearInterval(interval);
    interval = null;

    statusText.textContent = "TIME IS UP!";

    document.body.classList.add("exploding");

    playExplosionSound();

    teamButtons.forEach((button) => {
        button.disabled = true;
    });

    endTimeout = setTimeout(() => {

        gameScreen.classList.add("hidden");
        endScreen.classList.remove("hidden");
        endScreen.classList.remove("success");

        resultIcon.textContent = "💥";
        resultTitle.textContent = "TIME IS UP!";
        resultMessage.textContent =
            "The bomb exploded! Time management is the key to success.";

    }, 1300);
}


// ===== RESET =====

function resetGame() {
    clearInterval(interval);
    interval = null;

    clearTimeout(endTimeout);
    endTimeout = null;

    timeLeft = initialTime;
    displayTime();

    document.body.classList.remove("exploding");

    gameScreen.classList.add("hidden");
    endScreen.classList.add("hidden");
    endScreen.classList.remove("success");

    startScreen.classList.remove("hidden");
}


// ===== EVENT LISTENERS =====

resetBtn.addEventListener("click", resetGame);
playAgainBtn.addEventListener("click", resetGame);

// ===== INITIAL DISPLAY =====

displayTime();
