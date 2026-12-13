// Global game state variables for timing, scoring, launcher position and UFOs
let gameLoopInterval = null;
let countdownTimerInterval = null;
let remainingTime = 60;
let currentScore = 0;
let launcherX = 50; 

let missile = { active: false, x: 0, y: 0 };
let ufosList = [];

let selectedUfosCount = 5;
let selectedDuration = 60;

// Base URL
const API_BASE = "http://localhost:10000";

const fallbackRecords = [
    {"username":"dinoUser","punctuation":4500,"ufos":1,"disposedTime":60,"recordDate":1698761711227},
    {"username":"yago","punctuation":3900,"ufos":5,"disposedTime":60,"recordDate":1732531998866},
    {"username":"user1","punctuation":3800,"ufos":9,"disposedTime":60,"recordDate":1765816923206},
    {"username":"user1","punctuation":3650,"ufos":5,"disposedTime":120,"recordDate":1764782442055},
    {"username":"user2","punctuation":3400,"ufos":5,"disposedTime":60,"recordDate":1764198419335}
];

// Handle view switching or navigation 
function showView(viewName) {
    stopGameLoopsSafely();

    const sections = document.querySelectorAll('.view-section');
    sections.forEach(section => section.classList.add('d-none'));

    const activeSection = document.getElementById(`view-${viewName}`);
    if (activeSection) {
        activeSection.classList.remove('d-none');
    }

    if (viewName === 'records') {
        fetchRecords();
    } else if (viewName === 'play') {
        initGameEngine();
    }
}

function stopGameLoopsSafely() {
    if (gameLoopInterval) clearInterval(gameLoopInterval);
    if (countdownTimerInterval) clearInterval(countdownTimerInterval);
    gameLoopInterval = null;
    countdownTimerInterval = null;
    window.removeEventListener('keydown', handleGameControls);
}

