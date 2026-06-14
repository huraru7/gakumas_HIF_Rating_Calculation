'use strict';

// 出典: 外部公開ソースより引用・保存
/** ラウンド2獲得スコアから獲得するスター性 */
function getHifStarGainFromRound2(round2Score) {
    const score = round2Score || 0;
    let value;
    if (score <= 400000) value = score * 0.0001875;
    else if (score <= 600000) value = 75 + (score - 400000) * 0.000225;
    else if (score <= 1000000) value = 120 + (score - 600000) * 0.000075;
    else value = 150;
    return Math.ceil(value);
}

// ---- 本戦スコア評価点テーブル (ソースコード準拠) ----

/**
 * ラウンド1スコア評価点
 * rawスコアをそのままテーブルに通す
 * (ソース内では corrected/1.2 = raw と等価)
 */
function getHifRound1Eval(rawScore) {
    const s = rawScore || 0;
    if (s <= 300000) return 0;
    if (s <= 700000)  return Math.floor((s - 300000) * 0.01);
    if (s <= 1000000) return Math.floor(4000 + (s - 700000)  * 0.003);
    if (s <= 1200000) return Math.floor(4900 + (s - 1000000) * 0.002);
    if (s <= 1400000) return Math.floor(5300 + (s - 1200000) * 0.001);
    return 5500;
}

/** ラウンド2スコア評価点 */
function getHifRound2Eval(score) {
    const s = score || 0;
    if (s <= 600000)  return 0;
    if (s <= 900000)  return Math.floor((s - 600000)  * 0.004);
    if (s <= 1500000) return Math.floor(1200 + (s - 900000)  * 0.008);
    if (s <= 2000000) return Math.floor(6000 + (s - 1500000) * 0.002);
    if (s <= 2400000) return Math.floor(7000 + (s - 2000000) * 0.001);
    return 7400;
}

// ---- 評価値計算 ----

/**
 * 評価値を計算する
 * R2スコアからスター性ボーナス(×1.5)が加算される点に注意
 *
 * @param {number} paramTotal  - ボーカル+ダンス+ビジュアル合計 (各3200上限)
 * @param {number} starQuality - スター性 (上限1110)
 * @param {number} r1Score     - ラウンド1実際のスコア
 * @param {number} r2Score     - ラウンド2スコア
 */
function calcEvalScore(paramTotal, starQuality, r1Score, r2Score) {
    const cappedStar = Math.min(1110, starQuality || 0);
    const r2StarGain = Math.floor(getHifStarGainFromRound2(r2Score) * 1.5);
    const statStarPart = Math.floor(paramTotal * 2 + (r2StarGain + cappedStar) * 7.5);
    return statStarPart + getHifRound1Eval(r1Score) + getHifRound2Eval(r2Score) - 2000;
}

// ---- ランク定義 ----

const RANKS = [
    { name: 'S5',   threshold: 35000 },
    { name: 'S4+',  threshold: 30000 },
    { name: 'S4',   threshold: 26000 },
    { name: 'SSS+', threshold: 23000 },
    { name: 'SSS',  threshold: 20000 },
    { name: 'SS+',  threshold: 18000 },
    { name: 'SS',   threshold: 16000 },
];

/** 評価値からランク名を返す（SS未満はnull） */
function evalScoreToRank(evalScore) {
    for (const rank of RANKS) {
        if (evalScore >= rank.threshold) return rank.name;
    }
    return null;
}

/**
 * 各ランクに必要なラウンド2スコアを二分探索で逆算する
 * R2スコアがスター性にも影響するため解析的逆算が困難なため二分探索を使用
 */
function calcRequiredRound2Scores(paramTotal, starQuality, r1Score) {
    const evalAt = (r2) => calcEvalScore(paramTotal, starQuality, r1Score, r2);

    return RANKS.map(rank => {
        const currentEval = evalAt(0);
        if (currentEval >= rank.threshold) {
            return { name: rank.name, threshold: rank.threshold, neededScore: 0, alreadyAchieved: true };
        }

        // 二分探索
        let lo = 0, hi = 2400000, ans = -1;
        while (lo <= hi) {
            const mid = Math.floor((lo + hi) / 2);
            if (evalAt(mid) >= rank.threshold) {
                ans = mid;
                hi = mid - 1;
            } else {
                lo = mid + 1;
            }
        }

        return {
            name: rank.name,
            threshold: rank.threshold,
            neededScore: ans === -1 ? null : ans,
            alreadyAchieved: false,
        };
    });
}
