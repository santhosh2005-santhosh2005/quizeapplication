// --- JAVASCRIPT: LOGIC & ANIMATION ---

// --- DOM ELEMENT REFERENCES ---
const scene = document.getElementById('scene');
const quizCube = document.getElementById('quiz-cube');
const themeToggle = document.getElementById('theme-toggle');
const startBtn = document.getElementById('start-btn');
const nextBtn = document.getElementById('next-btn');
const restartBtn = document.getElementById('restart-btn');
const questionElement = document.getElementById('question-text');
const answerButtonsElement = document.getElementById('answer-buttons');
const scoreTextElement = document.getElementById('score-text');
const progressTextElement = document.getElementById('progress-text');
const allFaces = document.querySelectorAll('.cube__face');

// --- THEME & LOCALSTORAGE ---
themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('light-theme');
    const isLight = document.body.classList.contains('light-theme');
    themeToggle.textContent = isLight ? '🌙' : '☀️';
    localStorage.setItem('quizTheme', isLight ? 'light' : 'dark');
});

function loadTheme() {
    const savedTheme = localStorage.getItem('quizTheme');
    if (savedTheme === 'light') {
        document.body.classList.add('light-theme');
        themeToggle.textContent = '🌙';
    } else {
        themeToggle.textContent = '☀️';
    }
}

// --- DYNAMIC BACKGROUND ANIMATION ---
const canvas = document.getElementById('background-canvas');
const ctx = canvas.getContext('2d');
let shapes = [];

function setupCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

class Shape {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type; // 'cube' or 'pyramid'
        this.size = Math.random() * 40 + 10;
        this.angle = Math.random() * Math.PI * 2;
        this.rotationSpeed = (Math.random() - 0.5) * 0.02;
        this.speedX = (Math.random() - 0.5) * 0.5;
        this.speedY = (Math.random() - 0.5) * 0.5;
    }

    update() {
        this.x += this.speedX;
        this.y += this.speedY;
        this.angle += this.rotationSpeed;
        if (this.x < -50 || this.x > canvas.width + 50 || this.y < -50 || this.y > canvas.height + 50) {
            // Reset shape when it goes off-screen
            Object.assign(this, new Shape(Math.random() * canvas.width, Math.random() * canvas.height, Math.random() > 0.5 ? 'cube' : 'pyramid'));
        }
    }

    draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        ctx.beginPath();
        ctx.strokeStyle = document.body.classList.contains('light-theme') ? 'rgba(0, 0, 0, 0.2)' : 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1.5;
        
        if (this.type === 'cube') {
            ctx.rect(-this.size / 2, -this.size / 2, this.size, this.size);
        } else { // pyramid
            ctx.moveTo(0, -this.size / 2);
            ctx.lineTo(this.size / 2, this.size / 2);
            ctx.lineTo(-this.size / 2, this.size / 2);
            ctx.closePath();
        }
        ctx.stroke();
        ctx.restore();
    }
}

function initShapes() {
    shapes = [];
    const shapeCount = Math.floor((canvas.width * canvas.height) / 40000);
    for (let i = 0; i < shapeCount; i++) {
        shapes.push(new Shape(Math.random() * canvas.width, Math.random() * canvas.height, Math.random() > 0.5 ? 'cube' : 'pyramid'));
    }
}

function animateBackground() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    shapes.forEach(shape => {
        shape.update();
        shape.draw();
    });
    requestAnimationFrame(animateBackground);
}

window.addEventListener('resize', () => {
    setupCanvas();
    initShapes();
});

// --- INTERACTIVE CUBE TILT ---
scene.addEventListener('mousemove', (e) => {
    const rect = scene.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const rotateY = (e.clientX - centerX) / rect.width * 20; // Max 10deg rotation
    const rotateX = (centerY - e.clientY) / rect.height * 20; // Max 10deg rotation
    quizCube.style.setProperty('--rotateX', `${rotateX}deg`);
    quizCube.style.setProperty('--rotateY', `${rotateY}deg`);
});

scene.addEventListener('mouseleave', () => {
    quizCube.style.setProperty('--rotateX', `0deg`);
    quizCube.style.setProperty('--rotateY', `0deg`);
});