// Load user preferences 
document.addEventListener('DOMContentLoaded', () => {
    selectedUfosCount = parseInt(localStorage.getItem('ufo_pref_ufos')) || 5;
    selectedDuration = parseInt(localStorage.getItem('ufo_pref_time')) || 60;
    
    if(document.getElementById('num-ufos')) document.getElementById('num-ufos').value = selectedUfosCount;
    if(document.getElementById('game-time')) document.getElementById('game-time').value = selectedDuration;

    const prefForm = document.getElementById('preferences-form');
    if (prefForm) {
        prefForm.addEventListener('submit', function(e) {
            e.preventDefault();
            selectedUfosCount = parseInt(document.getElementById('num-ufos').value) || 5;
            selectedDuration = parseInt(document.getElementById('game-time').value) || 60;

            localStorage.setItem('ufo_pref_ufos', selectedUfosCount);
            localStorage.setItem('ufo_pref_time', selectedDuration);

            alert('Preferences saved successfully!');
            showView('play');
        });
    }

    // Handles user login form submission
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const usernameInput = document.getElementById('login-user').value.trim();
            const passwordInput = document.getElementById('login-pass').value.trim();
            const msgDiv = document.getElementById('login-msg');

            msgDiv.innerHTML = '<span class="text-info">Authenticating credentials payload variables...</span>';

            const formData = new URLSearchParams();
            formData.append('username', usernameInput);
            formData.append('password', passwordInput);

            fetch(`${API_BASE}/users/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData
            })
            .then(async response => {
                const tokenFromHeader = response.headers.get('Authorization');
                const textBody = await response.text();
                let data = {};
                try { data = JSON.parse(textBody); } catch (err) {}

                if (response.ok) {
                    const token = tokenFromHeader || data.token || textBody;
                    localStorage.setItem('ufo_auth_token', token);
                    msgDiv.innerHTML = `<span class="text-success">Login successful! Token saved.</span>`;
                    setTimeout(() => showView('home'), 1200);
                } else {
                    msgDiv.innerHTML = `<span class="text-danger">Login error: ${data.message || textBody}</span>`;
                }
            })
            .catch((err) => {
                msgDiv.innerHTML = `<span class="text-danger">Failed to communicate with server: ${err.message}</span>`;
            });
        });
    }

    // Handles user registration form validation
    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        registerForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const regPass = document.getElementById('reg-pass').value;
            const regPassRepeat = document.getElementById('reg-pass-repeat').value;

            if (regPass !== regPassRepeat) {
                alert('Passwords do not match!');
                return;
            }

            alert('Registration form submitted successfully!');
            showView('login');
        });
    }

    showView('home');
});

// Fetch high scores from backend API
function fetchRecords() {
    const tableBody = document.getElementById('records-table-body');
    if (!tableBody) return;
    tableBody.innerHTML = '<tr><td colspan="6" class="text-center text-info">Loading records...</td></tr>';

    fetch(`${API_BASE}/records`)
        .then(response => {
            if (!response.ok) throw new Error('Database error');
            return response.json();
        })
        .then(data => renderRecordsTable(data))
        .catch(() => {
            renderRecordsTable(fallbackRecords);
        });
}

function renderRecordsTable(data) {
    const tableBody = document.getElementById('records-table-body');
    if (!tableBody) return;
    tableBody.innerHTML = '';
    
    data.slice(0, 10).forEach((record, index) => {
        const formattedDate = record.recordDate || record.fecha ? new Date(record.recordDate || record.fecha).toLocaleDateString() : 'Recent';
        tableBody.innerHTML += `
            <tr>
                <td>${index + 1}</td>
                <td>${record.username || record.user || 'Anonymous'}</td>
                <td>${record.punctuation || record.points || 0}</td>
                <td>${record.ufos || record.njuego || '-'}</td>
                <td>${record.disposedTime || record.tiempo || '-'}</td>
                <td>${formattedDate}</td>
            </tr>
        `;
    });
}

// Main game loop (UFO and missile collisions)
function initGameEngine() {
    stopGameLoopsSafely();
    
    selectedUfosCount = parseInt(localStorage.getItem('ufo_pref_ufos')) || 5;
    selectedDuration = parseInt(localStorage.getItem('ufo_pref_time')) || 60;
    
    remainingTime = selectedDuration;
    currentScore = 0;
    launcherX = 50;
    missile.active = false;

    updateUIHUD();
    generateUfoFleetCanvasContainers();

    window.addEventListener('keydown', handleGameControls);

    gameLoopInterval = setInterval(updatePhysicsSimulationFrameLoop, 1000 / 60);
    
    countdownTimerInterval = setInterval(() => {
        if (remainingTime > 0) {
            remainingTime--;
            updateUIHUD();
            if (remainingTime === 0) {
                endGameSession();
            }
        }
    }, 1000);
}

// Dynamically creates the missile launcher and UFO fleet inside the game 
function generateUfoFleetCanvasContainers() {
    const playArea = document.getElementById('game-canvas');
    if (!playArea) return;
    
    playArea.innerHTML = `
        <div id="missile-obj" class="position-absolute d-none text-center fs-2" style="width:30px; height:40px; z-index:5;">🔥</div>
        <div id="launcher-obj" class="position-absolute text-center fs-2" style="width:40px; height:40px; bottom:10px; left:50%; transform:translateX(-50%); z-index:5;">🚀</div>
    `;

    ufosList = [];
    const verticalRowStepOffset = 50; 

    for (let i = 0; i < selectedUfosCount; i++) {
        const ufoNodeElement = document.createElement('div');
        ufoNodeElement.className = "position-absolute text-center fs-1";
        ufoNodeElement.style.cssText = `
            width: 60px; height: 60px; 
            z-index: 4;
            transition: transform 0.1s;
            user-select: none;
        `;
        ufoNodeElement.innerHTML = "🛸";
        
        playArea.appendChild(ufoNodeElement);

        ufosList.push({
            dom: ufoNodeElement,
            x: Math.random() * 80, 
            y: 30 + (i * verticalRowStepOffset), 
            speed: (Math.random() * 0.8 + 0.5) * (Math.random() > 0.5 ? 1 : -1),
            isDoubleSpeed: false
        });
    }
}

// Listens for keyboard controls to move the launcher left/right or fire missiles
function handleGameControls(e) {
    if (remainingTime <= 0) return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        launcherX = Math.max(3, launcherX - 4);
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        launcherX = Math.min(97, launcherX + 4);
    } else if (e.key === ' ' || e.key === 'ArrowUp') {
        if (!missile.active) {
            missile.active = true;
            missile.x = launcherX;
            missile.y = 55; 
        }
    }
}

function updateUIHUD() {
    const hudTime = document.getElementById('hud-time');
    const hudScore = document.getElementById('hud-score');
    if (hudTime) hudTime.textContent = remainingTime;
    if (hudScore) hudScore.textContent = currentScore;
}

function updatePhysicsSimulationFrameLoop() {
    if (remainingTime <= 0) return;

    const launcherDOM = document.getElementById('launcher-obj');
    if (launcherDOM) launcherDOM.style.left = `${launcherX}%`;

    const missileDOM = document.getElementById('missile-obj');
    if (missile.active && missileDOM) {
        missileDOM.classList.remove('d-none');
        missile.y += 7.5; 
        missileDOM.style.left = `calc(${missile.x}% - 15px)`; 
        missileDOM.style.bottom = `${missile.y}px`;

        const containerHeight = document.getElementById('game-canvas').clientHeight || 500;
        if (missile.y > containerHeight) {
            missile.active = false;
            missileDOM.classList.add('d-none');
            currentScore = Math.max(0, currentScore - 25); 
            updateUIHUD();
        }
    }

    ufosList.forEach(ufo => {
        ufo.x += ufo.speed;
        if (ufo.x <= 0 || ufo.x >= 90) {
            ufo.speed *= -1; 
        }
        ufo.dom.style.left = `${ufo.x}%`;
        ufo.dom.style.top = `${ufo.y}px`;

        if (missile.active) {
            const containerBoxHeight = document.getElementById('game-canvas').clientHeight || 500;
            const containerBoxWidth = document.getElementById('game-canvas').clientWidth || 900;
            
            const ufoAbsoluteLeft = (ufo.x / 100) * containerBoxWidth + 30;
            const missileAbsoluteLeft = (missile.x / 100) * containerBoxWidth;
            const missileAbsoluteTopOffset = containerBoxHeight - missile.y;

            const withinHorizontalRange = Math.abs(ufoAbsoluteLeft - missileAbsoluteLeft) < 45;
            const withinVerticalRange = Math.abs((ufo.y + 30) - (missileAbsoluteTopOffset + 20)) < 40;

            if (withinHorizontalRange && withinVerticalRange) {
                missile.active = false;
                if (missileDOM) missileDOM.classList.add('d-none');
                
                currentScore += 100; 
                updateUIHUD();

                ufo.dom.innerHTML = "💥";
                ufo.dom.style.transform = "scale(1.4)";
                
                setTimeout(() => {
                    if (ufo.dom) {
                        ufo.dom.innerHTML = "🛸";
                        ufo.dom.style.transform = "scale(1)";
                        if (ufo.isDoubleSpeed) {
                            ufo.speed /= 2;
                            ufo.isDoubleSpeed = false;
                        } else {
                            ufo.speed *= 2;
                            ufo.isDoubleSpeed = true;
                        }
                    }
                }, 200);
            }
        }
    });
}

// Ends the game session, calculates final score penalties and shows result
function endGameSession() {
    stopGameLoopsSafely();
    
    let minutes = selectedDuration / 60;
    if (minutes < 1) minutes = 1;
    currentScore = currentScore / minutes;
    
    let ufoExcess = selectedUfosCount - 1;
    if (ufoExcess > 0) {
        currentScore -= (ufoExcess * 50);
    }
    
    currentScore = Math.max(0, Math.round(currentScore));
    updateUIHUD();
    
    alert(`Time is over! Final Calculated Score: ${currentScore}`);
}