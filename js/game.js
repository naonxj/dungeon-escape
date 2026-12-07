import { WIDTH, HEIGHT, levels, CONFIG } from './levels.js';
import { makePlayer, overlap, jump, move } from './player.js';
import { render } from './render.js';

const $ = id => document.getElementById(id);
const ctx = $('game').getContext('2d');

let state = 'READY',
    stage = 0,
    level,
    player,
    hp,
    score,
    time,
    stageTime,
    inputs,
    jumps,
    notice = '',
    last = null,
    failures = {},
    moving = [],
    enemies = [],
    collected = new Set();

const held = new Set();

let moveInputs = 0;
let moveActions = 0;

const labels = {
    READY: '대기',
    PLAYING: '진행 중',
    PAUSED: '일시정지',
    SUCCESS: '성공',
    GAME_OVER: '실패'
};

// 스테이지 불러오기
function loadStage(i) {
    stage = i;
    level = levels[i];
    stageTime = 0;
    player = makePlayer(level.spawn);
    collected = new Set();

    moving = (level.moving || []).map(b => ({
        ...b,
        base: b.x,
        dx: 0
    }));

    enemies = level.enemies.map(b => ({
        ...b,
        base: b.x
    }));

    held.clear();
}

// 현재 게임 상태 초기화
function reset() {
    hp = 3;
    score = 0;
    time = 0;
    inputs = 0;
    jumps = 0;
    moveInputs = 0;
    moveActions = 0;
    failures = {};
    notice = '';

    loadStage(0);
}

function setState(s) {
    state = s;
    held.clear();
    sync();
}

function start() {
    reset();
    setState('PLAYING');
}

function toggle() {
    if (state === 'PLAYING') {
        setState('PAUSED');
    } else if (state === 'PAUSED') {
        setState('PLAYING');
    }
}

// 게임 화면 및 상태 표시
function sync() {
    $('status').textContent =
        labels[state] + ' / ' + (stage + 1) + ' · ' + level.name;

    $('hp').textContent =
        '♥'.repeat(hp) + '♡'.repeat(3 - hp);

    $('score').textContent = score;

    $('keys').textContent =
        collected.size + '/' + level.keys.length;

    $('time').textContent = time.toFixed(1) + '초';

    $('notice').textContent = notice;

    $('debug').textContent =
        `이동 입력 ${moveInputs}회 / 이동 동작 ${moveActions}회` +
        ` · 점프 입력 ${inputs}회 / 실제 점프 ${jumps}회` +
        ` · 점프 속도 ${CONFIG.jumpSpeed} px/s` +
        ` · 피해 ${JSON.stringify(failures)}`;

    $('overlay').hidden = state === 'PLAYING';

    $('pause').disabled =
        !['PLAYING', 'PAUSED'].includes(state);

    $('pause').textContent =
        state === 'PAUSED' ? '재개' : '일시정지';

    const messages = {
        READY: [
            '던전의 문이 열린다',
            '세 개의 던전에서 열쇠를 모아 탈출하세요.',
            '게임 시작'
        ],
        PAUSED: [
            '일시정지',
            '재개하면 멈춘 시점부터 이어집니다.',
            '재개'
        ],
        SUCCESS: [
            '탈출 성공!',
            `3개 스테이지 완료 · ${score}점 · ${time.toFixed(1)}초`,
            '다시 시작'
        ],
        GAME_OVER: [
            '게임 실패',
            `체력 소진 · ${score}점 · ${time.toFixed(1)}초`,
            '다시 시작'
        ]
    };

    if (messages[state]) {
        const [a, b, c] = messages[state];

        $('message').textContent = a;
        $('detail').textContent = b;
        $('start').textContent = c;
    }
}

// 피해 처리
function damage(reason) {
    failures[reason] = (failures[reason] || 0) + 1;

    hp--;

    notice = reason + ' · 체력 1 감소';

    if (hp === 0) {
        setState('GAME_OVER');
        return;
    }

    player = makePlayer(level.spawn);
    held.clear();
}

// 게임 상태 업데이트
function update(dt) {
    time += dt;
    stageTime += dt;

    // 이동 발판
    for (const b of moving) {
        const old = b.x;

        b.x = b.base +
            Math.sin(stageTime * 2 * Math.PI / b.period) *
            b.amplitude;

        b.dx = b.x - old;
    }

    // 몬스터 이동
    for (const e of enemies) {
        e.x = e.base +
            Math.sin(stageTime * 2 * Math.PI / e.period) *
            e.amplitude;
    }

    const dir =
        Number(held.has('KeyD') || held.has('ArrowRight')) -
        Number(held.has('KeyA') || held.has('ArrowLeft'));

    move(
        player,
        dir,
        dt,
        [...level.platforms, ...moving]
    );

    // 추락 검사
    if (player.y > HEIGHT) {
        damage('추락');
        return;
    }

    // 함정 충돌 검사
    if (level.spikes.some(s => overlap(player, s))) {
        damage('함정');
        return;
    }

    // 몬스터 충돌 검사
    if (enemies.some(e => overlap(player, e))) {
        damage('몬스터');
        return;
    }

    // 열쇠 획득
    level.keys.forEach((k, i) => {
        if (!collected.has(i) && overlap(player, k)) {
            collected.add(i);
            score += 100;

            notice = collected.size === level.keys.length
                ? '모든 열쇠 획득! 탈출구 개방'
                : '열쇠 획득!';
        }
    });

    // 탈출구 검사
    if (overlap(player, level.exit)) {
        if (collected.size === level.keys.length) {
            score += 500;

            if (stage === levels.length - 1) {
                notice = '던전 탈출 완료';
                setState('SUCCESS');
            } else {
                loadStage(stage + 1);
                notice = '다음 던전: ' + level.name;
            }
        } else {
            notice = '탈출구 잠김 · 모든 열쇠가 필요합니다.';
        }
    }
}

