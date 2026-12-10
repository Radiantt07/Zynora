let recommendedLevel = 1,
    currentLevel = 1,
    memoryStart = 0,
    attentionStart = 0;

const $ = id => document.getElementById(id);

function show(id) {
    document
        .querySelectorAll('.screen')
        .forEach(x => x.classList.remove('active'));

    $(id).classList.add('active');

    window.scrollTo(0, 0);

    if (
        id === 'progress' ||
        id === 'caregiver' ||
        id === 'home' ||
        id === 'reminders'
    ) {
        loadData();
    }
}

async function api(url, opt = {}) {
    let r = await fetch(url, {
        headers: {
            'Content-Type': 'application/json'
        },
        ...opt
    });

    return r.json();
}

async function loadData() {
    const d = await api('/api/progress'),
        sessions = d.sessions || [];

    const mem = sessions.filter(x =>
        x.game.includes('Memory')
    );

    const att = sessions.filter(x =>
        x.game.includes('Attention')
    );

    const avg = a =>
        a.length
            ? Math.round(
                a.reduce(
                    (s, x) => s + Number(x.accuracy),
                    0
                ) / a.length
            )
            : null;

    const m = avg(mem),
        a = avg(att);

    $('memoryStat').textContent =
        m === null ? '--' : m + '%';

    $('attentionStat').textContent =
        a === null ? '--' : a + '%';

    $('sessionStat').textContent =
        sessions.length;

    $('pMemory').textContent =
        m === null ? '--' : m + '%';

    $('pAttention').textContent =
        a === null ? '--' : a + '%';

    $('pSessions').textContent =
        sessions.length;

    $('cSessions').textContent =
        sessions.length;

    $('cMemory').textContent =
        m === null ? '--' : m + '%';

    $('cAttention').textContent =
        a === null ? '--' : a + '%';

    $('recommendedLevel').textContent =
        recommendedLevel;

    $('pLevel').textContent =
        recommendedLevel;

    $('sessionTable').innerHTML = sessions
        .map(x => `
            <tr>
                <td>${x.game}</td>
                <td>${x.level}</td>
                <td>${x.score}</td>
                <td>${Math.round(x.accuracy)}%</td>
                <td>${x.created_at}</td>
            </tr>
        `)
        .join('');

    $('careTable').innerHTML = sessions
        .slice(0, 12)
        .map(x => `
            <tr>
                <td>${x.game}</td>
                <td>${x.level}</td>
                <td>${Math.round(x.accuracy)}%</td>
                <td>${x.score}</td>
            </tr>
        `)
        .join('');

    renderReminders(d.reminders || []);

    const rec = await api('/api/recommendation');

    recommendedLevel = rec.level || 1;

    $('recommendedLevel').textContent =
        recommendedLevel;

    $('pLevel').textContent =
        recommendedLevel;

    $('recommendation').textContent =
        '🤖 ' + rec.reason;

    $('progressInsight').innerHTML =
        '<b>AI/adaptive engine:</b> ' + rec.reason;

    $('careInsight').innerHTML =
        '<b>Caregiver insight:</b> ' + rec.reason;
}

function renderReminders(rs) {
    const html = rs
        .map(r => `
            <div class="rem ${r.done ? 'done' : ''}">
                🔔 <b>${r.title}</b>
                <br>
                ${r.time}
                <br>
                <span class="badge">${r.type}</span>
                <br>
                <button
                    class="secondary"
                    onclick="toggleReminder(${r.id})"
                >
                    ${r.done ? 'Mark pending' : 'Mark done'}
                </button>
            </div>
        `)
        .join('');

    $('remindersList').innerHTML = html;

    $('homeReminders').innerHTML = rs
        .slice(0, 4)
        .map(r => `
            <p>
                ${r.done ? '✅' : '⏰'}
                ${r.title} —
                <b>${r.time}</b>
            </p>
        `)
        .join('');
}

async function toggleReminder(id) {
    await api(
        '/api/reminder/' + id + '/toggle',
        {
            method: 'POST'
        }
    );

    loadData();
}

