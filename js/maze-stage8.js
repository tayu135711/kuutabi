/* =========================================================
maze-stage8.js — ステージ8: パン屋さんの島
(2026/08/06 新規追加)
依存: maze-render.js, maze-generate.js
テーマ: パン。きつね色〜黄金色主体の、これまでにない
あたたかい配色でシリーズにアクセントをつける。
========================================================= */
/* ---------------------------------------------------------
ステージ8: パン屋さんの島
雑魚はパン料理系5種、ボスは「大あくびフランスパン将軍」。
--------------------------------------------------------- */
const STAGE8_VILLAGE_SEED = 880400;
const STAGE8_F1_SEED = 880401;
const STAGE8_F2_SEED = 880402;
let stage8Floor = 1;
// 2027/01/02 追加: まるパン村入口の見習い番兵(強制戦闘イベント)。
// 勝利で defeatedStage8ApprenticeGuard が立ち、壁が外れて二度と出ない。
// 敗北・リタイアではフラグが立たず、島へ戻って再挑戦できる。
const STAGE8_APPRENTICE_GUARD_FLAG = "defeatedStage8ApprenticeGuard";
let stage8ApprenticeGuard = null;
let stage8ApprenticeWall = [];
let stage8ApprenticeEventStarted = false;
/** 2026/09/03 追加: ステージ8ボス部屋のステルス警告用。ボスゲートの座標を控えておき、
* 毎フレーム距離をチェックして「そっと近づこう」の警告テキストを2段階で出す。
* 実際の戦闘トリガーは既存のボスゲート(確認ダイアログ)のままで、ここでは
* テキスト表示のみを行う(共有の敵AI/追跡ロジックには一切手を入れない)。 */
let stage8GuardGateX = null;
let stage8GuardGateZ = null;
let stage8GuardHintTier = 0;
/* ---------------------------------------------------------
迷宮再設計 Phase 3 (2026/12/09 追加): 発酵・食べられる壁・焼き色
1階「パンの棚」: 窯の熱で壁が膨らみ、20秒ごとに近道のパターンA/Bが
入れ替わる (本線はどちらのパターンでも必ず通れる)。パンの壁は
調べると食べられて近道が開く (1回の入場で3回まで。入り直すと回復)。
小麦粉の足跡の先に隠しの棚、窯の裏の壁を食べると家具「窯の置物」。
2階「窯の中」9x11: 膨らむ壁の応用＋焼き色の順番 (うすい→きつね色→
こんがり。順番は1階の棚の焼き色で分かる。間違えてもリセットのみ)。
改変3つ (扉ずらし・一方通行近道・ボス前は発酵室=静かな間+回復。
発酵室では壁は止まっている)。
--------------------------------------------------------- */
/** 発酵でパターンが入れ替わる周期 (秒) */
const STAGE8_FERMENT_PERIOD_SEC = 20;
/** 1回の入場でパンの壁を食べられる回数 */
const STAGE8_EAT_MAX_PER_ENTRY = 3;
/**
* 閉じようとしている発酵壁の矩形に、主人公の体が重なっているか (純粋関数)。
* 壁はセル1辺分 (CELL=5) の長さがあるため、中心からの距離だけで判定すると、
* 端寄りを横切っている主人公の位置に壁が閉じてめり込む。壁矩形を主人公の
* 壁判定半径0.4と小さな余白0.15で広げ、その中では閉じない。
*/
function stage8FermentWallBlockedByPlayer(px, pz, wall) {
	const clearance = .55;
	return Math.abs(px - wall.cx) <= wall.w / 2 + clearance && Math.abs(pz - wall.cz) <= wall.d / 2 + clearance;
}
if (typeof window !== "undefined") window.stage8FermentWallBlockedByPlayer = stage8FermentWallBlockedByPlayer;
let stage8Ferment = null;
let stage8EdibleWalls = [];
let stage8EatState = {
	eatsLeft: STAGE8_EAT_MAX_PER_ENTRY,
	eatenIds: []
};
let stage8BakeShelfPos = null;
let stage8KilnRoom = null;
// 窯の種火 (2階): 炭の岩ではなく窯そのものを調べる (S7炭掘りとの差別化)
let stage8SeedKiln = null;
let stage8FlourHintPos = null;
let stage8FlourHintShown = false;
let stage8FieldHintUntil = 0;
let stage8FieldInteractUntil = 0;
// 2026/12/27修正(周FK): 調べる判定は押下エッジで見る。クールダウンだけだと
// 決定キー長押しで約0.9秒ごとに再発動し、会話・メニューを長押しで閉じた
// 瞬間にも新しい押下なしで発動していた(宝箱・スイッチと同系統)。
let stage8FieldInteractKeyWasDown = false;
let stage8BreadWallMat = null;
// 開く側の壁の消失フェード(判定は即時外し、見た目だけ縮めて消す)
let stage8FadingWalls = [];
function stage8FadeOutWall(handle) {
	if (!handle) return;
	mazeWallColliders = mazeWallColliders.filter((c) => c !== handle.collider);
	stage8FadingWalls.push({
		handle,
		t: 1
	});
}
function stage8UpdateFadingWalls(dt) {
	if (!stage8FadingWalls.length) return;
	for (const fw of stage8FadingWalls) {
		fw.t = Math.max(0, fw.t - Math.max(0, dt) / .45);
		// loop40: 線形だと縮み始め・終わりで速度が跳ぶため包絡を掛ける
		// (0.45秒・終端・判定切替時刻は不変)
		// loop58: 下限0.02だと高さ0.05の壁が最後に二値で消えていた(loop57と同系統)
		if (fw.handle.mesh) fw.handle.mesh.scale.y = Math.max(.001, fw.t * fw.t * (3 - 2 * fw.t));
		// 2026/12/16 修正(モーション点検ループ13): 縮小フェードの完了時に
		// removeRemovableWallSegment の沈下演出がもう一度始まる二重演出に
		// なっていた。フェード完了時は即時除去する(判定切替時刻は不変)。
		if (fw.t <= 0) removeRemovableWallSegment(fw.handle, { instant: true });
	}
	stage8FadingWalls = stage8FadingWalls.filter((fw) => fw.t > 0);
}
/** 辺のキー (buildMazeWallsFromGrid の removableEdgeKeys と同じ形) (純粋関数) */
function stage8EdgeKey(edge) {
	return edge.dir === "E" ? `V:${edge.r}:${edge.c + 1}` : `H:${edge.r + 1}:${edge.c}`;
}
if (typeof window !== "undefined") window.stage8EdgeKey = stage8EdgeKey;
/** 発酵のパターンでその辺が開いているか (A=辺0が開く / B=辺1が開く) (純粋関数) */
function stage8FermentEdgeOpen(pattern, edgeIndex) {
	return pattern === "A" ? edgeIndex === 0 : edgeIndex === 1;
}
if (typeof window !== "undefined") window.stage8FermentEdgeOpen = stage8FermentEdgeOpen;
/** パンの壁を食べる回数の状態を作る (入場ごとに作り直す=回復) (純粋関数) */
function stage8CreateEatState() {
	return {
		eatsLeft: STAGE8_EAT_MAX_PER_ENTRY,
		eatenIds: []
	};
}
if (typeof window !== "undefined") window.stage8CreateEatState = stage8CreateEatState;
/**
* パンの壁を1枚食べる判定 (純粋関数)。
* 'eaten'=食べられた / 'already'=もう食べた壁 / 'full'=おなかいっぱい (入り直すと回復)。
*/
function stage8EatBreadWall(state, wallId) {
	if (state.eatenIds.includes(wallId)) return "already";
	if (state.eatsLeft <= 0) return "full";
	state.eatsLeft--;
	state.eatenIds.push(wallId);
	return "eaten";
}
if (typeof window !== "undefined") window.stage8EatBreadWall = stage8EatBreadWall;
/**
* 近道になる閉じた辺を探す (発酵・食べられる壁・焼き色ゲートの候補選び)。
* 開けると入口→ゴールの距離が minSaving 以上縮む辺を、互いに離れた順に返す。
* 入口・ゴールのセルに接する辺は除く (本線の形を変えないため)。
* 候補が足りない場合は条件を段階的に緩める (詰まないための保険)。
*/
function stage8FindShortcutEdges(grid, cols, rows, goal, excludeKeys, count, minSaving) {
	const baseDist = bfsDistances(grid, cols, rows, 0, 0);
	const baseGoal = baseDist[goal.r][goal.c];
	if (baseGoal <= 0) return [];
	const candidates = [];
	for (let r = 0; r < rows; r++) {
		for (let c = 0; c < cols; c++) {
			if (baseDist[r][c] < 0) continue;
			for (const dir of ["E", "S"]) {
				const nr = dir === "S" ? r + 1 : r;
				const nc = dir === "E" ? c + 1 : c;
				if (nr >= rows || nc >= cols) continue;
				if (baseDist[nr][nc] < 0) continue;
				if (r === 0 && c === 0 || nr === 0 && nc === 0) continue;
				if (r === goal.r && c === goal.c || nr === goal.r && nc === goal.c) continue;
				const edge = {
					r,
					c,
					dir
				};
				if (excludeKeys.has(stage8EdgeKey(edge))) continue;
				const open = dir === "E" ? !grid[r][c].walls.E : !grid[r][c].walls.S;
				if (open) continue;
				setMazeEdge(grid, r, c, dir, true);
				const nd = bfsDistances(grid, cols, rows, 0, 0)[goal.r][goal.c];
				setMazeEdge(grid, r, c, dir, false);
				if (nd < 0) continue;
				candidates.push({
					...edge,
					saving: baseGoal - nd
				});
			}
		}
	}
	candidates.sort((a, b) => b.saving - a.saving);
	const chosen = [];
	const chosenKeys = new Set();
	// 条件を段階的に緩める: 縮みが足りる辺 → 少しでも縮む辺 → どの閉じた辺でも
	for (const need of [
		minSaving,
		2,
		1,
		0
	]) {
		for (const cand of candidates) {
			if (chosen.length >= count) break;
			if (cand.saving < need) continue;
			const key = stage8EdgeKey(cand);
			if (chosenKeys.has(key)) continue;
			const separated = chosen.every((e) => Math.abs(e.r - cand.r) + Math.abs(e.c - cand.c) >= 3);
			if (!separated && need > 0) continue;
			chosen.push({
				r: cand.r,
				c: cand.c,
				dir: cand.dir
			});
			chosenKeys.add(key);
		}
		if (chosen.length >= count) break;
	}
	return chosen;
}
if (typeof window !== "undefined") window.stage8FindShortcutEdges = stage8FindShortcutEdges;
/**
* 2階の必須寄り道「窯の種火」の配置を決める (純粋関数)。
* grid は一方通行近道・発酵・焼き色の辺を閉じた台帳用グリッドを渡す。
* 本線の距離帯55〜70%の辺をゲートで塞ぎ、距離帯30〜50%・本線から
* 2セル以上外れた行き止まりのスイッチを押すまでボスへ進めない形にする。
* 台帳の pick は条件を段階的に緩めるため、ここでは pick を使わず
* 全条件を自前で検証し、満たす候補が無ければ null を返して
* ゲートを置かない安全側に倒す。検証する状態は、ゲート閉＋
* 発酵A/B・焼き色近道の開閉の全組み合わせで「スイッチ・宝箱・敵へ
* 到達でき、ボスへは到達できない」ことと、ゲート開でボスへ
* 到達できること。一方通行近道の辺は呼び出し側でスイッチを
* ゲートの奥に置くことで迂回を防ぐ (辺自体は excludeKeys で除く)。
*/
function stage8PlanSeedFire(grid, cols, rows, goal, excludeEdgeKeys, fermentEdges, bakeEdge, reservedCellKeys) {
	const keyOf = (r, c) => r + "," + c;
	const dist = bfsDistances(grid, cols, rows, 0, 0);
	const goalDist = dist[goal.r][goal.c];
	if (goalDist <= 0) return null;
	const openNeighbors = (g, r, c) => {
		const cell = g[r][c];
		const out = [];
		if (!cell.walls.N && r > 0) out.push({
			r: r - 1,
			c
		});
		if (!cell.walls.S && r + 1 < rows) out.push({
			r: r + 1,
			c
		});
		if (!cell.walls.E && c + 1 < cols) out.push({
			r,
			c: c + 1
		});
		if (!cell.walls.W && c > 0) out.push({
			r,
			c: c - 1
		});
		return out;
	};
	// 本線 (入口からゴールへの最短路1本) を距離の降順にたどって復元する
	const mainPath = new Set();
	{
		let cur = {
			r: goal.r,
			c: goal.c
		};
		mainPath.add(keyOf(cur.r, cur.c));
		while (!(cur.r === 0 && cur.c === 0)) {
			const next = openNeighbors(grid, cur.r, cur.c).find((nb) => dist[nb.r][nb.c] === dist[cur.r][cur.c] - 1);
			if (!next) return null;
			cur = next;
			mainPath.add(keyOf(cur.r, cur.c));
		}
	}
	// 本線からの外れ具合 (本線セルを起点にしたBFS距離)
	const offPath = Array.from({ length: rows }, () => new Array(cols).fill(-1));
	{
		const queue = [];
		for (const k of mainPath) {
			const parts = k.split(",").map(Number);
			offPath[parts[0]][parts[1]] = 0;
			queue.push({
				r: parts[0],
				c: parts[1]
			});
		}
		while (queue.length) {
			const cur = queue.shift();
			for (const nb of openNeighbors(grid, cur.r, cur.c)) {
				if (offPath[nb.r][nb.c] === -1) {
					offPath[nb.r][nb.c] = offPath[cur.r][cur.c] + 1;
					queue.push(nb);
				}
			}
		}
	}
	const pathBetween = (g, from, to) => {
		const prev = new Map();
		const seen = new Set([keyOf(from.r, from.c)]);
		const queue = [{
			r: from.r,
			c: from.c
		}];
		while (queue.length) {
			const cur = queue.shift();
			if (cur.r === to.r && cur.c === to.c) break;
			for (const nb of openNeighbors(g, cur.r, cur.c)) {
				const k = keyOf(nb.r, nb.c);
				if (seen.has(k)) continue;
				seen.add(k);
				prev.set(k, keyOf(cur.r, cur.c));
				queue.push(nb);
			}
		}
		if (!seen.has(keyOf(to.r, to.c))) return null;
		const path = [];
		let k = keyOf(to.r, to.c);
		while (k) {
			const parts = k.split(",").map(Number);
			path.unshift({
				r: parts[0],
				c: parts[1]
			});
			if (k === keyOf(from.r, from.c)) break;
			k = prev.get(k);
		}
		return path;
	};
	const variantGrid = (gate, gateClosed, fermentIndex, bakeOpen) => {
		const g = cloneMazeGrid(grid);
		if (fermentIndex >= 0 && fermentEdges[fermentIndex]) {
			const fe = fermentEdges[fermentIndex];
			setMazeEdge(g, fe.r, fe.c, fe.dir, true);
		}
		if (bakeOpen && bakeEdge) setMazeEdge(g, bakeEdge.r, bakeEdge.c, bakeEdge.dir, true);
		if (gateClosed) setMazeEdge(g, gate.r, gate.c, gate.dir, false);
		return g;
	};
	// スイッチ候補: 距離帯30〜50%・本線から2セル以上・行き止まり
	const switchCandidates = [];
	for (let r = 0; r < rows; r++) {
		for (let c = 0; c < cols; c++) {
			const d = dist[r][c];
			if (d <= 0) continue;
			const ratio = d / goalDist;
			if (ratio < .3 || ratio > .5) continue;
			if (offPath[r][c] < 2) continue;
			if (openNeighbors(grid, r, c).length !== 1) continue;
			if (reservedCellKeys.has(keyOf(r, c))) continue;
			switchCandidates.push({
				r,
				c
			});
		}
	}
	if (!switchCandidates.length) return null;
	let best = null;
	let bestScore = Number.POSITIVE_INFINITY;
	for (let r = 0; r < rows; r++) {
		for (let c = 0; c < cols; c++) {
			for (const dir of ["E", "S"]) {
				const nr = dir === "S" ? r + 1 : r;
				const nc = dir === "E" ? c + 1 : c;
				if (nr >= rows || nc >= cols) continue;
				const gate = {
					r,
					c,
					dir
				};
				if (excludeEdgeKeys.has(stage8EdgeKey(gate))) continue;
				const open = dir === "E" ? !grid[r][c].walls.E : !grid[r][c].walls.S;
				if (!open) continue;
				if (!mainPath.has(keyOf(r, c)) || !mainPath.has(keyOf(nr, nc))) continue;
				const d1 = dist[r][c];
				const d2 = dist[nr][nc];
				if (Math.abs(d1 - d2) !== 1) continue;
				const gateNear = d1 < d2 ? {
					r,
					c
				} : {
					r: nr,
					c: nc
				};
				const gateBand = Math.min(d1, d2) / goalDist;
				if (gateBand < .55 || gateBand > .7) continue;
				for (const switchCell of switchCandidates) {
					const closedGrid = variantGrid(gate, true, -1, false);
					const closedDist = bfsDistances(closedGrid, cols, rows, 0, 0);
					if (closedDist[switchCell.r][switchCell.c] < 0) continue;
					if (closedDist[goal.r][goal.c] >= 0) continue;
					const fromGate = bfsDistances(closedGrid, cols, rows, gateNear.r, gateNear.c);
					const oneWay = fromGate[switchCell.r][switchCell.c];
					if (oneWay < 0) continue;
					const roundTripCells = oneWay * 2;
					// 寄り道として短すぎず、往復が長すぎて作業にもならない範囲
					if (roundTripCells < 20 || roundTripCells > 40) continue;
					const path = pathBetween(closedGrid, gateNear, switchCell);
					if (!path) continue;
					// 敵は寄り道の入口 (本線から1セル外れた最初のセル)、
					// 宝箱はスイッチ手前の奥 (本線から2セル以上で最も奥)
					const enemyCell = path.find((cell) => offPath[cell.r][cell.c] === 1) || null;
					let chestCell = null;
					for (const cell of path) {
						if (cell.r === switchCell.r && cell.c === switchCell.c) continue;
						if (offPath[cell.r][cell.c] < 2) continue;
						if (!chestCell || offPath[cell.r][cell.c] >= offPath[chestCell.r][chestCell.c]) chestCell = cell;
					}
					if (!enemyCell || !chestCell) continue;
					const cells = [
						switchCell,
						chestCell,
						enemyCell
					];
					if (new Set(cells.map((cell) => keyOf(cell.r, cell.c))).size !== 3) continue;
					if (cells.some((cell) => reservedCellKeys.has(keyOf(cell.r, cell.c)))) continue;
					// 発酵A/B・焼き色近道の開閉の全組み合わせで検証する
					let ok = true;
					for (const fermentIndex of [
						-1,
						0,
						1
					]) {
						for (const bakeOpen of [false, true]) {
							if (bakeOpen && !bakeEdge) continue;
							const closed = bfsDistances(variantGrid(gate, true, fermentIndex, bakeOpen), cols, rows, 0, 0);
							if (closed[goal.r][goal.c] >= 0) {
								ok = false;
								break;
							}
							if (cells.some((cell) => closed[cell.r][cell.c] < 0)) {
								ok = false;
								break;
							}
							const opened = bfsDistances(variantGrid(gate, false, fermentIndex, bakeOpen), cols, rows, 0, 0);
							if (opened[goal.r][goal.c] < 0) {
								ok = false;
								break;
							}
						}
						if (!ok) break;
					}
					if (!ok) continue;
					const score = roundTripCells + Math.abs(gateBand - .625) * 10;
					if (score >= bestScore) continue;
					bestScore = score;
					best = {
						gate,
						gateNear,
						gateBand,
						switchCell,
						switchRatio: dist[switchCell.r][switchCell.c] / goalDist,
						switchOffPath: offPath[switchCell.r][switchCell.c],
						chestCell,
						chestOffPath: offPath[chestCell.r][chestCell.c],
						enemyCell,
						enemyOffPath: offPath[enemyCell.r][enemyCell.c],
						roundTripCells,
						goalDist
					};
				}
			}
		}
	}
	return best;
}
if (typeof window !== "undefined") window.stage8PlanSeedFire = stage8PlanSeedFire;
/**
* ゲート手前で到達できる距離帯のセルを一時的に確保し、台帳の pick が
* ゲートの奥のセルを選ぶようにする。一方通行近道のスイッチや
* ボス前の回復スポットが、枝の深いセル (距離帯だけは奥) に出て
* ゲートを迂回したり手前に寄ったりするのを防ぐ。
* 奥に候補が無ければ null を返し、呼び出し側が安全側に倒す。
* 戻り値のキーは stage8ReleaseTempClaims で必ず解放すること。
*/
function stage8ClaimPreGateBandCells(ledger, ledgerGrid, cols, rows, plan, bandMin, bandMax) {
	const closedGrid = cloneMazeGrid(ledgerGrid);
	setMazeEdge(closedGrid, plan.gate.r, plan.gate.c, plan.gate.dir, false);
	const preDist = bfsDistances(closedGrid, cols, rows, 0, 0);
	let hasPostCandidate = false;
	for (let r = 0; r < rows && !hasPostCandidate; r++) {
		for (let c = 0; c < cols; c++) {
			const ratio = ledger.ratio(r, c);
			if (ratio < bandMin || ratio > bandMax) continue;
			if (preDist[r][c] >= 0) continue;
			if (!ledger.walkable(r, c) || ledger.isClaimed(r, c)) continue;
			hasPostCandidate = true;
			break;
		}
	}
	if (!hasPostCandidate) return null;
	const keys = [];
	for (let r = 0; r < rows; r++) {
		for (let c = 0; c < cols; c++) {
			const ratio = ledger.ratio(r, c);
			if (ratio < bandMin || ratio > bandMax) continue;
			if (preDist[r][c] < 0) continue;
			if (ledger.isClaimed(r, c)) continue;
			if (ledger.claim(r, c, "reserved")) keys.push(r + "," + c);
		}
	}
	return keys;
}
if (typeof window !== "undefined") window.stage8ClaimPreGateBandCells = stage8ClaimPreGateBandCells;
/** stage8ClaimPreGateBandCells の一時確保を解放する */
function stage8ReleaseTempClaims(ledger, keys) {
	for (const key of keys) {
		if (ledger.ownerAt(Number(key.split(",")[0]), Number(key.split(",")[1])) === "reserved") {
			ledger.claims.delete(key);
		}
	}
}
if (typeof window !== "undefined") window.stage8ReleaseTempClaims = stage8ReleaseTempClaims;
/** 窯を置く北側の列を選ぶ (開口のある北端セル。入口・ゴールから離す) (純粋関数) */
function stage8PickKilnCol(grid, cols, rows, goal) {
	const dist = bfsDistances(grid, cols, rows, 0, 0);
	let best = null;
	let bestDist = -1;
	for (let c = 2; c <= cols - 3; c++) {
		const cell = grid[0][c];
		if (!cell || !cell.walls) continue;
		if (cell.walls.S && cell.walls.E && cell.walls.W) continue;
		if (Math.abs(c - goal.c) < 2 && goal.r < 2) continue;
		const d = dist[0][c];
		if (d > bestDist) {
			bestDist = d;
			best = c;
		}
	}
	return best;
}
if (typeof window !== "undefined") window.stage8PickKilnCol = stage8PickKilnCol;
/**
* 小麦粉の足跡を置くセル列 (純粋関数)。
* 隠しの棚のセルから入口への最短路のうち、棚に近い最大6セルを
* 入口側→棚の順で返す (本線で気づく→足跡を追う→棚を見つける)。
*/
function stage8FlourPathCells(grid, cols, rows, secret) {
	const prev = new Map();
	const seen = new Set([`${secret.r},${secret.c}`]);
	const queue = [{
		r: secret.r,
		c: secret.c
	}];
	const dirs = [
		{
			name: "N",
			dr: -1,
			dc: 0
		},
		{
			name: "S",
			dr: 1,
			dc: 0
		},
		{
			name: "E",
			dr: 0,
			dc: 1
		},
		{
			name: "W",
			dr: 0,
			dc: -1
		}
	];
	while (queue.length) {
		const cur = queue.shift();
		if (cur.r === 0 && cur.c === 0) break;
		const cell = grid[cur.r][cur.c];
		for (const d of dirs) {
			if (cell.walls[d.name]) continue;
			const nr = cur.r + d.dr, nc = cur.c + d.dc;
			if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
			const key = `${nr},${nc}`;
			if (seen.has(key)) continue;
			seen.add(key);
			prev.set(key, `${cur.r},${cur.c}`);
			queue.push({
				r: nr,
				c: nc
			});
		}
	}
	if (!seen.has("0,0")) return [{
		r: secret.r,
		c: secret.c
	}];
	const path = [];
	let key = "0,0";
	while (key !== `${secret.r},${secret.c}`) {
		const [r, c] = key.split(",").map(Number);
		path.push({
			r,
			c
		});
		key = prev.get(key);
	}
	path.push({
		r: secret.r,
		c: secret.c
	});
	return path.slice(Math.max(0, path.length - 6));
}
if (typeof window !== "undefined") window.stage8FlourPathCells = stage8FlourPathCells;
/** 辺の壁セグメントの位置と大きさ */
function stage8EdgeSegment(edge) {
	const cellConst = typeof window.CELL === "number" ? window.CELL : 4;
	const wallThick = typeof window.WALL_THICKNESS === "number" ? window.WALL_THICKNESS : .5;
	if (edge.dir === "E") return {
		cx: cellToWorldX(edge.c) + cellConst / 2,
		cz: cellToWorldZ(edge.r),
		w: wallThick,
		d: cellConst
	};
	return {
		cx: cellToWorldX(edge.c),
		cz: cellToWorldZ(edge.r) + cellConst / 2,
		w: cellConst,
		d: wallThick
	};
}
/** 食べられるパンの壁の見た目 (焼きたての金色に変える) */
function stage8ApplyBreadWallVisual(handle) {
	if (!stage8BreadWallMat) {
		stage8BreadWallMat = new THREE.MeshStandardMaterial({
			color: 0xe8b96a,
			emissive: 6962448,
			emissiveIntensity: .3,
			flatShading: true,
			roughness: .65
		});
	}
	if (handle && handle.mesh) handle.mesh.material = stage8BreadWallMat;
}
/** 発酵の初期化 (パターンAから開始。辺はグリッド上は開けてある前提) */
function stage8InitFermentation(edges, room) {
	stage8Ferment = {
		pattern: "A",
		timer: 0,
		roomX: room ? room.x : null,
		roomZ: room ? room.z : null,
		roomHintShown: false,
		edges: edges.map((e) => ({
			...e,
			...stage8EdgeSegment(e),
			handle: null,
			pendingClose: false,
			swellT: 1
		}))
	};
	stage8Ferment.edges.forEach((fe, i) => {
		if (!stage8FermentEdgeOpen("A", i)) {
			fe.handle = addRemovableWallSegment(fe.cx, fe.cz, fe.w, fe.d);
		}
	});
}
/** 発酵のパターンを入れ替える (閉じる壁はプレイヤーが離れるまで待つ) */
function stage8ToggleFermentation() {
	const f = stage8Ferment;
	if (!f || !f.edges.length) return;
	f.pattern = f.pattern === "A" ? "B" : "A";
	f.timer = 0;
	f.edges.forEach((fe, i) => {
		if (stage8FermentEdgeOpen(f.pattern, i)) {
			// 開く側も即削除せず、当たり判定だけ即時外して見た目を縮めて消す
			// (閉じる側の膨らみと対になる。通れる判定は従来どおり即時)。
			if (fe.handle) {
				stage8FadeOutWall(fe.handle);
				fe.handle = null;
			}
			fe.pendingClose = false;
		} else if (!fe.handle) {
			fe.pendingClose = true;
		}
	});
	if (typeof window.SFX !== "undefined" && typeof window.SFX.chocoRumble === "function") window.SFX.chocoRumble();
	if (typeof window.showToast === "function") window.showToast("壁が ふくらんで 通路が変わった！");
}
/** 窯の見た目 (1階の深い隠しの目印) */
function buildStage8KilnProp() {
	const g = new THREE.Group();
	const brickMat = new THREE.MeshStandardMaterial({
		color: 0x9a5a34,
		flatShading: true,
		roughness: .9
	});
	const darkMat = new THREE.MeshStandardMaterial({
		color: 2758664,
		flatShading: true,
		roughness: .95
	});
	const base = new THREE.Mesh(new THREE.BoxGeometry(1.7, .5, 1.1), brickMat);
	base.position.y = .25;
	base.castShadow = true;
	g.add(base);
	const dome = new THREE.Mesh(new THREE.SphereGeometry(.85, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), brickMat);
	dome.position.y = .5;
	dome.scale.set(1, .8, .7);
	dome.castShadow = true;
	g.add(dome);
	const mouth = new THREE.Mesh(new THREE.BoxGeometry(.6, .45, .08), darkMat);
	mouth.position.set(0, .42, .56);
	g.add(mouth);
	const fire = new THREE.Mesh(new THREE.SphereGeometry(.16, 8, 8), new THREE.MeshStandardMaterial({
		color: 0xffa040,
		emissive: 0xff7a20,
		emissiveIntensity: 1.2,
		flatShading: true
	}));
	fire.position.set(0, .35, .58);
	g.add(fire);
	const chimney = new THREE.Mesh(new THREE.CylinderGeometry(.12, .16, .7, 6), brickMat);
	chimney.position.set(.45, 1.05, -.2);
	chimney.castShadow = true;
	g.add(chimney);
	const light = new THREE.PointLight(0xffa040, .9, 4.5, 2);
	light.position.set(0, .6, .7);
	g.add(light);
	return g;
}
/** 焼き色の棚 (2階の焼き色の順番の手がかり。うすい→きつね色→こんがり) */
function stage8SpawnBakeShelf(r, c) {
	const x = cellToWorldX(c), z = cellToWorldZ(r);
	const g = new THREE.Group();
	const woodMat = new THREE.MeshStandardMaterial({
		color: 9067054,
		flatShading: true,
		roughness: .85
	});
	for (const dx of [-.8, .8]) {
		const leg = new THREE.Mesh(new THREE.BoxGeometry(.1, 1.2, .45), woodMat);
		leg.position.set(dx, .6, 0);
		leg.castShadow = true;
		g.add(leg);
	}
	const board = new THREE.Mesh(new THREE.BoxGeometry(1.8, .08, .5), woodMat);
	board.position.y = .75;
	board.castShadow = true;
	g.add(board);
	const bakeColors = [
		0xf2d492,
		0xc98a3a,
		8014368
	];
	bakeColors.forEach((color, i) => {
		const bread = new THREE.Mesh(new THREE.SphereGeometry(.2, 8, 8), new THREE.MeshStandardMaterial({
			color,
			flatShading: true,
			roughness: .6
		}));
		bread.position.set(-.55 + i * .55, .95, 0);
		bread.scale.set(1.25, .75, .95);
		bread.castShadow = true;
		g.add(bread);
	});
	g.position.set(x, 0, z);
	if (window.scene) window.scene.add(g);
	stageDecorations.push(g);
	stage8BakeShelfPos = {
		x,
		z
	};
}
/** 小麦粉の足跡を置く (浅い隠しの3段階手がかりの「追う」) */
function stage8SpawnFlourFootprints(cells) {
	const mat = new THREE.MeshStandardMaterial({
		color: 0xf5ead0,
		flatShading: true,
		roughness: 1
	});
	cells.forEach((cell, i) => {
		for (let k = 0; k < 2; k++) {
			const print = new THREE.Mesh(new THREE.CircleGeometry(.16, 10), mat);
			print.rotation.x = -Math.PI / 2;
			print.scale.set(1, 1.4, 1);
			const side = (i + k) % 2 === 0 ? -.3 : .3;
			print.position.set(cellToWorldX(cell.c) + side, .03, cellToWorldZ(cell.r) + (k === 0 ? -.5 : .5));
			print.receiveShadow = true;
			if (window.scene) window.scene.add(print);
			stageDecorations.push(print);
		}
	});
	if (cells.length) {
		stage8FlourHintPos = {
			x: cellToWorldX(cells[0].c),
			z: cellToWorldZ(cells[0].r)
		};
		stage8FlourHintShown = false;
	}
}
/**
* ステージ8のフィールド判定 (毎フレーム呼び出す。main.ts から呼ばれる)。
* 発酵の周期と壁の開閉、パンの壁を食べる判定、焼き色の棚と
* 窯の置物の受け取り、発酵室では壁が止まる判定をまとめて行う。
*/
function stage8ApprenticeGuardDefeated() {
	const flags = window.storyFlags || {};
	return !!flags[STAGE8_APPRENTICE_GUARD_FLAG];
}
window.stage8ApprenticeGuardDefeated = stage8ApprenticeGuardDefeated;
function updateStage8ApprenticeGuard() {
	if (!stage8ApprenticeWall.length && !stage8ApprenticeGuard) return;
	if (stage8ApprenticeGuardDefeated()) {
		// 勝利: 壁を外す。番兵は二度と出ない(次回入場でも配置しない)。
		for (const ob of stage8ApprenticeWall) {
			const i = obstacles.indexOf(ob);
			if (i >= 0) obstacles.splice(i, 1);
		}
		stage8ApprenticeWall = [];
		stage8ApprenticeGuard = null;
		return;
	}
	const player = window.player;
	if (!player || stage8ApprenticeEventStarted) return;
	if (window.dialogueOpen || window.confirmDialogOpen || window.battleState) return;
	// ゲートへ近づいたら会話のあと強制戦闘(逃走不可)。
	if (player.position.z > -.5) return;
	stage8ApprenticeEventStarted = true;
	const beginCharge = () => {
		if (stage8ApprenticeGuard && stage8ApprenticeGuard.alive) {
			stage8ApprenticeGuard.chargeToPlayer = true;
			stage8ApprenticeGuard.chargeStartedAt = performance.now();
		}
	};
	if (typeof window.showDialogue === "function") {
		window.showDialogue([{
			name: "見習い番兵",
			text: "ま、待った！ まるパン村の入口は、ぼくが見習い番兵として守ってるんだ！"
		}, {
			name: "見習い番兵",
			text: "通りたければ、ぼくに勝ってみせて！ 逃げるのはなしだよ！"
		}], beginCharge);
	} else {
		beginCharge();
	}
}
window.updateStage8ApprenticeGuard = updateStage8ApprenticeGuard;
function updateStage8Field(dt = .016) {
	if (typeof currentStageNo === "undefined" || currentStageNo !== 8 || currentMapMode !== "stage") return;
	const stage8Keys = window.keys || {};
	const stage8JustPressed = !!(stage8Keys["z"] || stage8Keys["enter"]) && !stage8FieldInteractKeyWasDown;
	stage8FieldInteractKeyWasDown = !!(stage8Keys["z"] || stage8Keys["enter"]);
	if (typeof isCurrentVillage !== "undefined" && isCurrentVillage) {
		updateStage8ApprenticeGuard();
		return;
	}
	const player = window.player;
	if (!player) return;
	const busy = typeof window.dialogueOpen !== "undefined" && window.dialogueOpen || typeof window.confirmDialogOpen !== "undefined" && window.confirmDialogOpen || !!window.battleState;
	const px = player.position.x, pz = player.position.z;
	// 発酵: 20秒ごとに近道のパターンA/Bが入れ替わる (発酵室では止まる)
	const f = stage8Ferment;
	if (f && f.edges.length) {
		const inRoom = f.roomX !== null && f.roomZ !== null && Math.hypot(px - f.roomX, pz - f.roomZ) < 3.2;
		if (inRoom && !f.roomHintShown) {
			f.roomHintShown = true;
			if (typeof window.showToast === "function") window.showToast("発酵室。壁の膨らみは止まっている");
		}
		if (!busy && !inRoom) {
			f.timer += dt;
			if (f.timer >= STAGE8_FERMENT_PERIOD_SEC) stage8ToggleFermentation();
		}
		for (const fe of f.edges) {
			if (fe.pendingClose && !fe.handle) {
				// プレイヤーが壁の場所にいる間は閉じない (めり込み防止)。
				// 壁はセル1辺分の長さがあるため、中心距離ではなく矩形全体で見る。
				if (!stage8FermentWallBlockedByPlayer(px, pz, fe)) {
					fe.handle = addRemovableWallSegment(fe.cx, fe.cz, fe.w, fe.d);
					fe.pendingClose = false;
					fe.swellT = 0;
					// 2026/12/16 修正(モーション点検ループ13): 閉じる壁が scale.y=0.3
					// で二値出現していた。ほぼ0から膨らませる(膨らみ時間0.8秒と
					// 判定が付く時刻は従来どおり)。
					if (fe.handle.mesh) fe.handle.mesh.scale.y = .001;
				}
			}
			if (fe.handle && fe.swellT < 1) {
				fe.swellT = Math.min(1, fe.swellT + dt / .8);
				// loop40: 膨らみも線形の両端速度跳びを包絡で消す(0.8秒・終端は不変)
				const swellE = fe.swellT * fe.swellT * (3 - 2 * fe.swellT);
				if (fe.handle.mesh) fe.handle.mesh.scale.y = .001 + .999 * swellE;
			}
		}
	}
	stage8UpdateFadingWalls(dt);
	if (busy) return;
	const keys = window.keys || {};
	const now = performance.now();
	// パンの壁を食べる (調べると1枚消える。1回の入場で3回まで)
	for (const wall of stage8EdibleWalls) {
		if (wall.eaten) continue;
		const dist = Math.hypot(px - wall.cx, pz - wall.cz);
		if (dist > 2.1) continue;
		if (stage8JustPressed && now > stage8FieldInteractUntil) {
			stage8FieldInteractUntil = now + 900;
			if (typeof window.consumeChestInteractPress === "function") window.consumeChestInteractPress();
			const verdict = stage8EatBreadWall(stage8EatState, wall.id);
			if (verdict === "eaten") {
				wall.eaten = true;
				stage8FadeOutWall(wall.handle);
				if (typeof window.SFX !== "undefined" && typeof window.SFX.pickup === "function") window.SFX.pickup();
				if (typeof window.showToast === "function") {
					window.showToast(wall.kind === "kiln" ? "窯の裏の壁を食べた！ 奥に部屋がある！" : `パンの壁を食べた！ 近道が開いた （あと ${stage8EatState.eatsLeft}回）`);
				}
			} else if (verdict === "full") {
				// 2026/12/11 修正(実機指摘): パン壁は近道で本線は別にあることが文言から
				// 分からず「進めない」と受け取られた。食べなくても進めることを明示する。
				if (typeof window.showToast === "function") {
					window.showToast(wall.kind === "kiln" ? "もう食べられない。食べなくても進める。入り直すと食べられる" : "もう食べられない。この壁は近道。回り道でも進める");
				}
			}
			return;
		}
		if (stage8JustPressed && typeof window.consumeChestInteractPress === "function") {
			window.consumeChestInteractPress();
		}
		if (now > stage8FieldHintUntil) {
			stage8FieldHintUntil = now + 2400;
			if (typeof window.showToast === "function") {
				window.showToast(stage8EatState.eatsLeft > 0 ? wall.kind === "kiln" ? `${interactPressLabel()} パンの壁を食べる （あと ${stage8EatState.eatsLeft}回）` : `${interactPressLabel()} パンの壁を食べる (近道・あと ${stage8EatState.eatsLeft}回)` : wall.kind === "kiln" ? "パンの壁。今は食べられない" : "パンの壁（近道）。今は食べられない。回り道でも進める");
			}
		}
		break;
	}
	// 窯の種火: 窯の口に近づいて調べると火が入る
	if (stage8SeedKiln && !stage8SeedKiln.done) {
		const dist = Math.hypot(px - stage8SeedKiln.x, pz - stage8SeedKiln.z);
		if (dist <= 2.2) {
			if (stage8JustPressed && now > stage8FieldInteractUntil) {
				stage8FieldInteractUntil = now + 900;
				if (typeof window.consumeChestInteractPress === "function") window.consumeChestInteractPress();
				stage8SeedKiln.done = true;
				stage8SeedKiln.onLight();
				return;
			}
			if (now > stage8FieldHintUntil) {
				stage8FieldHintUntil = now + 2400;
				if (typeof window.showToast === "function") {
					window.showToast(`${interactPressLabel()} 種火を入れる`);
				}
			}
		}
	}
	// 小麦粉の足跡に気づく (浅い隠しの3段階手がかりの1段階目)
	if (stage8FlourHintPos && !stage8FlourHintShown) {
		if (Math.hypot(px - stage8FlourHintPos.x, pz - stage8FlourHintPos.z) < 3) {
			stage8FlourHintShown = true;
			if (typeof window.showToast === "function") window.showToast("小麦粉の足跡だ。たどってみよう");
		}
	}
	// 焼き色の棚 (2階の焼き色の順番の手がかり)
	if (stage8BakeShelfPos && typeof window.showDialogueOnce === "function") {
		if (Math.hypot(px - stage8BakeShelfPos.x, pz - stage8BakeShelfPos.z) < 2.2) {
			window.showDialogueOnce("stage8-f1-bake-shelf", [{
				name: "",
				text: "棚にパンが3つ並んでいる。うすい色、きつね色、こんがり色。"
			}]);
		}
	}
	// 窯の裏の部屋: 窯の置物を受け取る (深い隠し)
	if (stage8KilnRoom && !stage8KilnRoom.granted) {
		if (Math.hypot(px - stage8KilnRoom.x, pz - stage8KilnRoom.z) < 1.8) {
			stage8KilnRoom.granted = true;
			const flags = window.storyFlags || (window.storyFlags = {});
			flags.stage8F1KilnOrnament = true;
			if (typeof window.grantDecorationItem === "function") window.grantDecorationItem("kilnornament", 1);
			if (typeof window.showDialogueOnce === "function") {
				window.showDialogueOnce("stage8-f1-kiln-ornament", [{
					name: "",
					text: "窯の置物を見つけた！ 島に飾れる家具だ。"
				}, {
					name: "",
					text: "栄養メモ： パンは炭水化物。体を動かすエネルギーのもとになるよ。"
				}]);
			}
		}
	}
}
window.updateStage8Field = updateStage8Field;
/** ステージ8のフィールド状態を片付ける (フロア入場時に作り直す) */
function resetStage8FieldState() {
	for (const fw of stage8FadingWalls) removeRemovableWallSegment(fw.handle, { instant: true });
	stage8FadingWalls = [];
	stage8Ferment = null;
	stage8EdibleWalls = [];
	stage8EatState = stage8CreateEatState();
	stage8BakeShelfPos = null;
	stage8KilnRoom = null;
	stage8SeedKiln = null;
	stage8FlourHintPos = null;
	stage8FlourHintShown = false;
}
/** 焼きたてパンのあたたかい香りがただよう、きつね色主体のやわらかい雰囲気に切り替える */
function setBakeryAtmosphere() {
	const scene = window.scene;
	const hemi = window.hemi;
	const sun = window.sun;
	if (scene) {
		scene.background.setHex(3810834);
		if (scene.fog) {
			scene.fog.color.setHex(4863e3);
			scene.fog.near = 8;
			scene.fog.far = 28;
		}
	}
	if (hemi) hemi.intensity = .8;
	if (sun) sun.intensity = .45;
}
window.setBakeryAtmosphere = setBakeryAtmosphere;
/** ステージ8の入り口 (島から選ぶと、まず村マップから始まる) */
function setupStage8() {
	captureUsesLeft = typeof window.MAX_CAPTURE_USES === "number" ? window.MAX_CAPTURE_USES : 3;
	setRaftVisual(false);
	if (typeof resetStage8GuardHint === "function") resetStage8GuardHint();
	const bgmPaths = window.BGM_PATHS || {};
	setupStageVillage(8, {
		seed: STAGE8_VILLAGE_SEED,
		atmosphereFn: setBakeryAtmosphere,
		wallColor: 0xa87840,
		bgm: bgmPaths.village,
		enterDungeon: setupStage8Floor1,
		decorateFn: decorateStage8Village
	});
}
window.setupStage8 = setupStage8;
/**
* ステージ8の村エリア専用の小物配置
*/
function decorateStage8Village(startX, startZ, half) {
	// 見習い番兵: ダンジョン入口(北のゲート)への進路を壁と一緒に封鎖する。
	stage8ApprenticeGuard = null;
	stage8ApprenticeWall = [];
	stage8ApprenticeEventStarted = false;
	const guardFlags = window.storyFlags || {};
	if (!guardFlags[STAGE8_APPRENTICE_GUARD_FLAG] && typeof spawnEnemy === "function") {
		for (let x = -half + .6; x <= half - .6; x += 1.2) {
			if (Math.abs(x) < .9) continue;
			const ob = {
				x,
				z: -3,
				r: .75
			};
			obstacles.push(ob);
			stage8ApprenticeWall.push(ob);
		}
		stage8ApprenticeGuard = spawnEnemy(0, -3, [
			30,
			31,
			32,
			33,
			34
		], {
			standGuard: true,
			displayName: "見習い番兵",
			eventGroupSize: 1,
			eventStoryKey: STAGE8_APPRENTICE_GUARD_FLAG,
			fleeableEvent: false,
			chargeEvent: true
		});
		if (stage8ApprenticeGuard) stage8ApprenticeGuard.mesh.rotation.y = Math.PI;
	}
	if (typeof spawnVillagerNPC === "function" && typeof window.getVillageDialogueLines === "function") {
		spawnVillagerNPC(-3, -1, () => window.getVillageDialogueLines(8), "パン屋のおじいさん");
	}
	const scene = window.scene;
	const breadSpots = [{
		x: -3.6,
		z: 1.8
	}, {
		x: 3.6,
		z: -1.6
	}];
	breadSpots.forEach((spot) => {
		const basket = typeof window.buildBreadBasketDecor === "function" ? window.buildBreadBasketDecor(spot.x, spot.z) : new THREE.Group();
		if (scene) scene.add(basket);
		stageDecorations.push(basket);
		obstacles.push({
			x: spot.x,
			z: spot.z,
			r: .7
		});
	});
	const sackSpots = [{
		x: -4.4,
		z: -2.4
	}, {
		x: 4.4,
		z: 2.6
	}];
	sackSpots.forEach((spot) => {
		const sack = typeof window.buildFlourSackDecor === "function" ? window.buildFlourSackDecor(spot.x, spot.z) : new THREE.Group();
		if (scene) scene.add(sack);
		stageDecorations.push(sack);
		obstacles.push({
			x: spot.x,
			z: spot.z,
			r: .6
		});
	});
}
function setupStage8Floor1() {
	currentStageNo = 8;
	currentMapMode = "stage";
	stage8Floor = 1;
	if (typeof resetStage8GuardHint === "function") resetStage8GuardHint();
	if (typeof window.playBgm === "function" && typeof window.getStageBgm === "function") {
		window.playBgm(window.getStageBgm(8));
	}
	withSeededRandom(STAGE8_F1_SEED, () => {
		clearStageObjects();
		applyStageMazeSize(8, 1);
		setupMazeFloor();
		setBakeryAtmosphere();
		resetStage8FieldState();
		wallMat.color.setHex(0xa87840);
		mazeFloorMat.color.setHex(5520416);
		const cols = typeof window.MAZE_COLS === "number" ? window.MAZE_COLS : 15;
		const rows = typeof window.MAZE_ROWS === "number" ? window.MAZE_ROWS : 15;
		const cellConst = typeof window.CELL === "number" ? window.CELL : 4;
		const wallThick = typeof window.WALL_THICKNESS === "number" ? window.WALL_THICKNESS : .5;
		const grid = generateMaze(cols, rows);
		const stairCell = findFarthestCell(grid, cols, rows);
		braidMaze(grid, cols, rows);
		// 2026/12/09 変更(迷宮再設計 Phase 3): 発酵と食べられる壁。
		// 発酵の辺はグリッド上は開けておき、閉じている側だけ取り外し壁で塞ぐ。
		// 台帳は発酵の辺を閉じたグリッドで距離を計算する (本線だけで配置が成立する)。
		const fermentEdges = stage8FindShortcutEdges(grid, cols, rows, stairCell, new Set(), 2, 3);
		const fermentKeys = new Set(fermentEdges.map(stage8EdgeKey));
		const edibleEdges = stage8FindShortcutEdges(grid, cols, rows, stairCell, fermentKeys, 5, 2);
		const kilnCol = stage8PickKilnCol(grid, cols, rows, stairCell);
		const ledgerGrid = cloneMazeGrid(grid);
		for (const e of fermentEdges) setMazeEdge(grid, e.r, e.c, e.dir, true);
		resetExploration(grid, "ステージ8 （1かい）", 0, 0, [stairCell]);
		const ledger = beginMazePlacement(ledgerGrid, cols, rows, stairCell);
		if (kilnCol !== null) ledger.claimFixed(0, kilnCol, "gimmick");
		const removableKeys = new Set(edibleEdges.map(stage8EdgeKey));
		if (kilnCol !== null) removableKeys.add(`H:0:${kilnCol}`);
		const wallHandles = buildMazeWallsFromGrid(grid, cols, rows, removableKeys);
		// 2026/12/03 追加(dm): 隠し部屋（ひび割れた壁の後ろの小さな部屋）
		if (typeof spawnHiddenRoomForGridStage === "function") spawnHiddenRoomForGridStage(8, 0);
		// 発酵の初期化 (パターンAから開始)
		stage8InitFermentation(fermentEdges, null);
		// 食べられるパンの壁 (近道と窯の裏。1回の入場で3回まで)
		for (const e of edibleEdges) {
			const handle = wallHandles.get(stage8EdgeKey(e));
			if (!handle) continue;
			stage8ApplyBreadWallVisual(handle);
			const seg = stage8EdgeSegment(e);
			stage8EdibleWalls.push({
				id: `stage8-edible-${e.r}-${e.c}-${e.dir}`,
				kind: "shortcut",
				cx: seg.cx,
				cz: seg.cz,
				handle,
				eaten: false
			});
		}
		// 深い隠し: 窯の裏の壁を食べると小部屋があり、窯の置物が置いてある
		if (kilnCol !== null) {
			const kilnHandle = wallHandles.get(`H:0:${kilnCol}`);
			if (kilnHandle) {
				stage8ApplyBreadWallVisual(kilnHandle);
				stage8EdibleWalls.push({
					id: "stage8-edible-kiln",
					kind: "kiln",
					cx: cellToWorldX(kilnCol),
					cz: cellToWorldZ(0) - cellConst / 2,
					handle: kilnHandle,
					eaten: false
				});
			}
			const roomX = cellToWorldX(kilnCol);
			const roomZ = cellToWorldZ(-1);
			buildMazeOutsideRoom(roomX, roomZ, "S");
			const kiln = buildStage8KilnProp();
			const kilnZ = cellToWorldZ(0) - cellConst / 2 + .55;
			kiln.position.set(roomX, 0, kilnZ);
			if (window.scene) window.scene.add(kiln);
			stageDecorations.push(kiln);
			obstacles.push({
				x: roomX,
				z: kilnZ,
				r: .5
			});
			const ornament = buildKilnOrnamentProp();
			ornament.position.set(roomX, 0, roomZ);
			if (window.scene) window.scene.add(ornament);
			stageDecorations.push(ornament);
			const flags = window.storyFlags || {};
			stage8KilnRoom = {
				x: roomX,
				z: roomZ,
				granted: !!flags.stage8F1KilnOrnament
			};
		}
		// 焼き色の棚 (2階の焼き色の順番の手がかり)
		{
			const spot = ledger.pick("landmark", {
				bandMin: .05,
				bandMax: .35,
				minSeparation: 2,
				minDistFromStart: 2
			});
			if (spot) stage8SpawnBakeShelf(spot.r, spot.c);
		}
		const startX = cellToWorldX(0), startZ = cellToWorldZ(0);
		const player = window.player;
		if (player) {
			player.position.set(startX, 0, startZ);
			player.rotation.y = 0;
		}
		const fieldPartyModels = window.fieldPartyModels || [];
		fieldPartyModels.forEach((m, i) => {
			// 2026/12/04 修正(全面点検): 開始セルは北端の行で、北へ並べると2体目以降が壁の外に出ていた。壁の内側で止め、横にずらして重なりも避ける(ステージ12の前例と同じ考え方)。
			m.position.set(startX + (i - 1) * .7, 0, Math.max(startZ - 1.3 * (i + 1), startZ - 1.1));
		});
		const usedCells = new Set([`0,0`, `${stairCell.r},${stairCell.c}`]);
		const chestUsed = new Set([`0,0`, `${stairCell.r},${stairCell.c}`]);
		// 2026/12/03 追加(df): 迷宮のトレーナーNPC(1階に1人)
		if (typeof spawnStageTrainers === "function") {
			spawnStageTrainers(8, 1, grid, cols, rows, usedCells);
		}
		spawnBossGate(cellToWorldX(stairCell.c), cellToWorldZ(stairCell.r), {
			kind: "stairs",
			label: "2かいへ すすみますか？",
			desc: "パン屋さんのしま 2かいへの かいだんだ",
			nextAction: () => setupStage8Floor2()
		});
		let chestSpawned = 0, chestGuard = 0;
		while (chestSpawned < 2 && chestGuard < 500) {
			chestGuard++;
			const spot = ledger.pick("chest", {
				bandMin: .25,
				minOffPath: 1,
				minSeparation: 2,
				minDistFromStart: 3
			});
			if (!spot) break;
			const r = spot.r, c = spot.c;
			chestUsed.add(`${r},${c}`);
			usedCells.add(`${r},${c}`);
			spawnChest(cellToWorldX(c), cellToWorldZ(r), false, `stage8-f1-chest-${r}-${c}`);
			chestSpawned++;
		}
		// 隠し(浅): 小麦粉の足跡を追うと隠しの棚があり、調べると宝箱が出る (消耗品)
		{
			const spot = ledger.pick("secret", {
				hidden: true,
				preferDeadEnd: true,
				bandMin: .2,
				minSeparation: 2
			});
			if (spot) {
				const r = spot.r, c = spot.c;
				chestUsed.add(`${r},${c}`);
				usedCells.add(`${r},${c}`);
				const sx = cellToWorldX(c), sz = cellToWorldZ(r);
				stage8SpawnFlourFootprints(stage8FlourPathCells(ledgerGrid, cols, rows, spot));
				spawnCrackedSecret(sx, sz, {
					id: "stage8-f1-flour-shelf",
					kind: "shelf",
					soundText: "……小麦粉の足跡が 棚のほうへ続いている",
					nearText: "隠しの棚を調べる",
					onOpen: () => {
						spawnChest(sx, sz, false, "stage8-f1-secret-flour", false, true);
						if (typeof window.showToast === "function") window.showToast("棚の奥から 宝箱が出てきた！");
					}
				});
				// 2026/12/14 修正(最終全点検): 棚を開けて宝箱を開けずに離れると、
				// 棚の開封記録だけが残り宝箱が二度と出なかった。再入場時は
				// 未開封の宝箱を出し直す (開封済みは spawnChest 側で抑制される)。
				const shelfFlags = window.storyFlags || {};
				if (shelfFlags["stage8-f1-flour-shelf"]) {
					spawnChest(sx, sz, false, "stage8-f1-secret-flour");
				}
			}
		}
		{
			let corridorGuard = 0;
			while (corridorGuard < 500) {
				corridorGuard++;
				const spot = ledger.pick("corridor", {
					bandMin: .2,
					bandMax: .85,
					minSeparation: 2
				});
				if (!spot) break;
				const r = spot.r, c = spot.c;
				chestUsed.add(`${r},${c}`);
				usedCells.add(`${r},${c}`);
				spawnCorridorEntrance(cellToWorldX(c), cellToWorldZ(r), 8);
				break;
			}
			// 2026/11/09 追加: 迷宮内モンスター会話イベント
			if (typeof spawnStageMonsterDialogues === "function") {
				spawnStageMonsterDialogues(8, grid, cols, rows, usedCells);
			}
			let spawned = 0, guard = 0;
			while (spawned < 9 && guard < 500) {
				guard++;
				const spot = ledger.pick("enemy", {
					minSeparation: 2,
					minDistFromStart: 1
				});
				if (!spot) break;
				const r = spot.r, c = spot.c;
				usedCells.add(`${r},${c}`);
				spawnEnemy(cellToWorldX(c), cellToWorldZ(r), [
					30,
					31,
					32,
					33,
					34
				]);
				spawned++;
			}
		}
		scatterMazeDecorations(grid, cols, rows, () => Math.random() < .5 ? typeof window.buildLeafyTreeProp === "function" ? window.buildLeafyTreeProp(0xd8a850, 6965800) : new THREE.Group() : typeof window.buildBerryBushProp === "function" ? window.buildBerryBushProp(8030778, 0xf0d888) : new THREE.Group(), {
			density: .3,
			excludeCells: [{
				r: 0,
				c: 0
			}]
		});
		const scene = window.scene;
		let decorPlaced1 = 0, decorGuard1 = 0;
		while (decorPlaced1 < 10 && decorGuard1 < 300) {
			decorGuard1++;
			const spot = ledger.pick("decor", { minSeparation: 1 });
			if (!spot) break;
			const r = spot.r, c = spot.c;
			const decor = Math.random() < .6 ? typeof window.buildBreadBasketDecor === "function" ? window.buildBreadBasketDecor(cellToWorldX(c) + decorJitterAxis(grid, r, c, "x", 1.5, 1.05), cellToWorldZ(r) + decorJitterAxis(grid, r, c, "z", 1.5, 1.05)) : new THREE.Group() : typeof window.buildFlourSackDecor === "function" ? window.buildFlourSackDecor(cellToWorldX(c) + decorJitterAxis(grid, r, c, "x", 1.5, 1.05), cellToWorldZ(r) + decorJitterAxis(grid, r, c, "z", 1.5, 1.05)) : new THREE.Group();
			if (scene) scene.add(decor);
			stageDecorations.push(decor);
			decorPlaced1++;
		}
		let decorPlaced2 = 0, decorGuard2 = 0;
		while (decorPlaced2 < 12 && decorGuard2 < 300) {
			decorGuard2++;
			const spot = ledger.pick("decor", { minSeparation: 1 });
			if (!spot) break;
			const r = spot.r, c = spot.c;
			spawnTorch(cellToWorldX(c) + decorJitterAxis(grid, r, c, "x", 1.6, .2), cellToWorldZ(r) + decorJitterAxis(grid, r, c, "z", 1.6, .2));
			decorPlaced2++;
		}
	});
	if (typeof window.showDialogueOnce === "function" && typeof window.STORY !== "undefined" && window.STORY.stage8FloorOneMood) {
		if (typeof window.scopedStoryTimeout === "function") {
			window.scopedStoryTimeout(() => window.showDialogueOnce("seenStage8FloorOneMood", window.STORY.stage8FloorOneMood), 400);
		}
	}
	// 発酵と食べられる壁の案内 (短く)
	if (typeof window.showDialogueOnce === "function") {
		window.showDialogueOnce("stage8-f1-ferment-hint", [{
			name: "",
			text: "金色のパンの壁は 1回で3枚まで。入り直すと また食べられるよ。"
		}]);
	}
}
window.setupStage8Floor1 = setupStage8Floor1;
/** ステージ8・2階 */
function setupStage8Floor2() {
	currentStageNo = 8;
	currentMapMode = "stage";
	stage8Floor = 2;
	if (typeof window.playBgm === "function" && typeof window.getStageBgm === "function") {
		window.playBgm(window.getStageBgm(8));
	}
	withSeededRandom(STAGE8_F2_SEED, () => {
		clearStageObjects();
		applyStageMazeSize(8, 2);
		setupMazeFloor();
		setBakeryAtmosphere();
		resetStage8FieldState();
		wallMat.color.setHex(8016424);
		mazeFloorMat.color.setHex(4008212);
		const cols = typeof window.MAZE_COLS === "number" ? window.MAZE_COLS : 15;
		const rows = typeof window.MAZE_ROWS === "number" ? window.MAZE_ROWS : 15;
		const cellConst = typeof window.CELL === "number" ? window.CELL : 4;
		const wallThick = typeof window.WALL_THICKNESS === "number" ? window.WALL_THICKNESS : .5;
		const grid = generateMaze(cols, rows);
		const bossCell = findFarthestCell(grid, cols, rows);
		const deepCell = findSecondFarthestCell(grid, cols, rows, bossCell.r, bossCell.c);
		braidMaze(grid, cols, rows);
		// 2026/12/09 変更(迷宮再設計 Phase 3・2階「窯の中」9x11):
		// 改変1「扉のずれ」(2回目以降の入場で通路の開閉が1組入れ替わる) と、
		// 改変2「一方通行近道」(ゴール側スイッチで開く)、膨らむ壁の応用 (発酵)、
		// 焼き色の順番で開く窯の近道。台帳は近道・発酵・窯の辺を閉じた
		// グリッドで距離を計算する (本線だけで配置が成立する)。
		const doorShifted = applyMazeDoorShift(grid, cols, rows, bossCell, 8);
		const shortcutEdge = findMazeShortcutEdge(grid, cols, rows, bossCell);
		if (shortcutEdge) setMazeEdge(grid, shortcutEdge.r, shortcutEdge.c, shortcutEdge.dir, true);
		const usedEdgeKeys = new Set();
		if (shortcutEdge) usedEdgeKeys.add(stage8EdgeKey(shortcutEdge));
		const fermentEdges = stage8FindShortcutEdges(grid, cols, rows, bossCell, usedEdgeKeys, 2, 3);
		for (const e of fermentEdges) {
			setMazeEdge(grid, e.r, e.c, e.dir, true);
			usedEdgeKeys.add(stage8EdgeKey(e));
		}
		const bakeEdges = stage8FindShortcutEdges(grid, cols, rows, bossCell, usedEdgeKeys, 1, 4);
		const bakeEdge = bakeEdges.length ? bakeEdges[0] : null;
		if (bakeEdge) setMazeEdge(grid, bakeEdge.r, bakeEdge.c, bakeEdge.dir, true);
		const ledgerGrid = cloneMazeGrid(grid);
		if (shortcutEdge) setMazeEdge(ledgerGrid, shortcutEdge.r, shortcutEdge.c, shortcutEdge.dir, false);
		for (const e of fermentEdges) setMazeEdge(ledgerGrid, e.r, e.c, e.dir, false);
		if (bakeEdge) setMazeEdge(ledgerGrid, bakeEdge.r, bakeEdge.c, bakeEdge.dir, false);
		// 2026/12/29 追加: 必須寄り道「窯の種火」。本線の距離帯55〜70%を
		// ゲートで塞ぎ、行き止まりのスイッチを押すまでボスへ進めない。
		// 条件を満たす候補が無ければ置かない (stage8PlanSeedFire が検証済み)。
		// 仕組みを言葉で説明する案内は出さない (触って気づく形)。
		const seedExcludeKeys = new Set(usedEdgeKeys);
		if (bakeEdge) seedExcludeKeys.add(stage8EdgeKey(bakeEdge));
		let seedPlan = stage8PlanSeedFire(ledgerGrid, cols, rows, bossCell, seedExcludeKeys, fermentEdges, bakeEdge, new Set([
			"0,0",
			`${bossCell.r},${bossCell.c}`,
			`${deepCell.r},${deepCell.c}`
		]));
		const seedCells = seedPlan ? [
			seedPlan.switchCell,
			seedPlan.chestCell,
			seedPlan.enemyCell
		] : [];
		resetExploration(grid, "ステージ8 （2かい）", 0, 0, [
			bossCell,
			deepCell,
			...seedCells
		]);
		const ledger = beginMazePlacement(ledgerGrid, cols, rows, bossCell, new Set(seedCells.map((cell) => `${cell.r},${cell.c}`)));
		ledger.claimFixed(deepCell.r, deepCell.c, "chest-fixed");
		if (seedPlan) {
			if (seedCells.some((cell) => ledger.isClaimed(cell.r, cell.c))) {
				seedPlan = null;
			} else {
				ledger.claimFixed(seedPlan.switchCell.r, seedPlan.switchCell.c, "gimmick");
				ledger.claimFixed(seedPlan.chestCell.r, seedPlan.chestCell.c, "chest");
				ledger.claimFixed(seedPlan.enemyCell.r, seedPlan.enemyCell.c, "enemy");
			}
		}
		buildMazeWallsFromGrid(grid, cols, rows);
		if (shortcutEdge) {
			// 近道のスイッチがゲート手前の枝に出ると種火ゲートを迂回できるため、
			// 手前の距離帯70%以上のセルを一時確保して奥に置かせる。
			// 奥に候補が無ければ種火ゲート自体を置かない安全側に倒す。
			let tempKeys = null;
			if (seedPlan) {
				tempKeys = stage8ClaimPreGateBandCells(ledger, ledgerGrid, cols, rows, seedPlan, .7, 1);
				if (!tempKeys) seedPlan = null;
			}
			setupMazeShortcutGate(grid, cols, rows, shortcutEdge, ledger, "stage8-f2-shortcut", "stage8-f2-shortcut-switch");
			if (tempKeys) stage8ReleaseTempClaims(ledger, tempKeys);
		}
		// 2027-01-01 kani指示「必須門は絶対廃止」: 焼き色順の壁は置かず通路は最初から開ける。
		// 焼き色ボタンは任意の調べ物として残す。
		if (bakeEdge) {
			const bakeColors = [
				0xf2d492,
				0xc98a3a,
				8014368
			];
			let bakeSpawned = 0, bakeGuard = 0;
			while (bakeSpawned < 3 && bakeGuard < 500) {
				bakeGuard++;
				const spot = ledger.pick("gimmick", {
					bandMin: .15,
					bandMax: .75,
					minSeparation: 2,
					minDistFromStart: 2
				});
				if (!spot) break;
				spawnSwitchButton(cellToWorldX(spot.c), cellToWorldZ(spot.r), "stage8-f2-bake-order", `stage8-f2-bake-color-${bakeSpawned}-${spot.r}-${spot.c}`, bakeColors[bakeSpawned]);
				bakeSpawned++;
			}
		}
		// 改変3: ボス前の発酵室 (静かな間+回復スポット。発酵室では壁は止まっている)
		let fermentRoom = null;
		{
			// 回復スポットもゲートの奥 (ボス前) に置く。奥に候補が無ければ通常配置。
			const tempKeys = seedPlan ? stage8ClaimPreGateBandCells(ledger, ledgerGrid, cols, rows, seedPlan, .8, .95) : null;
			const spot = ledger.pick("heal", {
				bandMin: .8,
				bandMax: .95,
				minSeparation: 1
			});
			if (tempKeys) stage8ReleaseTempClaims(ledger, tempKeys);
			if (spot) {
				spawnHealSpot(cellToWorldX(spot.c), cellToWorldZ(spot.r));
				fermentRoom = {
					x: cellToWorldX(spot.c),
					z: cellToWorldZ(spot.r)
				};
			}
		}
		// 窯の種火: ゲート・冷えた窯・奥の宝箱・寄り道入口の敵1体 (2階の敵は11→12体)
		// 2026/12/29 kani指摘「スイッチ多すぎない？」: 床スイッチは置かず、
		// 行き止まりの冷えた窯を調べると火が入ってゲートが開く形にした。
		// 完了記録は旧版と同じ pressedSwitchIds の stage8-f2-seed-fire-switch
		// (旧セーブで押下済みなら開いた状態で生成する)。
		if (seedPlan) {
			const seg = stage8EdgeSegment(seedPlan.gate);
			const seedHandle = null;
			const seedDone = typeof pressedSwitchIds !== "undefined" && pressedSwitchIds.has("stage8-f2-seed-fire-switch") || !!(window.storyFlags || {})["stage8-f2-seed-fire-switch"];
			if (seedDone) {
				if (typeof pressedSwitchIds !== "undefined") pressedSwitchIds.add("stage8-f2-seed-fire-switch");
				const flags = window.storyFlags || (window.storyFlags = {});
				flags["stage8-f2-seed-fire-switch"] = true;
				if (seedHandle) removeRemovableWallSegment(seedHandle, { instant: true });
			}
			const kilnX = cellToWorldX(seedPlan.switchCell.c);
			const kilnZ = cellToWorldZ(seedPlan.switchCell.r);
			const seedKiln = buildStage8KilnProp();
			// 軽量化(2026/12/29 kani指摘「重さがあるから軽い処理を」): 種火の窯は
			// PointLightを外し影も落とさない。炎の発光だけで火入りが分かる。
			const seedFireMesh = seedKiln.children[3];
			const seedFireLight = seedKiln.children[5];
			if (seedFireLight) seedKiln.remove(seedFireLight);
			seedKiln.traverse((o) => {
				o.castShadow = false;
			});
			if (seedFireMesh) seedFireMesh.visible = seedDone;
			seedKiln.position.set(kilnX, 0, kilnZ - .7);
			if (window.scene) window.scene.add(seedKiln);
			stageDecorations.push(seedKiln);
			obstacles.push({
				x: kilnX,
				z: kilnZ - .7,
				r: .5
			});
			// 差別化: S7の炭掘りと同じ炭の岩は置かず、窯そのものを調べ物にする。
			// 完了IDは旧版と同じ stage8-f2-seed-fire-switch (旧セーブ互換)。
			stage8SeedKiln = {
				x: kilnX,
				z: kilnZ - .7,
				done: seedDone,
				onLight: () => {
					if (typeof pressedSwitchIds !== "undefined") pressedSwitchIds.add("stage8-f2-seed-fire-switch");
					const flags = window.storyFlags || (window.storyFlags = {});
					flags["stage8-f2-seed-fire-switch"] = true;
					if (seedFireMesh) seedFireMesh.visible = true;
					if (seedHandle) removeRemovableWallSegment(seedHandle);
					if (typeof window.showToast === "function") window.showToast("窯に火が入った！");
				}
			};
			spawnChest(cellToWorldX(seedPlan.chestCell.c), cellToWorldZ(seedPlan.chestCell.r), false, "stage8-f2-seed-fire-chest");
			spawnEnemy(cellToWorldX(seedPlan.enemyCell.c), cellToWorldZ(seedPlan.enemyCell.r), [
				30,
				31,
				32,
				33,
				34
			]);
		}
		// 膨らむ壁の応用 (発酵室の範囲では止まる)
		stage8InitFermentation(fermentEdges, fermentRoom);
		// 2026/12/11 削除(ユーザー決定): ずれの気づき会話は伏線系として外した。ずれ自体は残る。
		const startX = cellToWorldX(0), startZ = cellToWorldZ(0);
		const player = window.player;
		if (player) {
			player.position.set(startX, 0, startZ);
			player.rotation.y = 0;
		}
		const fieldPartyModels = window.fieldPartyModels || [];
		fieldPartyModels.forEach((m, i) => {
			// 2026/12/04 修正(全面点検): 開始セルは北端の行で、北へ並べると2体目以降が壁の外に出ていた。壁の内側で止め、横にずらして重なりも避ける(ステージ12の前例と同じ考え方)。
			m.position.set(startX + (i - 1) * .7, 0, Math.max(startZ - 1.3 * (i + 1), startZ - 1.1));
		});
		const usedCells = new Set([
			`0,0`,
			`${bossCell.r},${bossCell.c}`,
			`${deepCell.r},${deepCell.c}`,
			...seedCells.map((cell) => `${cell.r},${cell.c}`)
		]);
		const chestUsed = new Set([
			`0,0`,
			`${bossCell.r},${bossCell.c}`,
			`${deepCell.r},${deepCell.c}`,
			...seedCells.map((cell) => `${cell.r},${cell.c}`)
		]);
		stage8GuardGateX = cellToWorldX(bossCell.c);
		stage8GuardGateZ = cellToWorldZ(bossCell.r);
		stage8GuardHintTier = 0;
		// 2026/12/03 追加(df): 迷宮のトレーナーNPC(2階に1人)
		if (typeof spawnStageTrainers === "function") {
			spawnStageTrainers(8, 2, grid, cols, rows, usedCells);
		}
		spawnBossGate(stage8GuardGateX, stage8GuardGateZ, {
			label: "まるパンファイターが 待ちうけている……！ すすみますか？",
			desc: "この先に入ると、たおすまで もどれません"
		});
		spawnChest(cellToWorldX(deepCell.c), cellToWorldZ(deepCell.r), false, "stage8-f2-fixed-chest");
		{
			let chestGuard = 0;
			while (chestGuard < 500) {
				chestGuard++;
				const spot = ledger.pick("chest", {
					bandMin: .25,
					minOffPath: 1,
					minSeparation: 2,
					minDistFromStart: 3
				});
				if (!spot) break;
				const r = spot.r, c = spot.c;
				chestUsed.add(`${r},${c}`);
				usedCells.add(`${r},${c}`);
				spawnChest(cellToWorldX(c), cellToWorldZ(r), false, `stage8-f2-chest-${r}-${c}`);
				break;
			}
			// 2026/11/09 追加: 迷宮内モンスター会話イベント
			if (typeof spawnStageMonsterDialogues === "function") {
				spawnStageMonsterDialogues(8, grid, cols, rows, usedCells);
			}
			let spawned = 0, guard = 0;
			while (spawned < 11 && guard < 500) {
				guard++;
				const spot = ledger.pick("enemy", {
					minSeparation: 2,
					minDistFromStart: 1
				});
				if (!spot) break;
				const r = spot.r, c = spot.c;
				usedCells.add(`${r},${c}`);
				spawnEnemy(cellToWorldX(c), cellToWorldZ(r), [
					30,
					31,
					32,
					33,
					34
				]);
				spawned++;
			}
		}
		scatterMazeDecorations(grid, cols, rows, () => Math.random() < .5 ? typeof window.buildLeafyTreeProp === "function" ? window.buildLeafyTreeProp(0xd8a850, 6965800) : new THREE.Group() : typeof window.buildBerryBushProp === "function" ? window.buildBerryBushProp(8030778, 0xf0d888) : new THREE.Group(), {
			density: .3,
			excludeCells: [{
				r: 0,
				c: 0
			}]
		});
		const scene = window.scene;
		let decorPlaced1 = 0, decorGuard1 = 0;
		while (decorPlaced1 < 8 && decorGuard1 < 300) {
			decorGuard1++;
			const spot = ledger.pick("decor", { minSeparation: 1 });
			if (!spot) break;
			const r = spot.r, c = spot.c;
			const decor = Math.random() < .4 ? typeof window.buildBreadBasketDecor === "function" ? window.buildBreadBasketDecor(cellToWorldX(c) + decorJitterAxis(grid, r, c, "x", 1.5, 1.05), cellToWorldZ(r) + decorJitterAxis(grid, r, c, "z", 1.5, 1.05)) : new THREE.Group() : typeof window.buildFlourSackDecor === "function" ? window.buildFlourSackDecor(cellToWorldX(c) + decorJitterAxis(grid, r, c, "x", 1.5, 1.05), cellToWorldZ(r) + decorJitterAxis(grid, r, c, "z", 1.5, 1.05)) : new THREE.Group();
			if (scene) scene.add(decor);
			stageDecorations.push(decor);
			decorPlaced1++;
		}
		let decorPlaced2 = 0, decorGuard2 = 0;
		while (decorPlaced2 < 12 && decorGuard2 < 300) {
			decorGuard2++;
			const spot = ledger.pick("decor", { minSeparation: 1 });
			if (!spot) break;
			const r = spot.r, c = spot.c;
			spawnTorch(cellToWorldX(c) + decorJitterAxis(grid, r, c, "x", 1.6, .2), cellToWorldZ(r) + decorJitterAxis(grid, r, c, "z", 1.6, .2));
			decorPlaced2++;
		}
	});
	if (typeof window.showDialogueOnce === "function" && typeof window.STORY !== "undefined" && window.STORY.stage8FloorTwoMood) {
		if (typeof window.scopedStoryTimeout === "function") {
			window.scopedStoryTimeout(() => window.showDialogueOnce("seenStage8FloorTwoMood", window.STORY.stage8FloorTwoMood), 400);
		}
	}
	// 焼き色の順番の案内 (短く)
	if (typeof window.showDialogueOnce === "function") {
		window.showDialogueOnce("stage8-f2-bake-hint", [{
			name: "",
			text: "間違えても やり直せるよ。"
		}]);
	}
}
window.setupStage8Floor2 = setupStage8Floor2;
/** 2026/09/03 追加: ステージ8ボス部屋への接近ステルス警告(毎フレーム呼び出す)。
* 既存のゲート確認ダイアログ(main.ts内、距離2.0未満で発火)より手前の距離で、
* 2段階のテキストヒントだけを出す。戦闘トリガー自体には一切関与しない。 */
function updateStage8GuardHint() {
	const hintEl = document.getElementById("stage8-guard-hint");
	if (!hintEl) return;
	// 2026/12/14 修正(最終全点検): ステージ7の熱ゲージと同系統で、
	// ボス門の近くで戦闘に入ったり島へ戻ったりすると警告が残っていた。
	// ステージ8の2階を歩いている間だけ出し、それ以外では必ず消す
	// (呼び出しは main.ts の場面分岐の外で毎フレーム行う)。
	const islandFlagOpen = typeof islandOverlayOpen === "undefined" || islandOverlayOpen;
	const islandVisible = islandFlagOpen && document.getElementById("island-overlay")?.style.display !== "none";
	const inStage8Floor2 = stage8GuardGateX !== null && stage8GuardGateZ !== null && (typeof currentStageNo === "undefined" || currentStageNo === 8) && (typeof currentMapMode === "undefined" || currentMapMode === "stage") && !islandVisible && !window.battleState;
	if (!inStage8Floor2) {
		if (stage8GuardHintTier !== 0 || hintEl.style.display !== "none") {
			stage8GuardHintTier = 0;
			// 消える側も二値にしない(ループ27。入り/段階色はループ24で包絡済み)
			hintEl.style.opacity = "0";
			hintEl.style.visibility = "hidden";
		}
		return;
	}
	const player = window.player;
	if (!player) return;
	const dist = Math.hypot(player.position.x - stage8GuardGateX, player.position.z - stage8GuardGateZ);
	let tier = 0;
	if (dist < 3) tier = 2;
	else if (dist < 5) tier = 1;
	if (tier !== stage8GuardHintTier) {
		stage8GuardHintTier = tier;
		if (tier === 0) {
			hintEl.style.opacity = "0";
			hintEl.style.visibility = "hidden";
		} else {
			hintEl.textContent = tier === 1 ? "すぅ……すぅ……（そっと ちかづこう）" : "いびきが 大きい……！ おきちゃうかも……";
			hintEl.style.background = tier === 1 ? "rgba(150, 90, 20, 0.88)" : "rgba(170, 40, 30, 0.9)";
			hintEl.style.display = "block";
			hintEl.style.opacity = "1";
			hintEl.style.visibility = "visible";
		}
	}
}
window.updateStage8GuardHint = updateStage8GuardHint;
/** 2026/09/03 追加: 他ステージ/村へ移動した際に警告状態をリセットする */
function resetStage8GuardHint() {
	stage8GuardGateX = null;
	stage8GuardGateZ = null;
	stage8GuardHintTier = 0;
	const hintEl = document.getElementById("stage8-guard-hint");
	if (hintEl && hintEl.style.display !== "none") {
		hintEl.style.opacity = "0";
		hintEl.style.visibility = "hidden";
	}
}
window.resetStage8GuardHint = resetStage8GuardHint;
