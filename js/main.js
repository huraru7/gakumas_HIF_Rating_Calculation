'use strict';

let r1InputMode = 'raw'; // 'raw' | 'corrected'

function setR1Mode(mode) {
    r1InputMode = mode;
    document.getElementById('r1ModeRaw').classList.toggle('active', mode === 'raw');
    document.getElementById('r1ModeCorrected').classList.toggle('active', mode === 'corrected');
    const note = document.getElementById('r1ModeNote');
    note.textContent = mode === 'raw' ? '※1.2倍補正は自動計算' : '※入力値をそのまま使用';
    update();
}

document.addEventListener('DOMContentLoaded', () => {
    const form        = document.getElementById('inputForm');
    const resultArea  = document.getElementById('result');
    const evalDisplay = document.getElementById('currentEval');

    form.addEventListener('input', update);

    function getInputs() {
        const vo = Math.min(3200, parseFloat(document.getElementById('paramVo').value) || 0);
        const da = Math.min(3200, parseFloat(document.getElementById('paramDa').value) || 0);
        const vi = Math.min(3200, parseFloat(document.getElementById('paramVi').value) || 0);
        const paramTotal = vo + da + vi;
        document.getElementById('paramTotalDisplay').textContent = paramTotal.toLocaleString();
        const r1Input = parseFloat(document.getElementById('round1Score').value) || 0;
        // 補正後モードの場合は1.2で割って実スコアに戻す（内部は常にrawで処理）
        const round1Score = r1InputMode === 'corrected' ? r1Input / 1.2 : r1Input;
        return {
            paramTotal,
            starQuality: parseFloat(document.getElementById('starQuality').value) || 0,
            round1Score,
            round2Score: parseFloat(document.getElementById('round2Score').value) || 0,
        };
    }

    function fmt(n) {
        if (n === null) return '到達不可';
        return n.toLocaleString() + ' pt';
    }

    function update() {
        const { paramTotal, starQuality, round1Score, round2Score } = getInputs();

        // 未入力ガイド
        const vo = parseFloat(document.getElementById('paramVo').value) || 0;
        const da = parseFloat(document.getElementById('paramDa').value) || 0;
        const vi = parseFloat(document.getElementById('paramVi').value) || 0;
        if (vo === 0 && da === 0 && vi === 0 && starQuality === 0 && round1Score === 0) {
            evalDisplay.textContent = '';
            evalDisplay.className   = 'eval-display';
            resultArea.innerHTML    = '<p class="guide">↑ パラメータ合計・スター性・ラウンド1スコアを入力してください</p>';
            return;
        }

        // ラウンド2スター性ボーナス表示
        const r2StarGain = Math.floor(getHifStarGainFromRound2(round2Score) * 1.5);
        document.getElementById('r2StarGain').textContent =
            round2Score > 0 ? `R2スター性ボーナス: +${r2StarGain}` : '';

        // 現在の評価値（ラウンド2スコアが入力されていれば表示）
        if (round2Score > 0) {
            const ev   = calcEvalScore(paramTotal, starQuality, round1Score, round2Score);
            const rank = evalScoreToRank(ev);
            evalDisplay.textContent = `現在の評価値: ${Math.floor(ev).toLocaleString()} pt  →  ${rank ?? 'SS未満'}`;
            evalDisplay.className   = 'eval-display rank-' + (rank ? rank.replace('+', 'p') : 'none');
        } else {
            evalDisplay.textContent = '';
            evalDisplay.className   = 'eval-display';
        }

        // 各ランクに必要なラウンド2スコアを逆算
        const results = calcRequiredRound2Scores(paramTotal, starQuality, round1Score);

        let html = `<table>
            <thead><tr>
                <th>ランク</th>
                <th>必要評価値</th>
                <th>必要ラウンド2スコア</th>
                <th>状態</th>
            </tr></thead><tbody>`;

        for (const r of results) {
            const impossible = r.neededScore === null;
            const achieved   = r.alreadyAchieved;
            const cleared    = !achieved && !impossible && round2Score > 0
                             && round2Score >= r.neededScore;

            let rowClass  = 'status-target';
            let statusText = '目標';
            let scoreText  = fmt(r.neededScore);

            if (achieved) {
                rowClass   = 'status-achieved';
                statusText = 'R2なしで達成';
                scoreText  = '—';
            } else if (cleared) {
                rowClass   = 'status-achieved';
                statusText = '達成済み';
            } else if (impossible) {
                rowClass   = 'status-impossible';
                statusText = '上限超過';
                scoreText  = '到達不可';
            }

            html += `<tr class="${rowClass}">
                <td class="rank-name">${r.name}</td>
                <td>${r.threshold.toLocaleString()} pt</td>
                <td class="score-cell">${scoreText}</td>
                <td>${statusText}</td>
            </tr>`;
        }

        html += '</tbody></table>';
        resultArea.innerHTML = html;
    }

    update();
});