function voiceHelp() {
    if ('speechSynthesis' in window) {
        speechSynthesis.cancel();

        speechSynthesis.speak(
            new SpeechSynthesisUtterance(
                'Welcome to Zynora. ' +
                'You can start a memory game, ' +
                'check your reminders, ' +
                'or view your progress.'
            )
        );

        $('voiceStatus').textContent = '🔊 Speaking...';
    } else {
        alert(
            'Voice output is not supported by this browser.'
        );
    }
}

function setLanguage() {
    alert(
        'Prototype language selected: ' +
        $('language').value +
        '. Production version can connect regional-language speech and translation models.'
    );
}

async function save(
    game,
    level,
    score,
    accuracy,
    duration
) {
    await api('/api/session', {
        method: 'POST',
        body: JSON.stringify({
            game,
            level,
            score,
            accuracy,
            duration
        })
    });

    await loadData();
}

function startMemory() {
    show('memory');

    currentLevel = recommendedLevel;

    $('memoryLevel').textContent =
        'Level ' + currentLevel;

    $('memoryResult').textContent = '';

    const pairCount = Math.min(
        5,
        2 + Math.ceil(currentLevel / 3)
    );

    const icons = [
        '🍎',
        '🌸',
        '🐶',
        '⭐',
        '🏠',
        '🌻',
        '🚲',
        '☀️',
        '🐘',
        '🎵'
    ].slice(0, pairCount);

    let arr = [...icons, ...icons]
        .sort(() => Math.random() - 0.5);

    let open = [];
    let matched = 0;
    let start = performance.now();

    const g = $('memoryGrid');

    g.style.gridTemplateColumns =
        `repeat(${arr.length > 8 ? 5 : 4}, 1fr)`;

    g.innerHTML = '';

    $('memoryInstruction').textContent =
        `Level ${currentLevel}: Match ${pairCount} pairs.`;

    arr.forEach((icon, i) => {
        let b = document.createElement('button');

        b.className = 'tile';
        b.textContent = '?';

        b.onclick = () => {
            if (
                open.length === 2 ||
                b.classList.contains('open')
            ) {
                return;
            }

            b.textContent = icon;
            b.classList.add('open');

            open.push({
                b,
                icon
            });

            if (open.length === 2) {
                if (open[0].icon === open[1].icon) {
                    matched++;
                    open = [];

                    if (matched === pairCount) {
                        let duration =
                            (performance.now() - start) / 1000;

                        let score = Math.min(
                            100,
                            Math.round(
                                60 +
                                40 *
                                (matched / pairCount)
                            )
                        );

                        save(
                            'Memory Match',
                            currentLevel,
                            score,
                            score,
                            duration
                        );

                        $('memoryResult').textContent =
                            `🎉 Completed Level ${currentLevel}! ` +
                            `Score: ${score}/100`;
                    }
                } else {
                    setTimeout(() => {
                        open.forEach(x => {
                            x.b.textContent = '?';
                            x.b.classList.remove('open');
                        });

                        open = [];
                    }, 650);
                }
            }
        };

        g.appendChild(b);
    });
}

function startAttention() {
    show('attention');

    currentLevel = recommendedLevel;

    $('attentionLevel').textContent =
        'Level ' + currentLevel;

    attentionStart = performance.now();

    let n = Math.min(
        4,
        2 + Math.ceil(currentLevel / 4)
    );

    let target = '★',
        different = '☆';

    $('attentionQuestion').textContent =
        `Find the different symbol (${n} options):`;

    let c = $('attentionChoices');

    c.innerHTML = '';

    for (let i = 0; i < n; i++) {
        let b = document.createElement('button');

        let correct =
            i === Math.floor(Math.random() * n);

        b.textContent = correct
            ? `${target} ${different} ${target}`
            : `${target} ${target} ${target}`;

        b.onclick = () => {
            let dur =
                (performance.now() - attentionStart) / 1000;

            let score = correct
                ? Math.min(
                    100,
                    70 + currentLevel * 3
                )
                : 35;

            save(
                'Attention Test',
                currentLevel,
                score,
                score,
                dur
            );

            $('attentionResult').textContent =
                correct
                    ? '🎉 Correct!'
                    : 'Keep practicing — result recorded.';
        };

        c.appendChild(b);
    }
}

