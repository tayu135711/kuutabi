/* =========================================================
field-battle.ts — フィールド戦闘の試作 (2026/12/13 新規追加)
超巨大ボス専用・個人用・主人公1人。1体目はひだまり海のでかクジラ。
通常戦闘・進行は現行維持で、進行必須にはしない(任意の寄り道)。
依存: models-trainer.ts(buildHeroModel), party.ts(window.TRAINER),
confirm-dialog.ts(openConfirmDialog), island-decoration.ts(grantDecorationItem),
save.ts(saveGame), sailing.ts(クジラ近接から fieldBattleWhaleUpdate を呼ぶ),
main.ts(animate が fieldBattleActive 中に updateFieldBattle を呼ぶ)

構成:
- 前半は純粋ロジック(状態生成・1ステップ更新・予告の当たり判定・報酬計算)。
DOM/THREE に触らないので test/test_field_battle.js が vm で直接駆動できる。
- 後半は描画・入力・HUD。専用オーバーレイと遅延生成レンダラーを持ち、
終了時に破棄する(WebGLコンテキストを常駐させない)。
- 主人公HPは戦闘内コピーで、TRAINER 本体のHP/MP・胃袋は一切変えない。
敗北・離脱のペナルティはなし。
- 記録はセーブ任意項目 fieldBattle(旧セーブには無いので初期値)。
========================================================= */
// ---------------------------------------------------------
// 純粋ロジック: 定数
// ---------------------------------------------------------
const FB_ARENA_RADIUS = 16;
const FB_HERO_SPEED = 7.2;
const FB_DASH_TIME = .28;
const FB_DASH_SPEED_MULT = 2.6;
const FB_DASH_INVULN = .38;
const FB_DASH_COOLDOWN = 1.5;
const FB_ATTACK_RANGE = 3.4;
const FB_ATTACK_COOLDOWN = .42;
const FB_SKILL_MP_COST = 8;
const FB_SKILL_RANGE = 5.2;
const FB_MP_REGEN_PER_SEC = 1.6;
const FB_ULT_MAX = 100;
const FB_HEAL_ITEMS = 3;
const FB_HEAL_RATIO = .4;
const FB_HEAL_LOCK = .7;
const FB_STAGGER_TIME = 3.5;
const FB_STAGGER_HEAL_RATIO = .08;
const FB_WEAKPOINT_REGEN = 14;
const FB_WEAKPOINT_REGEN_ANIM = .45;
const FB_WEAKPOINT_BREAK_ANIM = .35;
const FB_TELEGRAPH_TIME = 1.15;
const FB_TELEGRAPH_TIME_LATE = .92;
const FB_BOSS_IDLE_MIN = 1.6;
const FB_BOSS_IDLE_MAX = 2.6;
const FB_WHALE_ORBIT_RADIUS = 12.5;
const FB_WHALE_ORBIT_SPEED = .055;
/** 主人公の形態ごとの攻撃属性(見た目は buildHeroModel が担う) */
const FB_FORM_ELEMENTS = {
	human: "light",
	slime: "nature",
	golem: "fire",
	ghost: "dark"
};
const FB_ELEMENT_LABELS = {
	light: "光",
	nature: "自然",
	fire: "火",
	dark: "闇",
	water: "水"
};
/** クジラの体力・弱点体力は主人公の攻撃力に合わせて決める(序盤でも終盤でも同じ手数感) */
function fieldBattleBossHp(heroAtk) {
	return Math.max(300, Math.round(heroAtk * 95));
}
function fieldBattleWeakpointHp(heroAtk) {
	return Math.max(40, Math.round(heroAtk * 7));
}
function createFieldBattleState(opts) {
	const form = opts.form && FB_FORM_ELEMENTS[opts.form] ? opts.form : "human";
	const atk = Math.max(1, opts.heroAtk || 1);
	const bossHp = fieldBattleBossHp(atk);
	const wpHp = fieldBattleWeakpointHp(atk);
	const state = {
		time: 0,
		phase: "fight",
		hero: {
			x: 0,
			z: 6,
			faceX: 0,
			faceZ: -1,
			hp: opts.heroMaxHp,
			maxHp: opts.heroMaxHp,
			atk,
			mp: opts.heroMaxMp || 30,
			maxMp: opts.heroMaxMp || 30,
			ult: 0,
			form,
			element: FB_FORM_ELEMENTS[form],
			dashUntil: 0,
			dashReadyAt: 0,
			invulnUntil: 0,
			attackReadyAt: 0,
			healLockUntil: 0,
			healItems: FB_HEAL_ITEMS,
			hurtFlashUntil: 0
		},
		boss: {
			name: "でかクジラ",
			hp: bossHp,
			maxHp: bossHp,
			angle: -Math.PI / 2,
			x: 0,
			z: -FB_WHALE_ORBIT_RADIUS,
			heading: 0,
			mode: "idle",
			nextAttackAt: 2.2,
			staggerUntil: 0,
			telegraph: null,
			attackCount: 0,
			lungeUntil: 0
		},
		weakpoints: [{
			id: "blowhole",
			label: "潮吹き口",
			weakElement: "light",
			hp: wpHp,
			maxHp: wpHp,
			broken: false,
			regenAt: 0,
			brokenAt: -9999,
			regenStartedAt: 0,
			x: 0,
			z: 0,
			localX: 0,
			localZ: 4.6
		}, {
			id: "tailbase",
			label: "尾びれの付け根",
			weakElement: "nature",
			hp: wpHp,
			maxHp: wpHp,
			broken: false,
			regenAt: 0,
			brokenAt: -9999,
			regenStartedAt: 0,
			x: 0,
			z: 0,
			localX: 0,
			localZ: -5.4
		}],
		rng: opts.rng || Math.random
	};
	fieldBattleSyncWhale(state);
	return state;
}
/** クジラと弱点の現在位置を角度から決める */
function fieldBattleSyncWhale(state) {
	const b = state.boss;
	b.x = Math.cos(b.angle) * FB_WHALE_ORBIT_RADIUS;
	b.z = Math.sin(b.angle) * FB_WHALE_ORBIT_RADIUS;
	// 進行方向は円の接線方向
	const dirX = -Math.sin(b.angle);
	const dirZ = Math.cos(b.angle);
	b.heading = Math.atan2(dirX, dirZ);
	const sideX = Math.cos(b.angle);
	const sideZ = Math.sin(b.angle);
	for (const wp of state.weakpoints) {
		wp.x = b.x + dirX * wp.localZ + sideX * wp.localX;
		wp.z = b.z + dirZ * wp.localZ + sideZ * wp.localX;
	}
}
/** 予告範囲に点が入っているか(発動判定とテストの核) */
function fieldBattleTelegraphHits(t, x, z) {
	const dx = x - t.x;
	const dz = z - t.z;
	if (t.kind === "spout") {
		return dx * dx + dz * dz <= t.radius * t.radius;
	}
	if (t.kind === "tail") {
		const dist = Math.hypot(dx, dz);
		if (dist > t.radius || dist < .001) return dist <= t.radius;
		const dot = (dx * t.dirX + dz * t.dirZ) / dist;
		return dot >= Math.cos(t.halfAngle);
	}
	// charge: 始点から dir 方向へ length、幅 width の長方形
	const along = dx * t.dirX + dz * t.dirZ;
	const side = Math.abs(dx * -t.dirZ + dz * t.dirX);
	return along >= -1 && along <= t.length && side <= t.width / 2;
}
/** 次のボス攻撃を選ぶ。3種を回しつつ、たまに順番を崩す(同時に来るのは1種だけ) */
function fieldBattlePickAttack(state) {
	const order = [
		"spout",
		"tail",
		"charge"
	];
	const base = order[state.boss.attackCount % order.length];
	if (state.rng() < .25) return order[Math.floor(state.rng() * order.length)];
	return base;
}
function fieldBattleStartTelegraph(state, events) {
	const b = state.boss;
	const h = state.hero;
	const kind = fieldBattlePickAttack(state);
	const late = b.hp <= b.maxHp / 2;
	const lead = late ? FB_TELEGRAPH_TIME_LATE : FB_TELEGRAPH_TIME;
	let t;
	if (kind === "spout") {
		// 潮の柱: 主人公の今いる場所に円の予告(動けば避けられる)
		t = {
			kind,
			label: "潮の柱",
			startedAt: state.time,
			fireAt: state.time + lead,
			x: h.x,
			z: h.z,
			dirX: 0,
			dirZ: -1,
			radius: 3.4,
			halfAngle: 0,
			width: 0,
			length: 0,
			damageRatio: .18
		};
	} else if (kind === "tail") {
		// 尾びれの波: クジラから主人公方向への扇
		const dx = h.x - b.x, dz = h.z - b.z;
		const d = Math.max(.001, Math.hypot(dx, dz));
		t = {
			kind,
			label: "尾びれの波",
			startedAt: state.time,
			fireAt: state.time + lead,
			x: b.x,
			z: b.z,
			dirX: dx / d,
			dirZ: dz / d,
			radius: 15,
			halfAngle: .62,
			width: 0,
			length: 0,
			damageRatio: .22
		};
	} else {
		// 潜行突進: クジラから主人公方向への直線
		const dx = h.x - b.x, dz = h.z - b.z;
		const d = Math.max(.001, Math.hypot(dx, dz));
		t = {
			kind,
			label: "潜行突進",
			startedAt: state.time,
			fireAt: state.time + lead + .25,
			x: b.x,
			z: b.z,
			dirX: dx / d,
			dirZ: dz / d,
			radius: 0,
			halfAngle: 0,
			width: 5.2,
			length: 30,
			damageRatio: .26
		};
	}
	b.telegraph = t;
	b.mode = "telegraph";
	b.attackCount++;
	events.push({
		type: "telegraph",
		label: t.label,
		x: t.x,
		z: t.z
	});
}
function fieldBattleDamageHero(state, ratio, events, label) {
	const h = state.hero;
	if (state.time < h.invulnUntil) {
		events.push({
			type: "dodged",
			label
		});
		return;
	}
	const nominal = Math.max(1, Math.round(h.maxHp * ratio));
	// loop28: 表示量は実際に減った分(残りHP未満の名目量が出ていた)
	const amount = Math.min(nominal, Math.max(0, h.hp));
	h.hp -= amount;
	h.hurtFlashUntil = state.time + .35;
	h.invulnUntil = state.time + .8;
	events.push({
		type: "heroHurt",
		label,
		amount,
		x: h.x,
		z: h.z
	});
	if (h.hp <= 0) {
		h.hp = 0;
		state.phase = "lose";
		events.push({ type: "lose" });
	}
}
function fieldBattleDamageBoss(state, amount, events, weakpoint, label) {
	const b = state.boss;
	const dealt = Math.max(1, Math.round(amount));
	b.hp -= dealt;
	state.hero.ult = Math.min(FB_ULT_MAX, state.hero.ult + dealt / b.maxHp * 160);
	events.push({
		type: "bossHurt",
		label,
		amount: dealt,
		x: weakpoint ? weakpoint.x : b.x,
		z: weakpoint ? weakpoint.z : b.z,
		weakpointId: weakpoint ? weakpoint.id : undefined
	});
	if (weakpoint && !weakpoint.broken) {
		weakpoint.hp -= dealt;
		if (weakpoint.hp <= 0) {
			weakpoint.hp = 0;
			weakpoint.broken = true;
			weakpoint.brokenAt = state.time;
			weakpoint.regenAt = state.time + FB_WEAKPOINT_REGEN;
			// 弱点を壊すと怯む。予告中なら攻撃も止まる(攻めるごほうび)
			b.mode = "stagger";
			b.staggerUntil = state.time + FB_STAGGER_TIME;
			b.telegraph = null;
			const healNominal = Math.round(state.hero.maxHp * FB_STAGGER_HEAL_RATIO);
			const heroHpBefore = state.hero.hp;
			state.hero.hp = Math.min(state.hero.maxHp, state.hero.hp + healNominal);
			const heal = state.hero.hp - heroHpBefore;
			events.push({
				type: "weakpointBreak",
				label: weakpoint.label,
				amount: heal,
				weakpointId: weakpoint.id,
				x: weakpoint.x,
				z: weakpoint.z
			});
		}
	}
	if (b.hp <= 0 && state.phase === "fight") {
		b.hp = 0;
		state.phase = "win";
		events.push({ type: "win" });
	}
}
/**
* 弱点の玉の見た目の包絡線(2026/12/16 loop13)。scale は通常倍率への掛け算、
* opacity は 0..1。再生直後は 0 から少し行き過ぎて育ち、壊れた直後は
* 縮んで消える。HP・再生時刻・当たり判定・報酬は一切変えない。
*/
function fieldBattleWeakpointEnvelope(wp, time) {
	if (wp.broken) {
		const elapsed = time - (typeof wp.brokenAt === "number" ? wp.brokenAt : -9999);
		if (elapsed >= FB_WEAKPOINT_BREAK_ANIM) return {
			scale: 0,
			opacity: 0
		};
		const p = Math.max(0, elapsed / FB_WEAKPOINT_BREAK_ANIM);
		const shrink = 1 - p * p;
		return {
			scale: shrink,
			opacity: 1 - p
		};
	}
	const elapsed = time - (typeof wp.regenStartedAt === "number" ? wp.regenStartedAt : -9999);
	if (elapsed >= FB_WEAKPOINT_REGEN_ANIM) return {
		scale: 1,
		opacity: 1
	};
	const p = Math.max(0, elapsed / FB_WEAKPOINT_REGEN_ANIM);
	// easeOutCubic で育ち、終盤に少し行き過ぎてから収まる「育って戻る」形
	const scale = 1 - Math.pow(1 - p, 3) + .08 * Math.sin(p * Math.PI) * p;
	return {
		scale: Math.max(0, scale),
		opacity: Math.min(1, p * 1.6)
	};
}
/**
* 潮吹きの見た目の包絡線(2026/12/16 loop13 横展開)。発動の瞬間に最大で
* 現れて 0.7秒後に突然消えていたため、伸び上がりと消え際を付ける。
* 当たり判定・ダメージ・表示時間(0.7秒)は不変。
*/
function fieldBattleSpoutEnvelope(elapsed, total = .7) {
	if (elapsed < 0 || elapsed >= total) return {
		scale: 0,
		opacity: 0
	};
	const grow = Math.min(1, elapsed / .15);
	const fade = Math.min(1, (total - elapsed) / .25);
	const e = Math.min(grow, fade);
	return {
		scale: .3 + .7 * e,
		opacity: e
	};
}
/** 攻撃が当たる弱点を探す(範囲内で一番近い、壊れていないもの) */
function fieldBattleNearestWeakpoint(state, range) {
	let best = null;
	let bestDist = range;
	for (const wp of state.weakpoints) {
		if (wp.broken) continue;
		const d = Math.hypot(state.hero.x - wp.x, state.hero.z - wp.z);
		if (d <= bestDist) {
			best = wp;
			bestDist = d;
		}
	}
	return best;
}
/**
* 1ステップ進める。dt は秒。入力のボタンは「押した瞬間」を渡す。
* 戻り値は演出・音・HUD用のイベント列。
*/
function stepFieldBattle(state, input, dt) {
	const events = [];
	if (state.phase !== "fight") return events;
	const h = state.hero;
	const b = state.boss;
	state.time += dt;
	if (input.leave) {
		state.phase = "leave";
		events.push({ type: "leave" });
		return events;
	}
	// --- クジラの泳ぎ(怯み中は止まる) ---
	if (b.mode !== "stagger") {
		const late = b.hp <= b.maxHp / 2;
		b.angle += FB_WHALE_ORBIT_SPEED * (late ? 1.35 : 1) * dt;
	}
	fieldBattleSyncWhale(state);
	// --- 弱点の再生 ---
	for (const wp of state.weakpoints) {
		if (wp.broken && state.time >= wp.regenAt) {
			wp.broken = false;
			wp.hp = wp.maxHp;
			wp.regenStartedAt = state.time;
			events.push({
				type: "weakpointRegen",
				label: wp.label,
				weakpointId: wp.id,
				x: wp.x,
				z: wp.z
			});
		}
	}
	// --- ボスの行動 ---
	if (b.mode === "stagger") {
		if (state.time >= b.staggerUntil) {
			b.mode = "idle";
			b.nextAttackAt = state.time + 1.2;
			events.push({ type: "staggerEnd" });
		}
	} else if (b.mode === "telegraph" && b.telegraph) {
		if (state.time >= b.telegraph.fireAt) {
			const t = b.telegraph;
			b.telegraph = null;
			b.mode = "idle";
			const late = b.hp <= b.maxHp / 2;
			b.nextAttackAt = state.time + (FB_BOSS_IDLE_MIN + state.rng() * (FB_BOSS_IDLE_MAX - FB_BOSS_IDLE_MIN)) * (late ? .75 : 1);
			if (t.kind === "charge") b.lungeUntil = state.time + .7;
			events.push({
				type: "bossAttackFire",
				label: t.label,
				x: t.x,
				z: t.z,
				kind: t.kind,
				dirX: t.dirX,
				dirZ: t.dirZ
			});
			if (fieldBattleTelegraphHits(t, h.x, h.z)) {
				fieldBattleDamageHero(state, t.damageRatio, events, t.label);
				if (state.phase !== "fight") return events;
			}
		}
	} else if (b.mode === "idle" && state.time >= b.nextAttackAt) {
		fieldBattleStartTelegraph(state, events);
	}
	// --- 主人公: MP回復 ---
	h.mp = Math.min(h.maxMp, h.mp + FB_MP_REGEN_PER_SEC * dt);
	// --- 主人公: 回復アイテム(使う間は無防備) ---
	if (input.heal && h.healItems > 0 && h.hp < h.maxHp && state.time >= h.healLockUntil) {
		h.healItems--;
		const healNominal = Math.round(h.maxHp * FB_HEAL_RATIO);
		const hpBeforeHealItem = h.hp;
		h.hp = Math.min(h.maxHp, h.hp + healNominal);
		const amount = h.hp - hpBeforeHealItem;
		h.healLockUntil = state.time + FB_HEAL_LOCK;
		events.push({
			type: "heroHeal",
			amount,
			x: h.x,
			z: h.z
		});
	} else if (input.heal && state.time >= h.healLockUntil) {
		// loop33: 満タン・回復アイテム切れで押しても無反応だった(理由を伝える。消費・数値は不変)
		events.push({
			type: "heroHealInvalid",
			label: h.healItems <= 0 ? "回復アイテムは もうない！" : "HPは まんたんだ！",
			x: h.x,
			z: h.z
		});
	}
	const healLocked = state.time < h.healLockUntil;
	// --- 主人公: 移動とダッシュ回避 ---
	let mx = input.mx, mz = input.mz;
	const mLen = Math.hypot(mx, mz);
	if (mLen > 1) {
		mx /= mLen;
		mz /= mLen;
	}
	if (mLen > .05) {
		h.faceX = mx / Math.max(mLen, .001);
		h.faceZ = mz / Math.max(mLen, .001);
	}
	if (input.dash && !healLocked && state.time >= h.dashReadyAt) {
		h.dashUntil = state.time + FB_DASH_TIME;
		h.dashReadyAt = state.time + FB_DASH_COOLDOWN;
		h.invulnUntil = Math.max(h.invulnUntil, state.time + FB_DASH_INVULN);
		if (mLen <= .05) {
			mx = h.faceX;
			mz = h.faceZ;
		}
		events.push({
			type: "dash",
			x: h.x,
			z: h.z
		});
	}
	const dashing = state.time < h.dashUntil;
	if (!healLocked && (mLen > .05 || dashing)) {
		const sp = FB_HERO_SPEED * (dashing ? FB_DASH_SPEED_MULT : 1);
		const vx = dashing && mLen <= .05 ? h.faceX : mx;
		const vz = dashing && mLen <= .05 ? h.faceZ : mz;
		h.x += vx * sp * dt;
		h.z += vz * sp * dt;
		// 足場の縁で止まる(落下なし)
		const distC = Math.hypot(h.x, h.z);
		if (distC > FB_ARENA_RADIUS) {
			h.x *= FB_ARENA_RADIUS / distC;
			h.z *= FB_ARENA_RADIUS / distC;
		}
	}
	// --- 主人公: 攻撃 ---
	const elementMult = (wp) => wp && wp.weakElement === h.element ? 1.8 : 1;
	if (!healLocked && input.attack && state.time >= h.attackReadyAt) {
		h.attackReadyAt = state.time + FB_ATTACK_COOLDOWN;
		const wp = fieldBattleNearestWeakpoint(state, FB_ATTACK_RANGE);
		if (wp) {
			h.faceX = (wp.x - h.x) / Math.max(.001, Math.hypot(wp.x - h.x, wp.z - h.z));
			h.faceZ = (wp.z - h.z) / Math.max(.001, Math.hypot(wp.x - h.x, wp.z - h.z));
			fieldBattleDamageBoss(state, h.atk * 1 * elementMult(wp), events, wp, "こうげき");
		} else if (Math.hypot(h.x - b.x, h.z - b.z) <= 7.5) {
			// 体に直接当たる場合は小さめ(弱点を狙う方が早い)
			fieldBattleDamageBoss(state, h.atk * .45, events, null, "こうげき");
		} else {
			events.push({
				type: "attackMiss",
				x: h.x,
				z: h.z
			});
		}
		if (state.phase !== "fight") return events;
	}
	if (!healLocked && input.skill && h.mp >= FB_SKILL_MP_COST && state.time >= h.attackReadyAt) {
		h.mp -= FB_SKILL_MP_COST;
		h.attackReadyAt = state.time + .65;
		const wp = fieldBattleNearestWeakpoint(state, FB_SKILL_RANGE);
		if (wp) {
			fieldBattleDamageBoss(state, h.atk * 2.2 * elementMult(wp), events, wp, "とくぎ");
		} else {
			fieldBattleDamageBoss(state, h.atk * 1.1, events, null, "とくぎ");
		}
		events.push({
			type: "skillFx",
			x: h.x,
			z: h.z
		});
		if (state.phase !== "fight") return events;
	} else if (!healLocked && input.skill && state.time >= h.attackReadyAt && h.mp < FB_SKILL_MP_COST) {
		// loop33: MP不足でとくぎを押しても無反応だった
		events.push({
			type: "skillInvalid",
			label: "MPが たりない！",
			x: h.x,
			z: h.z
		});
	}
	if (!healLocked && input.ult && h.ult >= FB_ULT_MAX) {
		// 必殺: 壊れていない弱点全部と体に大ダメージ
		const targets = state.weakpoints.filter((wp) => !wp.broken);
		if (targets.length === 0) {
			fieldBattleDamageBoss(state, h.atk * 6, events, null, "ひっさつ");
		} else {
			for (const wp of targets) {
				fieldBattleDamageBoss(state, h.atk * 4.5 * elementMult(wp), events, wp, "ひっさつ");
				if (state.phase !== "fight") break;
			}
		}
		h.ult = 0;
		events.push({
			type: "ultFx",
			x: h.x,
			z: h.z
		});
	} else if (!healLocked && input.ult && h.ult < FB_ULT_MAX) {
		// loop33: ゲージ未満で必殺を押しても無反応だった
		events.push({
			type: "ultInvalid",
			label: "ひっさつゲージが たまっていない！",
			x: h.x,
			z: h.z
		});
	}
	return events;
}
/** 勝利報酬。初回は家具・証・コイン、再戦はコインだけ(星5は入れない) */
function fieldBattleWhaleReward(firstClear) {
	if (firstClear) return {
		coins: 1500,
		furnitureKey: "shellpile",
		proof: true
	};
	return {
		coins: 600,
		furnitureKey: null,
		proof: false
	};
}
let fieldBattleRecord = {
	whaleCleared: false,
	whaleWins: 0,
	whaleProof: false
};
function getFieldBattleSaveState() {
	return { ...fieldBattleRecord };
}
function restoreFieldBattleSaveState(raw) {
	const rec = {
		whaleCleared: false,
		whaleWins: 0,
		whaleProof: false
	};
	if (raw && typeof raw === "object") {
		rec.whaleCleared = raw.whaleCleared === true;
		rec.whaleProof = raw.whaleProof === true;
		if (typeof raw.whaleWins === "number" && Number.isFinite(raw.whaleWins)) {
			rec.whaleWins = Math.max(0, Math.floor(raw.whaleWins));
		}
	}
	fieldBattleRecord = rec;
}
function getFieldBattleRecord() {
	return getFieldBattleSaveState();
}
// ---------------------------------------------------------
// 描画・入力・HUD(ここから下はブラウザ専用)
// ---------------------------------------------------------
let fbState = null;
let fbOverlay = null;
let fbRenderer = null;
let fbScene = null;
let fbCamera = null;
let fbHeroMesh = null;
let fbHeroWalk = {
	x: 0,
	z: 0,
	phase: 0,
	amp: 0,
	lastNow: 0,
	init: false
};
let fbWhaleMesh = null;
let fbWhaleTail = null;
let fbSpoutMesh = null;
let fbWeakpointMeshes = {};
let fbTelegraphMesh = null;
let fbTelegraphKind = "";
let fbHud = {};
let fbMessageUntil = 0;
// 見た目専用の仮想時計(ms)。2026/12/16 修正(モーション点検ループ24):
// クジラの上下動・尾びれ・弱点の浮遊・被弾点滅・主人公の待機揺れが
// performance.now() の実時間位相だったため、縦持ち・タブ非表示で
// 戦闘の進行(dt上限0.05)が止まっている間も位相だけ進み、復帰した
// 瞬間に姿勢が跳んでいた。updateFieldBattle の dt 積算でだけ進める
// (結果フェーズでも従来どおり揺れ続け、判定・数値は不変)。
let fbVisualNowMs = 0;
function fieldBattleVisualNowMs(prevMs, dt) {
	return prevMs + Math.min(.05, Math.max(0, dt || 0)) * 1e3;
}
let fbResultShown = false;
let fbRewardGranted = false;
const fbHeld = {
	mx: 0,
	mz: 0
};
const fbPressed = {
	dash: false,
	attack: false,
	skill: false,
	ult: false,
	heal: false,
	leave: false
};
// 2026/12/16 修正(モーション点検loop14): 結果画面中のキー/タッチ入力が
// ラッチに残り、次回開始直後に攻撃・離脱等が暴発していた。開始時と
// 終了時に全て落とす(タッチボタンも同じ fbPressed を立てるため一括で消える)。
function fbClearPressed() {
	fbPressed.dash = fbPressed.attack = fbPressed.skill = false;
	fbPressed.ult = fbPressed.heal = fbPressed.leave = false;
}
// 2026/12/27修正(周GB): blur・タブ非表示・縦持ちゲート・セーブ置き換えで
// 画面を離れた/冒険が替わったとき、ボタン系ラッチとスティックの倒し量を
// 一緒に落とす。従来はスティックだけ畳まれ、押した瞬間に離れると復帰
// 直後のフレームで攻撃・回復・離脱が新しい押下なしで発火していた。
function clearFieldBattlePressedInput() {
	fbClearPressed();
	fbHeld.mx = 0;
	fbHeld.mz = 0;
	fbStickPointerId = null;
	// 2026/12/27修正(周HE): 倒し量だけ落としてノブ表示が倒れたまま
	// 残っていた。指を倒したまま縦持ちへ回す/セーブが置き換わると、
	// 横復帰後も表示は倒れているのに判定は0というずれが残った。
	// 待機位置へ戻して表示と実判定をそろえる。
	if (typeof fbHud !== "undefined" && fbHud.stickKnob) {
		fbHud.stickKnob.style.transform = "translate(-50%,-50%)";
	}
}
if (typeof window !== "undefined") {
	window.clearFieldBattlePressedInput = clearFieldBattlePressedInput;
}
let fbStickPointerId = null;
let fbLungeDir = null;
let fbHeroActionUntil = -1;
let fbHeroActionDur = .45;
// loop49: 包絡の分母が必殺の0.45秒固定だったため、0.3秒の空振り/ダッシュ/
// 被弾は開始瞬間に包絡0.866(跳ね0.139・腕-0.606rad)、0.4秒の技は0.342へ
// 跳んでいた。設定した長さを控えて分母に使い、0から山を作る(長さ・判定は不変)。
function fbStartHeroAction(durSec, extendOnly = false) {
	const until = (fbState ? fbState.time : 0) + durSec;
	if (extendOnly && until <= fbHeroActionUntil) return;
	fbHeroActionUntil = until;
	fbHeroActionDur = durSec;
}
let fbWhaleHurtUntil = -1;
/** loop30: アクション包絡(0→1→0の山)。判定・数値には使わない見た目専用。 */
function fieldBattleActionEnvelope(remainSec, totalSec) {
	if (!(totalSec > 0) || remainSec <= 0 || remainSec >= totalSec) return 0;
	return Math.sin((1 - remainSec / totalSec) * Math.PI);
}
let fbTailSwingUntil = -1;
let fbDisposing = false;
// ボタン系キーは押した瞬間をラッチする(フレーム間隔が空いても取りこぼさない)
function fbKeyDown(e) {
	// 2026/12/27修正(周GB): 長押しの repeat では再ラッチしない。z/x/Space/
	// Escape は共通の連射ガード(config.ts)で止まるが、j/k/l/c/h/Shift は
	// 対象外のため、押しっぱなしで攻撃・とくぎ・回復・回避が自動で出
	// 続けていた(タッチボタンは1回だけ)。離して押し直した分だけ効く。
	if (e.repeat) return;
	const k = e.key.toLowerCase();
	if (k === "j" || k === "z") fbPressed.attack = true;
	else if (k === "k" || k === "x") fbPressed.skill = true;
	else if (k === "l" || k === "c") fbPressed.ult = true;
	else if (k === "h") fbPressed.heal = true;
	else if (k === "shift" || k === " ") fbPressed.dash = true;
	else if (k === "escape") fbPressed.leave = true;
}
function fbEl(tag, style, text) {
	const el = document.createElement(tag);
	el.style.cssText = style;
	if (text) el.textContent = text;
	return el;
}
function fbShowMessage(text, ms = 2200) {
	if (fbHud.message) fbHud.message.textContent = text;
	// loop23: 期限は実時間ではなく戦闘内時計(fbState.time)で持つ。
	// タブ非表示中は戦闘の進行が止まる(dt上限)のに、実時間期限だけ
	// 消費されて予告・被弾の文言が戻ったときには消えていた。
	fbMessageUntil = (fbState ? fbState.time : 0) + ms / 1e3;
}
function fbBuildWhaleMesh() {
	const g = new THREE.Group();
	const bodyMat = new THREE.MeshStandardMaterial({
		color: 5930920,
		roughness: .65
	});
	const bellyMat = new THREE.MeshStandardMaterial({
		color: 0xd8e8f2,
		roughness: .8
	});
	const body = new THREE.Mesh(new THREE.SphereGeometry(3.4, 22, 16), bodyMat);
	body.scale.set(1, .62, 2.15);
	body.position.y = .4;
	g.add(body);
	const belly = new THREE.Mesh(new THREE.SphereGeometry(3.05, 18, 12), bellyMat);
	belly.scale.set(.92, .5, 1.95);
	belly.position.y = -.15;
	g.add(belly);
	const tail = new THREE.Mesh(new THREE.ConeGeometry(1.9, 3, 4), bodyMat);
	tail.scale.set(1.7, .25, 1);
	tail.rotation.x = Math.PI / 2;
	tail.position.set(0, .9, -7.6);
	g.add(tail);
	fbWhaleTail = tail;
	[-1, 1].forEach((side) => {
		const fin = new THREE.Mesh(new THREE.ConeGeometry(.8, 2.6, 4), bodyMat);
		fin.scale.set(1, .2, 1);
		fin.rotation.z = side * 1.2;
		fin.position.set(side * 3.4, .1, 1.4);
		g.add(fin);
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.26, 10, 10), new THREE.MeshStandardMaterial({
			color: 1713200,
			roughness: .4
		}));
		eye.position.set(side * 2.35, .95, 5);
		g.add(eye);
		const cheek = new THREE.Mesh(new THREE.SphereGeometry(.42, 10, 8), new THREE.MeshBasicMaterial({
			color: 0xffb3c8,
			transparent: true,
			opacity: .75
		}));
		cheek.scale.set(1, .6, .4);
		cheek.position.set(side * 2.6, .45, 4.4);
		g.add(cheek);
	});
	// 潮吹き(発動時だけ出す)
	const spout = new THREE.Group();
	for (let i = 0; i < 9; i++) {
		const drop = new THREE.Mesh(new THREE.SphereGeometry(.42 - i * .03, 8, 8), new THREE.MeshBasicMaterial({
			color: 0xeaf7ff,
			transparent: true,
			opacity: .9
		}));
		drop.position.set((Math.random() - .5) * .9, i * .7, (Math.random() - .5) * .9);
		spout.add(drop);
	}
	spout.position.set(0, 2.4, 4.6);
	spout.visible = false;
	g.add(spout);
	fbSpoutMesh = spout;
	return g;
}
function fbBuildScene() {
	fbScene = new THREE.Scene();
	fbScene.background = new THREE.Color(0x9fd8ef);
	fbScene.fog = new THREE.Fog(0x9fd8ef, 55, 120);
	fbCamera = new THREE.PerspectiveCamera(48, 1, .1, 200);
	fbScene.add(new THREE.HemisphereLight(0xeaf7ff, 3828362, .8));
	const sun = new THREE.DirectionalLight(0xfff2d8, .65);
	sun.position.set(18, 30, 12);
	fbScene.add(sun);
	// 海面
	const sea = new THREE.Mesh(new THREE.CircleGeometry(90, 40), new THREE.MeshStandardMaterial({
		color: 3047352,
		roughness: .55
	}));
	sea.rotation.x = -Math.PI / 2;
	sea.position.y = -.55;
	fbScene.add(sea);
	// 足場(海の上の円形デッキ)
	const deck = new THREE.Mesh(new THREE.CylinderGeometry(FB_ARENA_RADIUS + .7, FB_ARENA_RADIUS + 1.3, .9, 44), new THREE.MeshStandardMaterial({
		color: 0xbd8f52,
		roughness: .9
	}));
	deck.position.y = -.45;
	fbScene.add(deck);
	const rim = new THREE.Mesh(new THREE.TorusGeometry(FB_ARENA_RADIUS + .4, .22, 8, 56), new THREE.MeshStandardMaterial({
		color: 9067060,
		roughness: .85
	}));
	rim.rotation.x = Math.PI / 2;
	rim.position.y = .08;
	fbScene.add(rim);
	// クジラと弱点
	fbWhaleMesh = fbBuildWhaleMesh();
	fbScene.add(fbWhaleMesh);
	fbWeakpointMeshes = {};
	for (const wp of fbState.weakpoints) {
		const color = wp.weakElement === "light" ? 0xffd94d : 8248170;
		const orb = new THREE.Mesh(new THREE.SphereGeometry(.85, 16, 12), new THREE.MeshStandardMaterial({
			color,
			emissive: color,
			emissiveIntensity: .85,
			roughness: .3,
			transparent: true
		}));
		const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, .09, 8, 28), new THREE.MeshBasicMaterial({
			color: 0xffffff,
			transparent: true,
			opacity: .85
		}));
		const holder = new THREE.Group();
		holder.add(orb);
		holder.add(ring);
		holder.userData.orb = orb;
		holder.userData.ring = ring;
		fbScene.add(holder);
		fbWeakpointMeshes[wp.id] = holder;
	}
	// 主人公(既存の4形態モデルを流用)
	const trainer = window.TRAINER || { form: "human" };
	fbHeroMesh = typeof window.buildHeroModel === "function" ? window.buildHeroModel(trainer) : new THREE.Group();
	fbScene.add(fbHeroMesh);
	fbHeroWalk = {
		x: 0,
		z: 0,
		phase: 0,
		amp: 0,
		lastNow: 0,
		init: false
	};
	fbTelegraphMesh = null;
	fbTelegraphKind = "";
	fbLungeDir = null;
	fbTailSwingUntil = -1;
	// loop49: 主人公の跳ね・クジラ被弾の終わり時刻だけ開始時に戻しておらず、
	// 前回戦闘の戦闘内時刻が残っていた。再戦で時刻がその付近に来ると
	// 何もしていないのに跳ね/膨らみが再生されていた(尾びれと同じく戻す)。
	fbHeroActionUntil = -1;
	fbWhaleHurtUntil = -1;
}
function fbTelegraphGeometry(t) {
	if (t.kind === "spout") return new THREE.CircleGeometry(t.radius, 36);
	if (t.kind === "tail") {
		// 扇形: 中心角 2*halfAngle。CircleGeometry の thetaStart は +x 基準なので回転で合わせる
		return new THREE.CircleGeometry(t.radius, 36, -t.halfAngle, t.halfAngle * 2);
	}
	return new THREE.PlaneGeometry(t.width, t.length);
}
/**
* 予告範囲の入り包絡(2026/12/16 追加・モーション点検ループ23)。
* 以前は予告開始の瞬間に不透明度0.22で二値出現していた。発動時刻・
* 範囲・判定は不変のまま、最初の0.18秒だけ濃さを0から育てる。
* 終わりは従来どおり発動と同時に消え、攻撃演出へ引き継ぐ。
*/
const FB_TELEGRAPH_FADE_IN_SEC = .18;
function fieldBattleTelegraphOpacity01(progress, elapsedSec) {
	const p = Math.max(0, Math.min(1, progress));
	const inK = Math.max(0, Math.min(1, Math.max(0, elapsedSec) / FB_TELEGRAPH_FADE_IN_SEC));
	const eased = inK * inK * (3 - 2 * inK);
	return (.22 + p * .3) * eased;
}
function fbSyncTelegraphMesh() {
	const t = fbState && fbState.phase === "fight" ? fbState.boss.telegraph : null;
	if (!t) {
		if (fbTelegraphMesh) fbTelegraphMesh.visible = false;
		return;
	}
	if (!fbTelegraphMesh || fbTelegraphKind !== t.kind) {
		if (fbTelegraphMesh) {
			fbScene.remove(fbTelegraphMesh);
			fbTelegraphMesh.geometry.dispose();
			fbTelegraphMesh.material.dispose();
		}
		fbTelegraphMesh = new THREE.Mesh(fbTelegraphGeometry(t), new THREE.MeshBasicMaterial({
			color: 0xff3b30,
			transparent: true,
			opacity: .32,
			depthWrite: false,
			side: THREE.DoubleSide
		}));
		fbTelegraphMesh.rotation.x = -Math.PI / 2;
		fbScene.add(fbTelegraphMesh);
		fbTelegraphKind = t.kind;
	}
	const progress = Math.min(1, Math.max(0, (fbState.time - t.startedAt) / Math.max(.01, t.fireAt - t.startedAt)));
	fbTelegraphMesh.material.opacity = fieldBattleTelegraphOpacity01(progress, fbState.time - t.startedAt);
	fbTelegraphMesh.visible = true;
	if (t.kind === "spout") {
		fbTelegraphMesh.position.set(t.x, .06, t.z);
		fbTelegraphMesh.rotation.z = 0;
	} else if (t.kind === "tail") {
		fbTelegraphMesh.position.set(t.x, .06, t.z);
		// 平面を倒した状態で、扇の中心(+x方向)を dir へ向ける
		fbTelegraphMesh.rotation.z = Math.atan2(-t.dirZ, t.dirX);
	} else {
		fbTelegraphMesh.position.set(t.x + t.dirX * t.length / 2, .06, t.z + t.dirZ * t.length / 2);
		fbTelegraphMesh.rotation.z = Math.atan2(t.dirX, t.dirZ) + Math.PI;
	}
}
function fbBuildOverlay() {
	fbOverlay = fbEl("div", "position:fixed;inset:0;z-index:1200;background:#9fd8ef;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden;font-family:inherit;");
	fbOverlay.id = "field-battle-overlay";
	const canvas = document.createElement("canvas");
	canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;";
	fbOverlay.appendChild(canvas);
	// 上部: ボス名と体力バー
	const top = fbEl("div", "position:absolute;top:max(8px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);width:min(640px,72vw);text-align:center;pointer-events:none;");
	const bossName = fbEl("div", "color:#10344d;font-weight:800;font-size:clamp(15px,2.6vw,22px);text-shadow:0 1px 0 #ffffffaa;", "でかクジラ");
	const bossBarOuter = fbEl("div", "height:14px;background:#10344d99;border:2px solid #ffffffcc;border-radius:8px;overflow:hidden;margin-top:3px;");
	const bossBar = fbEl("div", "height:100%;width:100%;background:linear-gradient(90deg,#ff7a59,#ffb84d);transition:width .15s;");
	bossBar.className = "fb-bar-inner";
	bossBarOuter.appendChild(bossBar);
	const message = fbEl("div", "margin-top:5px;color:#10344d;font-weight:700;font-size:clamp(13px,2.2vw,18px);text-shadow:0 1px 0 #ffffffcc;min-height:1.3em;", "弱点の光る玉を ねらって攻撃！ 赤い予告から 逃げよう");
	top.appendChild(bossName);
	top.appendChild(bossBarOuter);
	top.appendChild(message);
	fbOverlay.appendChild(top);
	// 左下: 主人公のHP/MP/必殺ゲージ
	const status = fbEl("div", "position:absolute;left:max(10px,env(safe-area-inset-left));bottom:max(10px,env(safe-area-inset-bottom));width:min(250px,34vw);pointer-events:none;");
	const mkBar = (label, color) => {
		const row = fbEl("div", "display:flex;align-items:center;gap:6px;margin-top:3px;");
		row.appendChild(fbEl("span", "color:#10344d;font-weight:800;font-size:12px;width:34px;text-shadow:0 1px 0 #ffffffaa;", label));
		const outer = fbEl("div", "flex:1;height:11px;background:#10344d99;border:2px solid #ffffffcc;border-radius:7px;overflow:hidden;");
		const inner = fbEl("div", `height:100%;width:100%;background:${color};transition:width .12s;`);
		inner.className = "fb-bar-inner";
		outer.appendChild(inner);
		row.appendChild(outer);
		status.appendChild(row);
		return inner;
	};
	const hpBar = mkBar("HP", "linear-gradient(90deg,#3ecf6a,#9be15d)");
	const mpBar = mkBar("MP", "linear-gradient(90deg,#3a9bdc,#7fd4f5)");
	const ultBar = mkBar("必殺", "linear-gradient(90deg,#ffb84d,#ff5c8a)");
	fbOverlay.appendChild(status);
	// 左: 移動スティック
	const stickBase = fbEl("div", "position:absolute;left:max(18px,env(safe-area-inset-left));bottom:86px;width:118px;height:118px;border-radius:50%;background:#ffffff33;border:2px solid #ffffff88;touch-action:none;");
	const stickKnob = fbEl("div", "position:absolute;left:50%;top:50%;width:52px;height:52px;border-radius:50%;background:#ffffffcc;border:2px solid #10344d66;transform:translate(-50%,-50%);pointer-events:none;");
	stickBase.appendChild(stickKnob);
	fbOverlay.appendChild(stickBase);
	const stickMove = (e) => {
		const rect = stickBase.getBoundingClientRect();
		let dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
		let dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
		const len = Math.hypot(dx, dy);
		if (len > 1) {
			dx /= len;
			dy /= len;
		}
		fbHeld.mx = dx;
		fbHeld.mz = dy;
		stickKnob.style.transform = `translate(calc(-50% + ${dx * 32}px), calc(-50% + ${dy * 32}px))`;
	};
	stickBase.addEventListener("pointerdown", (e) => {
		fbStickPointerId = e.pointerId;
		stickBase.setPointerCapture(e.pointerId);
		stickMove(e);
		e.preventDefault();
	});
	stickBase.addEventListener("pointermove", (e) => {
		if (fbStickPointerId !== e.pointerId) return;
		// 周HE: 窓外でマウスを離して pointerup を取りこぼした場合、
		// 戻ったあとの移動だけでスティックが追従し続けないよう、
		// ボタンが離れている移動はドラッグ終了として扱う(お絵かき・
		// 必殺なぞりの周GB修正と同系統。タッチは対象外)。
		if (e.pointerType === "mouse" && (e.buttons & 1) === 0) {
			stickEnd(e);
			return;
		}
		stickMove(e);
	});
	const stickEnd = (e) => {
		if (fbStickPointerId !== e.pointerId) return;
		fbStickPointerId = null;
		fbHeld.mx = 0;
		fbHeld.mz = 0;
		stickKnob.style.transform = "translate(-50%,-50%)";
	};
	stickBase.addEventListener("pointerup", stickEnd);
	stickBase.addEventListener("pointercancel", stickEnd);
	// 2026/12/26修正(周BR): 画面を離れている間に指を離すと pointerup を
	// 取りこぼし、戻ったあともスティックが倒れたままになっていた。
	const stickAway = () => {
		fbStickPointerId = null;
		fbHeld.mx = 0;
		fbHeld.mz = 0;
		stickKnob.style.transform = "translate(-50%,-50%)";
		fbClearPressed();
	};
	window.addEventListener("blur", stickAway);
	document.addEventListener("visibilitychange", () => {
		if (document.visibilityState === "hidden") stickAway();
	});
	// 右: ボタン群
	const buttons = fbEl("div", "position:absolute;right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));display:grid;grid-template-columns:repeat(3,64px);gap:8px;");
	const mkButton = (label, key, big = false) => {
		const btn = fbEl("button", `height:${big ? 72 : 58}px;border-radius:50%;border:2px solid #ffffffcc;background:#10344dbb;color:#fff;font-weight:800;font-size:14px;touch-action:none;cursor:pointer;`, label);
		btn.type = "button";
		btn.addEventListener("pointerdown", (e) => {
			fbPressed[key] = true;
			e.preventDefault();
		});
		buttons.appendChild(btn);
		return btn;
	};
	mkButton("回復", "heal");
	mkButton("とくぎ", "skill");
	mkButton("必殺", "ult");
	mkButton("回避", "dash");
	const attackBtn = mkButton("攻撃", "attack", true);
	attackBtn.style.background = "#c94f2ebb";
	mkButton("離脱", "leave");
	fbOverlay.appendChild(buttons);
	// 結果パネル(勝敗・離脱のあと)
	const result = fbEl("div", "position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:#10344d66;");
	const resultBox = fbEl("div", "background:#fffaf0;border:3px solid #10344d;border-radius:16px;padding:22px 30px;text-align:center;max-width:min(480px,88vw);color:#10344d;");
	const resultTitle = fbEl("div", "font-size:26px;font-weight:900;margin-bottom:8px;", "");
	const resultBody = fbEl("div", "font-size:16px;line-height:1.7;white-space:pre-line;margin-bottom:14px;", "");
	const resultBtn = fbEl("button", "padding:10px 34px;border-radius:999px;border:2px solid #10344d;background:#ffb84d;color:#10344d;font-weight:900;font-size:17px;cursor:pointer;", "船へ もどる");
	resultBtn.type = "button";
	resultBtn.addEventListener("click", () => endFieldBattle());
	resultBox.appendChild(resultTitle);
	resultBox.appendChild(resultBody);
	resultBox.appendChild(resultBtn);
	result.appendChild(resultBox);
	fbOverlay.appendChild(result);
	fbHud = {
		bossBar,
		message,
		hpBar,
		mpBar,
		ultBar,
		result,
		resultTitle,
		resultBody,
		attackBtn,
		stickKnob
	};
	document.body.appendChild(fbOverlay);
	// レンダラーは遅延生成し、終了時に破棄する
	fbRenderer = new THREE.WebGLRenderer({
		canvas,
		antialias: true,
		alpha: false
	});
	fbRenderer.setClearColor(0x9fd8ef, 1);
	fbRenderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
	if (typeof window.gameRuntime?.registerWebglContext === "function") {
		window.gameRuntime.registerWebglContext("フィールド戦闘", canvas);
	}
	canvas.addEventListener("webglcontextlost", (e) => {
		e.preventDefault();
		if (fbDisposing) return;
		if (typeof window.gameRuntime?.handleWebglContextLost === "function") {
			window.gameRuntime.handleWebglContextLost("フィールド戦闘");
		}
	});
}
function fbResize() {
	if (!fbRenderer || !fbOverlay) return;
	const w = fbOverlay.clientWidth || window.innerWidth;
	const h = fbOverlay.clientHeight || window.innerHeight;
	fbRenderer.setSize(w, h, false);
	if (fbCamera) {
		fbCamera.aspect = w / Math.max(1, h);
		fbCamera.updateProjectionMatrix();
	}
}
function fbGrantWinRewards() {
	const firstClear = !fieldBattleRecord.whaleCleared;
	const reward = fieldBattleWhaleReward(firstClear);
	fieldBattleRecord.whaleCleared = true;
	fieldBattleRecord.whaleWins += 1;
	if (reward.proof) fieldBattleRecord.whaleProof = true;
	const lines = [];
	if (typeof window.coins === "number") window.coins += reward.coins;
	lines.push(`${reward.coins}コインを 手に入れた！`);
	if (reward.furnitureKey && typeof window.grantDecorationItem === "function") {
		if (window.grantDecorationItem(reward.furnitureKey, 1)) {
			const def = typeof window.getDecorationItemDef === "function" ? window.getDecorationItemDef(reward.furnitureKey) : null;
			lines.push(`家具「${def ? def.label : reward.furnitureKey}」を 手に入れた！`);
		}
	}
	if (reward.proof) lines.push("「でかクジラの証」を 手に入れた！");
	if (typeof window.updateCurrencyUI === "function") window.updateCurrencyUI();
	if (typeof window.saveGame === "function") window.saveGame(false);
	return lines.join("\n");
}
function fbShowResult() {
	if (!fbState || fbResultShown) return;
	fbResultShown = true;
	let title = "";
	let body = "";
	if (fbState.phase === "win") {
		title = "でかクジラに 勝った！";
		body = fbRewardGranted ? "" : fbGrantWinRewards();
		fbRewardGranted = true;
	} else if (fbState.phase === "lose") {
		title = "力つきてしまった……";
		body = "でかクジラは 心配そうに 船まで運んでくれた。\nペナルティはないよ。また挑戦しよう！";
	} else {
		title = "戦いを やめた";
		body = "でかクジラは ゆっくりと 泳いでいった。";
	}
	if (fbHud.resultTitle) fbHud.resultTitle.textContent = title;
	if (fbHud.resultBody) fbHud.resultBody.textContent = body;
	if (fbHud.result) fbHud.result.style.display = "flex";
}
function fbHandleEvents(events) {
	for (const ev of events) {
		switch (ev.type) {
			case "telegraph":
				fbShowMessage(`でかクジラの「${ev.label}」が来る！ 赤い範囲から逃げて！`, 1600);
				break;
			case "bossAttackFire":
				// 2026/12/16 修正(モーション点検loop14): 突進は中心向き固定で
				// 予告方向とずれ得たため、イベントの向きで突っ込む。尾びれは
				// 発動の振りが無かったため、発動直後だけ大きく振る。
				if (ev.kind === "charge" && typeof ev.dirX === "number" && typeof ev.dirZ === "number") {
					fbLungeDir = {
						x: ev.dirX,
						z: ev.dirZ
					};
				}
				if (ev.kind === "tail") fbTailSwingUntil = (fbState ? fbState.time : 0) + .7;
				if (ev.label === "潮の柱" && fbSpoutMesh) {
					// 当たる場所(予告円の中心)に柱を出す。クジラの潮吹き口固定だと判定と見た目がずれる
					// 2026/12/16 修正(モーション点検loop14): 発動時点で telegraph は
					// null 化済みのため、読み直すと常に null で潮吹き口固定に戻っていた。
					// イベントに控えた発動座標(ev.x/ev.z)を使い、spoutWorld にも控える。
					const spoutWorld = typeof ev.x === "number" && typeof ev.z === "number" ? {
						x: ev.x,
						z: ev.z
					} : null;
					if (spoutWorld && fbWhaleMesh) {
						const sdx = spoutWorld.x - fbWhaleMesh.position.x;
						const sdz = spoutWorld.z - fbWhaleMesh.position.z;
						const sh = fbWhaleMesh.rotation.y;
						fbSpoutMesh.position.set(sdx * Math.cos(sh) - sdz * Math.sin(sh), .2 - fbWhaleMesh.position.y, sdx * Math.sin(sh) + sdz * Math.cos(sh));
					}
					fbSpoutMesh.visible = true;
					// クジラの移動・回転・上下動で柱が判定位置からずれないよう、発動位置を控えて毎フレーム合わせ直す
					fbSpoutMesh.userData = fbSpoutMesh.userData || {};
					fbSpoutMesh.userData.spoutWorld = spoutWorld;
					fbSpoutMesh.userData.spoutHideAt = (fbState ? fbState.time : 0) + .7;
					fbSpoutMesh.userData.spoutStartedAt = fbState ? fbState.time : 0;
				}
				break;
			case "weakpointBreak":
				// loop29: 満タンで回復量0のときも「HPも少し回復」と出ていた
				fbShowMessage((ev.amount || 0) > 0 ? `${ev.label}を 壊した！ でかクジラが怯んでいる！ HPも少し回復` : `${ev.label}を 壊した！ でかクジラが怯んでいる！`, 2600);
				break;
			case "weakpointRegen":
				fbShowMessage(`${ev.label}が 戻ってきた`, 1600);
				break;
			case "heroHurt":
				fbShowMessage(`${ev.label}を 受けた！ ${ev.amount}ダメージ`, 1600);
				break;
			case "dodged":
				fbShowMessage("回避した！", 900);
				break;
			case "heroHeal":
				fbShowMessage(`回復アイテムで ${ev.amount}回復した`, 1600);
				break;
			// loop33: 無効入力の理由表示(満タン/アイテム切れ/MP不足/ゲージ未満)
			case "heroHealInvalid":
			case "skillInvalid":
			case "ultInvalid":
				fbShowMessage(ev.label || "", 1200);
				break;
			case "ultFx":
				fbShowMessage("ひっさつ！", 1400);
				fbStartHeroAction(.45);
				break;
			// loop30: attackMiss/skillFx/dash/staggerEnd/bossHurt はイベントが
			// 発生しても表示側で捨てられ、空振り・技・回避・怯み終わり・被弾が無反応だった。
			case "attackMiss":
				fbShowMessage("とどかなかった！ 弱点に近づいて攻撃！", 900);
				fbStartHeroAction(.3);
				break;
			case "skillFx":
				fbStartHeroAction(.4);
				break;
			case "dash":
				fbStartHeroAction(.3);
				break;
			case "bossHurt":
				fbWhaleHurtUntil = (fbState ? fbState.time : 0) + .3;
				fbStartHeroAction(.3, true);
				break;
			case "staggerEnd":
				fbShowMessage("でかクジラが 立ち直った！", 1200);
				break;
			default: break;
		}
	}
}
function fbSyncHud() {
	if (!fbState) return;
	const h = fbState.hero;
	const b = fbState.boss;
	if (fbHud.bossBar) fbHud.bossBar.style.width = `${Math.max(0, b.hp / b.maxHp * 100)}%`;
	if (fbHud.hpBar) fbHud.hpBar.style.width = `${Math.max(0, h.hp / h.maxHp * 100)}%`;
	if (fbHud.mpBar) fbHud.mpBar.style.width = `${Math.max(0, h.mp / h.maxMp * 100)}%`;
	if (fbHud.ultBar) fbHud.ultBar.style.width = `${Math.min(100, h.ult)}%`;
	if (fbHud.message && fbState.time > fbMessageUntil && fbState.phase === "fight") {
		const wpText = fbState.weakpoints.map((wp) => `${wp.label}(${FB_ELEMENT_LABELS[wp.weakElement] || wp.weakElement})${wp.broken ? "破壊中" : ""}`).join("・");
		fbHud.message.textContent = `弱点 ${wpText}／回復残り${h.healItems}`;
	}
}
function fbSyncMeshes(now) {
	if (!fbState) return;
	const h = fbState.hero;
	const b = fbState.boss;
	if (fbHeroMesh) {
		// 2026/12/15 修正(モーション点検): 以前は移動中も待機中も同じ sin の上下動で、
		// 半分の時間だけ地面へ沈み、歩行も見えなかった。移動距離で位相を進め、
		// 止まると基準姿勢へ戻す。向きも瞬時に切り替えずなめらかに寄せる。
		const dtSec = fbHeroWalk.lastNow > 0 ? Math.min(.1, Math.max(0, (now - fbHeroWalk.lastNow) / 1e3)) : 0;
		fbHeroWalk.lastNow = now;
		const fbWalkWasInit = fbHeroWalk.init;
		if (!fbHeroWalk.init) {
			fbHeroWalk.x = h.x;
			fbHeroWalk.z = h.z;
			fbHeroWalk.init = true;
		}
		const moved = Math.hypot(h.x - fbHeroWalk.x, h.z - fbHeroWalk.z);
		fbHeroWalk.x = h.x;
		fbHeroWalk.z = h.z;
		fbHeroWalk.phase += moved * 2.6;
		const moving = moved > .001;
		// loop55: 経過0のフレームで歩行の振幅が目標へ二値で跳んでいた
		// (歩行の上下動が最大0.09消える)。初回だけ従来どおり即時にそろえる
		fbHeroWalk.amp += ((moving ? 1 : 0) - fbHeroWalk.amp) * (dtSec > 0 ? 1 - Math.exp(-9 * dtSec) : fbWalkWasInit ? 0 : 1);
		const idleBob = (.5 + .5 * Math.sin(now * .004)) * .02 * (1 - fbHeroWalk.amp);
		const walkBob = Math.abs(Math.sin(fbHeroWalk.phase)) * .09 * fbHeroWalk.amp;
		// loop30: 攻撃・技・必殺・ダッシュの跳ね(手足の無い形態でも破綻しない全体の動き)
		const heroActionEnv = fbState.phase === "fight" ? fieldBattleActionEnvelope(fbHeroActionUntil - fbState.time, fbHeroActionDur) : 0;
		fbHeroMesh.position.set(h.x, idleBob + walkBob + heroActionEnv * .16, h.z);
		fbHeroMesh.rotation.z = Math.sin(fbHeroWalk.phase) * .05 * fbHeroWalk.amp;
		const targetRotY = Math.atan2(h.faceX, h.faceZ);
		let diff = targetRotY - fbHeroMesh.rotation.y;
		while (diff > Math.PI) diff -= Math.PI * 2;
		while (diff < -Math.PI) diff += Math.PI * 2;
		fbHeroMesh.rotation.y += diff * (dtSec > 0 ? 1 - Math.exp(-14 * dtSec) : fbWalkWasInit ? 0 : 1);
		const hud = fbHeroMesh.userData || {};
		if (!hud.fbLimbBase) {
			hud.fbLimbBase = {
				armL: hud.armL ? hud.armL.rotation.x : 0,
				armR: hud.armR ? hud.armR.rotation.x : 0,
				legL: hud.legL ? hud.legL.rotation.x : 0,
				legR: hud.legR ? hud.legR.rotation.x : 0
			};
		}
		// 2026/12/16 修正(モーション点検loop11): 人間型主人公の素材idleクリップが
		// 誰にも進められず初期姿勢で凍結していた。共通表示全体(呼吸・まばたき等で
		// フィールド戦闘の姿勢を上書きする)は呼ばず、ミキサーだけ進める。
		// 手動の手足スイング(rotation.x)はこの後で上書きするので歩行の見え方は不変。
		// 歩行クリップへの切替はしない(手動スイングと二重になるため)。
		if (hud.blockyMixer && typeof window.updateBlockyHeroMixer === "function") {
			window.updateBlockyHeroMixer(fbHeroMesh, now);
		}
		const swing = Math.sin(fbHeroWalk.phase) * .55 * fbHeroWalk.amp;
		if (hud.armL) hud.armL.rotation.x = hud.fbLimbBase.armL + swing - heroActionEnv * .7;
		if (hud.armR) hud.armR.rotation.x = hud.fbLimbBase.armR - swing - heroActionEnv * .7;
		if (hud.legL) hud.legL.rotation.x = hud.fbLimbBase.legL - swing;
		if (hud.legR) hud.legR.rotation.x = hud.fbLimbBase.legR + swing;
		const hurt = fbState.phase === "fight" && fbState.time < h.hurtFlashUntil;
		fbHeroMesh.visible = !hurt || Math.floor(now / 90) % 2 === 0;
	}
	if (fbWhaleMesh) {
		// 突進・怯みは二値で跳ねていたため、山型の包絡と補間で出し入れする(判定・数値は不変)
		// 結果フェーズでは時計が止まるため、突進・尾びれの途中姿勢で凍らせない(loop15横展開)
		const lungeRemain = fbState.phase === "fight" ? b.lungeUntil - fbState.time : 0;
		const lungeP = lungeRemain > 0 ? Math.max(0, Math.min(1, 1 - lungeRemain / .7)) : 0;
		const lunge = lungeRemain > 0 ? Math.sin(lungeP * Math.PI) * 2.2 : 0;
		const wud = fbWhaleMesh.userData || (fbWhaleMesh.userData = {});
		const wdt = typeof wud._fbWhaleLastNow === "number" ? Math.min(.1, Math.max(0, (now - wud._fbWhaleLastNow) / 1e3)) : 0;
		wud._fbWhaleLastNow = now;
		const staggerTarget = b.mode === "stagger" ? 1 : 0;
		const staggerNow = typeof wud._fbStaggerAmt === "number" ? wud._fbStaggerAmt : staggerTarget;
		// loop55: 経過0のフレームで怯みの沈み込み(-0.7)が二値で跳んでいた
		const staggerAmt = staggerNow + (staggerTarget - staggerNow) * (wdt > 0 ? 1 - Math.exp(-6 * wdt) : 0);
		wud._fbStaggerAmt = staggerAmt;
		const staggerDip = -.7 * staggerAmt;
		const inwardX = fbLungeDir ? fbLungeDir.x : -Math.cos(b.angle);
		const inwardZ = fbLungeDir ? fbLungeDir.z : -Math.sin(b.angle);
		fbWhaleMesh.position.set(b.x + inwardX * lunge, Math.sin(now * .0016) * .35 + staggerDip, b.z + inwardZ * lunge);
		fbWhaleMesh.userData._fbOffset = {
			x: inwardX * lunge,
			y: Math.sin(now * .0016) * .35 + staggerDip,
			z: inwardZ * lunge
		};
		// loop30: 被弾で短く膨らむ(弱点の大きさとHPバーだけが変わっていた)
		const whaleHurtEnv = fbState.phase === "fight" ? fieldBattleActionEnvelope(fbWhaleHurtUntil - fbState.time, .3) : 0;
		fbWhaleMesh.scale.setScalar(1 + whaleHurtEnv * .045);
		fbWhaleMesh.rotation.y = b.heading;
		fbWhaleMesh.rotation.z = .16 * staggerAmt + Math.sin(now * .0012) * .04 * (1 - staggerAmt);
		if (fbSpoutMesh && fbSpoutMesh.visible && fbState.phase !== "fight") {
			// 2026/12/16 修正(モーション点検loop15): 結果フェーズでは戦闘内時計が
			// 止まるため、潮柱が消える時刻に届かず凍結して残っていた。
			fbSpoutMesh.visible = false;
		} else if (fbSpoutMesh && fbSpoutMesh.visible) {
			const sud = fbSpoutMesh.userData || {};
			if (typeof sud.spoutHideAt === "number" && fbState.time >= sud.spoutHideAt) fbSpoutMesh.visible = false;
			else {
				// 2026/12/16 修正(loop13 横展開): 伸び上がり・消え際の包絡線
				const startedAt = typeof sud.spoutStartedAt === "number" ? sud.spoutStartedAt : fbState.time;
				const spoutEnv = fieldBattleSpoutEnvelope(fbState.time - startedAt, .7);
				fbSpoutMesh.scale.set(spoutEnv.scale, Math.max(.05, spoutEnv.scale), spoutEnv.scale);
				fbSpoutMesh.traverse((o) => {
					if (o && o.material && typeof o.material.opacity === "number") o.material.opacity = .9 * spoutEnv.opacity;
				});
			}
			if (fbSpoutMesh.visible && sud.spoutWorld) {
				const sdx = sud.spoutWorld.x - fbWhaleMesh.position.x;
				const sdz = sud.spoutWorld.z - fbWhaleMesh.position.z;
				const sh = fbWhaleMesh.rotation.y;
				fbSpoutMesh.position.set(sdx * Math.cos(sh) - sdz * Math.sin(sh), .2 - fbWhaleMesh.position.y, sdx * Math.sin(sh) + sdz * Math.cos(sh));
			}
		}
		if (fbWhaleTail) {
			const tailSwingRemain = fbState.phase === "fight" ? fbTailSwingUntil - fbState.time : 0;
			const tailSwing = tailSwingRemain > 0 ? Math.sin(Math.max(0, Math.min(1, 1 - tailSwingRemain / .7)) * Math.PI) * .7 : 0;
			fbWhaleTail.rotation.y = Math.sin(now * .004) * .4 + tailSwing;
		}
	}
	for (const wp of fbState.weakpoints) {
		const holder = fbWeakpointMeshes[wp.id];
		if (!holder) continue;
		// 2026/12/16 修正(loop13): 再生の瞬間に最大サイズで突然現れ、壊れた瞬間に
		// 消えていた。再生直後は倍率・不透明度を0から育て、壊れた直後は
		// 縮んで消える包絡線を掛ける(HP・再生時刻・当たり判定・報酬は不変)。
		// 終了後は戦闘内時計が止まるため、包絡線の途中で凍らせず最終形にする
		const env = fieldBattleWeakpointEnvelope(wp, fbState.phase === "fight" ? fbState.time : 1e9);
		holder.visible = env.opacity > 0 && env.scale > 0;
		const wOff = fbWhaleMesh && fbWhaleMesh.userData._fbOffset || {
			x: 0,
			y: 0,
			z: 0
		};
		holder.position.set(wp.x + wOff.x, 2.7 + wOff.y + Math.sin(now * .005) * .18, wp.z + wOff.z);
		const scale = (.55 + .45 * (wp.hp / wp.maxHp)) * env.scale;
		holder.scale.setScalar(Math.max(1e-4, scale));
		if (holder.userData.orb && holder.userData.orb.material) {
			holder.userData.orb.material.opacity = env.opacity;
		}
		if (holder.userData.ring) {
			holder.userData.ring.rotation.x = now * .002;
			holder.userData.ring.rotation.y = now * .0016;
			if (holder.userData.ring.material) holder.userData.ring.material.opacity = .85 * env.opacity;
		}
	}
	fbSyncTelegraphMesh();
	if (fbCamera) {
		// 主人公を中心に少し引いた追従。クジラ側へ少し寄せて両方見える形にする
		const focusX = h.x * .72 + b.x * .28;
		const focusZ = h.z * .72 + b.z * .28;
		// スマホ横持ちなど横が狭い画面では引いて、クジラと予告が見切れないようにする
		const aspect = fbCamera.aspect || 1.7;
		const viewH = fbOverlay ? fbOverlay.clientHeight : 720;
		const pull = Math.min(1.75, Math.max(1, 1.55 / aspect, viewH < 500 ? 1.4 : 1));
		fbCamera.position.set(focusX, 17.5 * pull, focusZ + 13.5 * pull);
		fbCamera.lookAt(focusX, 0, focusZ - 1.5);
	}
}
/** main.ts の animate から、戦闘中だけ毎フレーム呼ばれる */
function updateFieldBattle(dt) {
	if (!fbState || !fbRenderer) return;
	const keys = window.keys || {};
	let mx = fbHeld.mx;
	let mz = fbHeld.mz;
	if (keys["a"] || keys["arrowleft"]) mx -= 1;
	if (keys["d"] || keys["arrowright"]) mx += 1;
	if (keys["w"] || keys["arrowup"]) mz -= 1;
	if (keys["s"] || keys["arrowdown"]) mz += 1;
	const input = {
		mx,
		mz,
		dash: fbPressed.dash,
		attack: fbPressed.attack,
		skill: fbPressed.skill,
		ult: fbPressed.ult,
		heal: fbPressed.heal,
		leave: fbPressed.leave
	};
	fbPressed.dash = fbPressed.attack = fbPressed.skill = false;
	fbPressed.ult = fbPressed.heal = fbPressed.leave = false;
	// ボタン系キーは消費して落とす(押しっぱなし連打と終了後の残留を防ぐ)
	[
		"j",
		"z",
		"k",
		"x",
		"l",
		"c",
		"h",
		"escape",
		"shift",
		" "
	].forEach((k) => {
		keys[k] = false;
	});
	const events = stepFieldBattle(fbState, input, Math.min(dt, .05));
	fbHandleEvents(events);
	fbVisualNowMs = fieldBattleVisualNowMs(fbVisualNowMs, dt);
	fbSyncMeshes(fbVisualNowMs);
	fbSyncHud();
	fbResize();
	fbRenderer.render(fbScene, fbCamera);
	if (fbState.phase !== "fight") fbShowResult();
}
function isFieldBattleActive() {
	return fbState !== null;
}
/** 試作の開始(クジラ遭遇の確認ダイアログとデバッグ用 window.startFieldBattleWhale から) */
function startFieldBattleWhale() {
	if (fbState) return false;
	if (typeof document === "undefined" || typeof THREE === "undefined") return false;
	if (typeof window.battleState !== "undefined" && window.battleState) return false;
	if (typeof window.dialogueOpen !== "undefined" && window.dialogueOpen) return false;
	const trainer = window.TRAINER || {};
	fbState = createFieldBattleState({
		heroMaxHp: Math.max(30, trainer.maxHp || 50),
		heroAtk: Math.max(3, trainer.atk || 9),
		heroMaxMp: Math.max(10, trainer.maxMp || 30),
		form: trainer.form || "human"
	});
	fbResultShown = false;
	fbVisualNowMs = 0;
	fbRewardGranted = false;
	fbDisposing = false;
	fbHeld.mx = 0;
	fbHeld.mz = 0;
	fbClearPressed();
	fbBuildOverlay();
	fbBuildScene();
	window.addEventListener("keydown", fbKeyDown);
	fbResize();
	fbSyncMeshes(fbVisualNowMs);
	fbSyncHud();
	fbRenderer.render(fbScene, fbCamera);
	window.fieldBattleActive = true;
	return true;
}
/** 終了して元の画面へ戻る。レンダラーとオーバーレイは破棄する */
function endFieldBattle() {
	if (!fbState && !fbOverlay) return;
	fbState = null;
	window.fieldBattleActive = false;
	window.removeEventListener("keydown", fbKeyDown);
	if (fbScene) {
		fbScene.traverse((obj) => {
			if (obj.geometry) obj.geometry.dispose();
			if (obj.material) {
				(Array.isArray(obj.material) ? obj.material : [obj.material]).forEach((m) => m.dispose());
			}
		});
	}
	fbScene = null;
	fbCamera = null;
	fbHeroMesh = null;
	fbWhaleMesh = null;
	fbWhaleTail = null;
	fbSpoutMesh = null;
	fbWeakpointMeshes = {};
	fbTelegraphMesh = null;
	fbTelegraphKind = "";
	if (fbRenderer) {
		const canvas = fbRenderer.domElement;
		fbDisposing = true;
		fbRenderer.dispose();
		if (typeof fbRenderer.forceContextLoss === "function") fbRenderer.forceContextLoss();
		if (typeof window.gameRuntime?.unregisterWebglContext === "function") {
			window.gameRuntime.unregisterWebglContext(canvas);
		}
		fbRenderer = null;
	}
	if (fbOverlay) {
		fbOverlay.remove();
		fbOverlay = null;
	}
	fbHud = {};
	fbHeld.mx = 0;
	fbHeld.mz = 0;
	fbClearPressed();
	fbStickPointerId = null;
}
// ---------------------------------------------------------
// クジラ遭遇からの入口(sailing.ts の航行更新から呼ばれる)
// ---------------------------------------------------------
let fbWhaleNearInside = false;
let fbWhaleConfirmCooldownUntil = 0;
let fbWhaleHintAt = 0;
function fieldBattleWhaleUpdate(whaleDist, areaId, blocked) {
	if (areaId !== 1 || blocked || fbState) return;
	const now = performance.now();
	if (whaleDist > 24) fbWhaleNearInside = false;
	if (whaleDist <= 15) {
		if (fbWhaleNearInside) return;
		fbWhaleNearInside = true;
		if (now < fbWhaleConfirmCooldownUntil) return;
		if (typeof window.confirmDialogOpen !== "undefined" && window.confirmDialogOpen) return;
		if (typeof window.dialogueOpen !== "undefined" && window.dialogueOpen) return;
		if (typeof window.openConfirmDialog !== "function") return;
		fbWhaleConfirmCooldownUntil = now + 2e4;
		const clearedLine = fieldBattleRecord.whaleCleared ? "\n勝ったことがある相手だよ。再戦の報酬はコインだけ。" : "\n初めて勝つと 家具と「でかクジラの証」がもらえるよ。";
		window.openConfirmDialog({
			id: "field-battle-whale",
			message: `でかクジラが こちらを見ている……！\n主人公ひとりで フィールド戦闘に 挑みますか？\n・弱点の光る玉をねらって攻撃、赤い予告は回避\n・負けてもペナルティなし。いつでも離脱できる${clearedLine}`,
			yesLabel: "挑む",
			noLabel: "やめる",
			initialFocus: "no",
			keyboardFollowsFocus: true,
			onYes: () => {
				startFieldBattleWhale();
			},
			onNo: () => {
				fbWhaleConfirmCooldownUntil = performance.now() + 2e4;
			}
		});
		return;
	}
	if (whaleDist <= 30 && now - fbWhaleHintAt > 12e3) {
		fbWhaleHintAt = now;
		if (typeof window.showToast === "function") {
			window.showToast("🐳 でかクジラに近づくと フィールド戦闘に挑めるよ");
		}
	}
}
if (typeof window !== "undefined") {
	window.startFieldBattleWhale = startFieldBattleWhale;
	window.endFieldBattle = endFieldBattle;
	window.updateFieldBattle = updateFieldBattle;
	window.isFieldBattleActive = isFieldBattleActive;
	window.fieldBattleWhaleUpdate = fieldBattleWhaleUpdate;
	window.getFieldBattleSaveState = getFieldBattleSaveState;
	window.restoreFieldBattleSaveState = restoreFieldBattleSaveState;
	window.getFieldBattleRecord = getFieldBattleRecord;
	// テスト・デバッグ用に純粋ロジックも公開する
	window.createFieldBattleState = createFieldBattleState;
	window.stepFieldBattle = stepFieldBattle;
	window.fieldBattleTelegraphHits = fieldBattleTelegraphHits;
	window.fieldBattleWhaleReward = fieldBattleWhaleReward;
	window.getFieldBattleState = () => fbState;
}