// --- QUIZ LOGIC ---
let shuffledQuestions, currentQuestionIndex;
let score = 0;
const questions = [
    { question: 'What is a "closure" in JavaScript?', answers: [{ text: 'A function bundled with its lexical environment', correct: true }, { text: 'A way to lock variables', correct: false }, { text: 'A syntax error', correct: false }] },
    { question: 'What does `git rebase` do?', answers: [{ text: 'Deletes a branch', correct: false }, { text: 'Moves or combines a sequence of commits', correct: true }, { text: 'Creates a merge commit', correct: false }] },
    { question: 'In CSS, which has the highest specificity?', answers: [{ text: 'Class selector', correct: false }, { text: 'Element selector', correct: false }, { text: 'Inline style attribute', correct: true }] },
    { question: 'What is the purpose of the `alt` attribute on an `<img>` tag?', answers: [{ text: 'To provide alternative text for screen readers', correct: true }, { text: 'To set the image alignment', correct: false }, { text: 'To link to the image source', correct: false }] },
    { question: 'Which HTTP status code means "Not Found"?', answers: [{ text: '200', correct: false }, { text: '500', correct: false }, { text: '404', correct: true }] }
];

function manageFaceVisibility(activeFaceId) {
    allFaces.forEach(face => {
        face.classList.remove('is-visible');
    });
    // Use a timeout to apply the class after the cube rotation starts,
    // so animations trigger when the face is in view.
    setTimeout(() => {
        document.getElementById(activeFaceId).classList.add('is-visible');
    }, 600); // Half of the cube transition time
}

function startGame() {
    score = 0;
    currentQuestionIndex = 0;
    shuffledQuestions = questions.sort(() => Math.random() - 0.5);
    quizCube.classList.remove('show-score');
    quizCube.classList.add('show-questions');
    manageFaceVisibility('question-screen');
    nextBtn.classList.add('hide');
    setNextQuestion();
}

function setNextQuestion() {
    resetState();
    if (shuffledQuestions.length > currentQuestionIndex) {
        showQuestion(shuffledQuestions[currentQuestionIndex]);
        // Re-trigger animation for the new question content
        manageFaceVisibility('question-screen');
    } else {
        showScore();
    }
}

function showQuestion(question) {
    progressTextElement.innerText = `Question ${currentQuestionIndex + 1} / ${questions.length}`;
    questionElement.innerText = question.question;
    question.answers.forEach(answer => {
        const button = document.createElement('button');
        button.innerText = answer.text;
        button.classList.add('btn', 'anim-item'); // Add anim-item for staggering
        if (answer.correct) button.dataset.correct = true;
        button.addEventListener('click', selectAnswer);
        answerButtonsElement.appendChild(button);
    });
}

function resetState() {
    nextBtn.classList.add('hide');
    while (answerButtonsElement.firstChild) {
        answerButtonsElement.removeChild(answerButtonsElement.firstChild);
    }
}

function selectAnswer(e) {
    const selectedButton = e.target;
    const correct = selectedButton.dataset.correct === 'true';
    if (correct) score++;
    
    Array.from(answerButtonsElement.children).forEach(button => {
        button.classList.add(button.dataset.correct ? 'correct' : 'wrong');
        button.disabled = true;
    });

    if (shuffledQuestions.length > currentQuestionIndex + 1) {
        nextBtn.classList.remove('hide');
    } else {
        nextBtn.innerText = 'Finish';
        nextBtn.classList.remove('hide');
        nextBtn.onclick = showScore;
    }
}

function showScore() {
    resetState();
    scoreTextElement.innerText = `You scored ${score} out of ${questions.length}!`;
    quizCube.classList.add('show-score');
    manageFaceVisibility('score-screen');
    
    nextBtn.innerText = 'Next';
    nextBtn.onclick = () => {
        currentQuestionIndex++;
        setNextQuestion();
    };
}

// --- EVENT LISTENERS & INITIALIZATION ---
startBtn.addEventListener('click', startGame);
nextBtn.addEventListener('click', () => {
    currentQuestionIndex++;
    setNextQuestion();
});
restartBtn.addEventListener('click', startGame);

// Initial Load
loadTheme();
setupCanvas();
initShapes();
animateBackground();