// 키보드 입력 처리
const keys = new Set([
    'KeyA',
    'KeyD',
    'ArrowLeft',
    'ArrowRight',
    'Space',
    'KeyP',
    'Escape'
]);

window.addEventListener('keydown', e => {
    if (
        !keys.has(e.code) ||
        e.target instanceof HTMLButtonElement
    ) {
        return;
    }

    e.preventDefault();

    // 키 자동 반복 방지
    if (e.repeat) return;

    if (e.code === 'KeyP' || e.code === 'Escape') {
        toggle();
        return;
    }

    if (state !== 'PLAYING') return;

    // 점프 입력 검사
    if (e.code === 'Space') {
        inputs++;

        if (jump(player)) {
            jumps++;
        }
    } else {
        // 이동 입력 검사
        moveInputs++;

        if (!held.has(e.code)) {
            const dir =
                e.code === 'KeyD' ||
                e.code === 'ArrowRight'
                    ? 1
                    : -1;

            const before = player.x;

            player.x = Math.max(
                0,
                Math.min(
                    WIDTH - player.w,
                    player.x + dir * 4
                )
            );

            if (player.x !== before) {
                moveActions++;
            }

            held.add(e.code);
        }
    }
});

window.addEventListener('keyup', e => {
    held.delete(e.code);
});

// 포커스 이탈 시 자동 일시정지
function blur() {
    if (state === 'PLAYING') {
        setState('PAUSED');
    }

    held.clear();
}

window.addEventListener('blur', blur);

document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        blur();
    }
});

// 게임 버튼 처리
$('start').onclick = () => {
    if (state === 'PAUSED') {
        toggle();
    } else {
        start();
    }

    $('start').blur();
};

$('pause').onclick = () => {
    toggle();
    $('pause').blur();
};

$('restart').onclick = () => {
    start();
    $('restart').blur();
};

// 메인 게임 루프
function frame(now) {
    const dt = last === null
        ? 0
        : Math.min((now - last) / 1000, 0.05);

    last = now;

    if (state === 'PLAYING') {
        const n = Math.max(
            1,
            Math.ceil(dt / (1 / 120))
        );

        for (
            let i = 0;
            i < n && state === 'PLAYING';
            i++
        ) {
            update(dt / n);
        }
    }

    render(ctx, {
        level,
        player,
        moving,
        enemies,
        collected,
        time: stageTime,
        stage
    });

    sync();

    requestAnimationFrame(frame);
}

reset();
sync();
requestAnimationFrame(frame);


// ========================================
// T02-C12 연속 입력 10회 자동 검사
// ========================================

let testCount = 0;

const testButton = document.createElement('button');
testButton.textContent = '이동 입력 10회 검사 (새 판)';

const report = document.createElement('p');
report.style.whiteSpace = 'pre-wrap';
report.textContent = '검사 미실행 - 버튼을 눌러주세요.';
report.style.color = '#cbd5e1';

document.querySelector('details').append(
    testButton,
    report
);

testButton.onclick = async () => {

    testButton.disabled = true;
    testCount++;

    report.textContent = '검사 진행 중...';
    report.style.color = '#facc15';

    start();
    testButton.blur();

    const startX = player.x;
    const startTime = performance.now();

    for (let i = 0; i < 10; i++) {

        window.dispatchEvent(
            new KeyboardEvent('keydown', {
                code: 'KeyD',
                bubbles: true,
                cancelable: true
            })
        );

        window.dispatchEvent(
            new KeyboardEvent('keyup', {
                code: 'KeyD',
                bubbles: true
            })
        );

        report.textContent =
            `검사 진행 중... ${i + 1}/10`;

        await new Promise(
            resolve => setTimeout(resolve, 50)
        );
    }

    const ms = performance.now() - startTime;
    const delta = player.x - startX;

    setState('PAUSED');

    const ok =
        moveInputs === 10 &&
        moveActions === 10 &&
        delta === 40 &&
        ms <= 1000;

    report.textContent =
        `검사 회차: ${testCount}회차\n` +
        `검사 시각: ${new Date().toLocaleTimeString('ko-KR')}\n` +
        `검사 결과: ${ok ? 'PASS' : 'FAIL'}\n` +
        `입력 이벤트: ${moveInputs}회\n` +
        `실제 이동 동작: ${moveActions}회\n` +
        `위치 변화: ${delta.toFixed(1)}px\n` +
        `소요 시간: ${ms.toFixed(2)}ms\n` +
        `입력 누락: ${Math.max(0, moveInputs - moveActions)}건\n` +
        `중복 동작: ${Math.max(0, moveActions - moveInputs)}건`;

    report.style.color =
        ok ? '#4ade80' : '#f87171';

    testButton.disabled = false;
};