function startPattern() {
    show('pattern');

    currentLevel = recommendedLevel;

    $('patternLevel').textContent =
        'Level ' + currentLevel;

    let seq =
        currentLevel < 4
            ? '🔵 🔴 🔵 🔴 ?'
            : currentLevel < 7
                ? '🔵 🔴 🟢 🔵 🔴 ?'
                : '🔵 🟡 🔴 🔵 🟡 ?';

    $('patternQuestion').textContent =
        'What comes next? ' + seq;

    let correct =
        currentLevel < 4
            ? '🔵'
            : currentLevel < 7
                ? '🟢'
                : '🔴';

    let opts = [
        correct,
        '🟣',
        '🟢',
        '⭐'
    ].sort(() => Math.random() - 0.5);

    $('patternChoices').innerHTML = opts
        .map(
            x =>
                `<button onclick="patternAnswer('${x}','${correct}')">
                    ${x}
                </button>`
        )
        .join('');
}

function patternAnswer(x, c) {
    let ok = x === c;

    let score = ok
        ? Math.min(
            100,
            75 + currentLevel * 2
        )
        : 35;

    save(
        'Pattern Recognition',
        currentLevel,
        score,
        score,
        3
    );

    $('patternResult').textContent =
        ok
            ? '🎉 Correct pattern!'
            : 'Not quite — your result was recorded.';
}

function startRoutine() {
    show('routine');

    currentLevel = recommendedLevel;

    $('routineLevel').textContent =
        'Level ' + currentLevel;

    let q =
        currentLevel < 4
            ? 'Which comes first in the morning?'
            : currentLevel < 7
                ? 'What usually comes after brushing teeth?'
                : 'Which order is most appropriate?';

    $('routineQuestion').textContent = q;

    let opts =
        currentLevel < 4
            ? [
                '🌞 Wake up',
                '🍽️ Dinner',
                '🌙 Sleep',
                '🚶 Evening walk'
            ]
            : currentLevel < 7
                ? [
                    '🍽️ Breakfast',
                    '🌙 Sleep',
                    '🎬 Movie',
                    '🛏️ Bed'
                ]
                : [
                    '🌞 Wake up → 🪥 Brush → 🍽️ Breakfast',
                    '🍽️ Dinner → 🌞 Wake up → 🛏️ Sleep',
                    '🛏️ Sleep → 🍽️ Dinner → 🌞 Wake up',
                    '🎬 Movie → 🛏️ Sleep → 🌞 Wake up'
                ];

    $('routineChoices').innerHTML = opts
        .map(
            (x, i) =>
                `<button onclick="routineAnswer(${i === 0})">
                    ${x}
                </button>`
        )
        .join('');
}

function routineAnswer(ok) {
    let score = ok
        ? Math.min(
            100,
            75 + currentLevel * 2
        )
        : 35;

    save(
        'Daily Routine Recall',
        currentLevel,
        score,
        score,
        3
    );

    $('routineResult').textContent =
        ok
            ? '🎉 Correct!'
            : 'Keep practicing — result recorded.';
}

function generateReport() {
    api('/api/progress').then(d => {
        let text =
            `MindSaathi Progress Report\n` +
            `Patient: Ravi Kumar\n` +
            `Sessions: ${d.session_count}\n` +
            `Generated: ${new Date().toLocaleString()}\n\n` +
            `This prototype report is for demonstration only.`;

        let blob = new Blob(
            [text],
            {
                type: 'text/plain'
            }
        );

        let a = document.createElement('a');

        a.href = URL.createObjectURL(blob);

        a.download =
            'MindSaathi_Progress_Report.txt';

        a.click();
    });
}

loadData();