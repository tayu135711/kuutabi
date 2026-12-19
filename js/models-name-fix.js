/** 足元オーラ輪を除いた外接箱を、モデル直下のローカル座標で返す */
function nameFixBox(g) {
	const fallback = {
		cx: 0,
		cy: .7,
		cz: 0,
		w: 1.1,
		h: 1.4,
		d: .8,
		front: .4,
		top: 1.4,
		bottom: 0,
		left: -.55,
		right: .55
	};
	try {
		if (!g || typeof THREE === "undefined") return fallback;
		// 2026/12/19 サイズ感点検: 素材ボスは実測寸法を優先する。bind pose 箱基準だと
		// ジンジャーブレッド将軍のアイシング・ボタンが体の後ろ(z=-2.6〜-5.1)へ浮いていた。
		const measured = g.userData && g.userData.measuredSize;
		if (measured) {
			return {
				cx: measured.centerX || 0,
				cy: measured.bottom + measured.height / 2,
				cz: 0,
				w: measured.width,
				h: measured.height,
				d: measured.depth,
				front: measured.depth / 2,
				top: measured.bottom + measured.height,
				bottom: measured.bottom,
				left: (measured.centerX || 0) - measured.width / 2,
				right: (measured.centerX || 0) + measured.width / 2
			};
		}
		g.updateMatrixWorld(true);
		const box = new THREE.Box3();
		let found = false;
		g.traverse((o) => {
			if (!o || !o.isMesh || !o.geometry) return;
			if (o.userData && (o.userData.isFootAuraRing || o.userData.nameFixProp)) return;
			if (o.name === "foot-aura-ring") return;
			const b = new THREE.Box3().setFromObject(o);
			if (!Number.isFinite(b.min.x + b.max.x + b.min.y + b.max.y)) return;
			// 骨変形前の巨大な bind pose 箱(クラーケン等)は信用しない
			if (b.max.x - b.min.x > 6 || b.max.y - b.min.y > 6 || b.max.z - b.min.z > 6) return;
			box.union(b);
			found = true;
		});
		if (!found || box.isEmpty()) return fallback;
		const sx = Math.abs(g.scale.x) > .01 ? g.scale.x : 1;
		const sy = Math.abs(g.scale.y) > .01 ? g.scale.y : 1;
		const sz = Math.abs(g.scale.z) > .01 ? g.scale.z : 1;
		const min = {
			x: box.min.x / sx,
			y: box.min.y / sy,
			z: box.min.z / sz
		};
		const max = {
			x: box.max.x / sx,
			y: box.max.y / sy,
			z: box.max.z / sz
		};
		const w = max.x - min.x, h = max.y - min.y, d = max.z - min.z;
		if (!(w > .05 && h > .05 && d > .01) || w > 4 || h > 4) return fallback;
		return {
			cx: (min.x + max.x) / 2,
			cy: (min.y + max.y) / 2,
			cz: (min.z + max.z) / 2,
			w,
			h,
			d,
			front: max.z,
			top: max.y,
			bottom: min.y,
			left: min.x,
			right: max.x
		};
	} catch (_e) {
		return fallback;
	}
}
function nameFixMat(color, opts = {}) {
	return new THREE.MeshStandardMaterial({
		color,
		flatShading: true,
		roughness: opts.roughness != null ? opts.roughness : .65,
		metalness: opts.metalness || 0,
		transparent: !!opts.transparent,
		opacity: opts.opacity != null ? opts.opacity : 1,
		emissive: opts.emissive || 0,
		emissiveIntensity: opts.emissiveIntensity || 0
	});
}
function nameFixAdd(g, kind, mesh, x, y, z, scale, rot) {
	mesh.position.set(x, y, z);
	if (scale) mesh.scale.set(scale[0], scale[1], scale[2]);
	if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
	mesh.userData.nameFixProp = kind;
	mesh.userData.skipCharacterPolish = true;
	g.add(mesh);
	return mesh;
}
const nfSphere = (g, kind, r, color, x, y, z, scale, opts) => nameFixAdd(g, kind, new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), nameFixMat(color, opts)), x, y, z, scale);
const nfBox = (g, kind, w, h, d, color, x, y, z, rot, opts) => nameFixAdd(g, kind, new THREE.Mesh(new THREE.BoxGeometry(w, h, d), nameFixMat(color, opts)), x, y, z, undefined, rot);
const nfCone = (g, kind, r, h, color, x, y, z, rot, scale, opts) => nameFixAdd(g, kind, new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), nameFixMat(color, opts)), x, y, z, scale, rot);
const nfCyl = (g, kind, rt, rb, h, color, x, y, z, rot, scale, opts) => nameFixAdd(g, kind, new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 14), nameFixMat(color, opts)), x, y, z, scale, rot);
const nfTorus = (g, kind, r, tube, color, x, y, z, rot, scale, opts, arc) => nameFixAdd(g, kind, new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 24, arc), nameFixMat(color, opts)), x, y, z, scale, rot);
/** 決定的な疑似乱数(撮影・テストで毎回同じ配置にする) */
function nameFixRand(seed) {
	let s = seed * 0x9e3779b1 >>> 0;
	return () => {
		s = s * 1664525 + 0x3c6ef35f >>> 0;
		return s / 4294967296;
	};
}
/** 斑点・粒を正面の表面へ散らす */
function nameFixSpots(g, b, kind, color, count, r, seed, yLo = .15, yHi = .9, opts) {
	const rand = nameFixRand(seed);
	for (let i = 0; i < count; i++) {
		const x = b.cx + (rand() * 2 - 1) * b.w * .36;
		const y = b.bottom + b.h * (yLo + rand() * (yHi - yLo));
		nfSphere(g, kind, r * (.7 + rand() * .7), color, x, y, b.front - r * .4, [
			1.15,
			.85,
			.4
		], opts);
	}
}
/**
* 材質色の調整。mul は RGB 倍率、lerpTo/lerpAmt は色への寄せ。
* 黒い目・ピンクの目・小さな飾り(ハイライト・頬・スプリンクル)は外す。
*/
function nameFixTint(g, mul, opts = {}) {
	const target = opts.lerpTo != null ? new THREE.Color(opts.lerpTo) : null;
	g.traverse((o) => {
		if (!o || !o.isMesh || !o.material) return;
		if (o.userData && (o.userData.isFootAuraRing || o.userData.nameFixProp)) return;
		if (o.name === "foot-aura-ring") return;
		// 小さなパーツ(目・ハイライト・頬)は色を変えない
		try {
			if (o.geometry && o.geometry.boundingSphere === null) o.geometry.computeBoundingSphere();
			const bs = o.geometry && o.geometry.boundingSphere;
			const sc = Math.max(Math.abs(o.scale.x), Math.abs(o.scale.y), Math.abs(o.scale.z));
			if (bs && bs.radius * sc < .055) return;
		} catch (_e) {}
		o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
		const mats = Array.isArray(o.material) ? o.material : [o.material];
		mats.forEach((m) => {
			if (!m.color) return;
			const c = m.color;
			const lum = .2126 * c.r + .7152 * c.g + .0722 * c.b;
			const sat = Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b);
			if (lum < .16 && sat < .09) return;
			// ダークモンブランのピンクの目(0xff5c8a)は絶対に変えない
			if (c.r > .75 && c.g > .2 && c.g < .55 && c.b > .35 && c.b < .7 && c.r > c.b + .25) return;
			c.setRGB(c.r * mul[0], c.g * mul[1], c.b * mul[2]);
			if (target && opts.lerpAmt) c.lerp(target, opts.lerpAmt);
			// 1を超えると getHex 等で色が化けるため上限で止める
			c.setRGB(Math.min(1, c.r), Math.min(1, c.g), Math.min(1, c.b));
			if (opts.emissive && m.emissive) {
				m.emissive = new THREE.Color(opts.emissive);
				m.emissiveIntensity = opts.emissiveIntensity || .25;
			}
			if (opts.metalness != null && typeof m.metalness === "number") m.metalness = Math.max(m.metalness, opts.metalness);
		});
	});
}
/* ---------- 共通の記号 ---------- */
/** 黄金系: 金色へ寄せて金冠と星のきらめき */
function nameFixGold(g, b, crown = true) {
	nameFixTint(g, [
		1.45,
		1.18,
		.5
	], {
		lerpTo: 0xf2c14e,
		lerpAmt: .38,
		metalness: .45,
		emissive: 6704392,
		emissiveIntensity: .35
	});
	if (crown) nameFixCrown(g, b, "goldCrown", 0xf7c948);
	const rand = nameFixRand(77);
	for (let i = 0; i < 5; i++) {
		const x = b.cx + (rand() * 2 - 1) * b.w * .55;
		const y = b.bottom + b.h * (.35 + rand() * .75);
		nfCone(g, "goldSparkle", .045, .16, 0xffe28a, x, y, b.front + .05, undefined, undefined, {
			emissive: 0xffc93c,
			emissiveIntensity: .9,
			metalness: .4
		});
	}
}
function nameFixCrown(g, b, kind, color, scale = 1) {
	const r = Math.min(b.w, b.h) * .2 * scale;
	const y = b.top + r * .05;
	nfCyl(g, kind, r, r * 1.08, r * .62, color, b.cx, y, b.cz, undefined, undefined, {
		metalness: .55,
		roughness: .3
	});
	for (let i = 0; i < 5; i++) {
		const a = i / 5 * Math.PI * 2;
		nfCone(g, kind, r * .3, r * .85, color, b.cx + Math.cos(a) * r * .82, y + r * .62, b.cz + Math.sin(a) * r * .82, undefined, undefined, {
			metalness: .55,
			roughness: .3
		});
	}
	nfSphere(g, kind, r * .3, 0xe83a5a, b.cx, y + r * .1, b.cz + r * 1.02, [
		1,
		1,
		.5
	], { roughness: .25 });
}
/** 深海系: 暗い深海色へ寄せて泡と発光の粒。
*  2026/12/19 明るさ調整: 暗すぎて体が沈む指摘を受け、倍率と発光を上げた
*  (深海の青寄りは維持。平均輝度は実測で確認)。 */
function nameFixDeepSea(g, b) {
	nameFixTint(g, [
		.55,
		.78,
		1.25
	], {
		lerpTo: 1194606,
		lerpAmt: .42,
		emissive: 1194606,
		emissiveIntensity: .55
	});
	const rand = nameFixRand(31);
	for (let i = 0; i < 7; i++) {
		const x = b.cx + (rand() * 2 - 1) * b.w * .55;
		const y = b.bottom + b.h * (.2 + rand() * .95);
		nfSphere(g, "deepBubble", .035 + rand() * .045, 0xbfe6ff, x, y, b.front + .04, undefined, {
			transparent: true,
			opacity: .55,
			roughness: .15,
			emissive: 2779824,
			emissiveIntensity: .7
		});
	}
	// 深海の発光粒(チョウチンアンコウの光のような青白い点)
	nameFixSpots(g, b, "deepGlow", 0x9fe8ff, 6, .03, 41, .2, .85, {
		emissive: 4901119,
		emissiveIntensity: 1.2,
		roughness: .2
	});
}
/** 炎: 周囲に炎の舌 */
function nameFixFlames(g, b, count = 7) {
	for (let i = 0; i < count; i++) {
		const t = count === 1 ? .5 : i / (count - 1);
		const x = b.left + b.w * (.06 + t * .88);
		const y = b.bottom + b.h * (.55 + Math.sin(t * Math.PI) * .5);
		nfCone(g, "flame", .09, .34, 0xff7a26, x, y, b.cz - b.d * .18, [
			0,
			0,
			(t - .5) * -.7
		], undefined, {
			emissive: 0xff5a00,
			emissiveIntensity: .95,
			roughness: .4
		});
		nfCone(g, "flameCore", .05, .22, 0xffd23c, x, y - .03, b.cz - b.d * .1, [
			0,
			0,
			(t - .5) * -.7
		], undefined, {
			emissive: 0xffb020,
			emissiveIntensity: 1.1,
			roughness: .4
		});
	}
}
/** 将軍の記号: 金の肩章+勲章。big は大将軍用の前立てと羽飾り */
function nameFixGeneral(g, b, big, shoulderFy = .72) {
	const sy = b.bottom + b.h * shoulderFy;
	[-1, 1].forEach((side) => {
		nfCyl(g, "generalEpaulette", .13, .15, .06, 0xf2c14e, b.cx + side * b.w * .46, sy, b.cz + b.d * .28, [
			0,
			0,
			side * .25
		], undefined, {
			metalness: .55,
			roughness: .3
		});
		for (let i = 0; i < 3; i++) {
			nfCone(g, "generalFringe", .03, .13, 0xe8a820, b.cx + side * (b.w * .46 + (i - 1) * .07), sy - .1, b.cz + b.d * .08, [
				Math.PI,
				0,
				0
			]);
		}
	});
	// 胸の勲章
	nfCyl(g, "generalMedal", .085, .085, .04, 0xf7c948, b.cx, b.bottom + b.h * .52, b.front + .02, [
		Math.PI / 2,
		0,
		0
	], undefined, {
		metalness: .6,
		roughness: .25
	});
	nfSphere(g, "generalMedal", .04, 0xc22a3a, b.cx, b.bottom + b.h * .52, b.front + .05, [
		1,
		1,
		.5
	]);
	if (big) {
		// 大将軍の前立て(金の三日月風の板)と赤い羽飾り
		nfTorus(g, "generalCrest", Math.min(b.w, b.h) * .33, .055, 0xf7c948, b.cx, b.top + b.h * .14, b.cz, undefined, undefined, {
			metalness: .6,
			roughness: .25
		}, Math.PI * 1.25);
		nfCone(g, "generalPlume", .09, .42, 0xc22a3a, b.cx, b.top + b.h * .16, b.cz - b.d * .12, [
			.35,
			0,
			0
		], [
			.7,
			1,
			.45
		]);
		nfBox(g, "generalTrim", b.w * .7, .07, .05, 0xf2c14e, b.cx, b.bottom + b.h * .3, b.front + .01, undefined, {
			metalness: .55,
			roughness: .3
		});
	}
}
/** 目覚め: 太陽の光+ぱっちり目+鉢巻 */
function nameFixAwake(g, b) {
	for (let i = 0; i < 7; i++) {
		const a = Math.PI * (.08 + i / 6 * .84);
		const r = Math.max(b.w, b.h) * .62;
		nfCone(g, "awakeRay", .055, .3, 0xffc93c, b.cx + Math.cos(a) * r, b.cy + Math.sin(a) * r * .85, b.cz - b.d * .3, [
			0,
			0,
			a - Math.PI / 2
		], undefined, {
			emissive: 0xffa500,
			emissiveIntensity: .8
		});
	}
	// ぱっちり開いた目(白目+黒目)。眠そうな元の目の上へ重ねる
	[-1, 1].forEach((side) => {
		const ex = b.cx + side * b.w * .17;
		const ey = b.bottom + b.h * .62;
		nfSphere(g, "awakeEye", .085, 0xffffff, ex, ey, b.front + .01, [
			1,
			1.15,
			.45
		], { roughness: .25 });
		nfSphere(g, "awakeEye", .042, 1710626, ex, ey, b.front + .055, [
			1,
			1.15,
			.5
		], { roughness: .25 });
	});
	nfBox(g, "awakeBand", b.w * .62, .1, .06, 0xe83a3a, b.cx, b.bottom + b.h * .9, b.front - b.d * .08, [
		0,
		0,
		.04
	]);
}
/** 湯気: 白いもくもく */
function nameFixSteam(g, b) {
	[
		[-.28, 0],
		[0, .16],
		[.28, .02]
	].forEach(([fx, fy]) => {
		for (let i = 0; i < 3; i++) {
			nfSphere(g, "steam", .09 + i * .025, 0xffffff, b.cx + fx * b.w + Math.sin(i * 1.6) * .05, b.top + .12 + fy + i * .17, b.cz, [
				1,
				.8,
				.8
			], {
				transparent: true,
				opacity: .72 - i * .16,
				roughness: 1
			});
		}
	});
}
/** 苺(大きめ): 赤い実+緑のへた */
function nameFixStrawberry(g, kind, x, y, z, s) {
	nfCone(g, kind, .17 * s, .36 * s, 0xe61c3c, x, y, z, [
		Math.PI,
		0,
		0
	], undefined, { roughness: .35 });
	nfSphere(g, kind, .165 * s, 0xf03050, x, y + .13 * s, z, [
		1,
		.75,
		1
	], { roughness: .35 });
	for (let i = 0; i < 5; i++) {
		const a = i / 5 * Math.PI * 2;
		nfCone(g, kind, .05 * s, .16 * s, 3119674, x + Math.cos(a) * .1 * s, y + .26 * s, z + Math.sin(a) * .1 * s, [
			Math.sin(a) * .9,
			0,
			-Math.cos(a) * .9
		]);
	}
	const rand = nameFixRand(9);
	for (let i = 0; i < 7; i++) {
		nfSphere(g, kind, .018 * s, 0xffe8b0, x + (rand() * 2 - 1) * .11 * s, y + (rand() * .3 - .12) * s, z + .14 * s, [
			1,
			1.4,
			.5
		]);
	}
}
const NAME_FIX_BY_IDX = {
	// チョコドロップ: しずくの尖り。ビターは濃く
	0: (g, b, ev) => {
		if (ev) nameFixTint(g, [
			.55,
			.46,
			.42
		], {
			lerpTo: 2757640,
			lerpAmt: .3
		});
		nfCone(g, "chocoDropTip", .13, .34, ev ? 2757640 : 4860951, b.cx + b.w * .18, b.top + .08, b.cz, [
			0,
			0,
			-.25
		], undefined, { roughness: .35 });
	},
	// ドーナツリング: 正面から輪(穴)が読める立ちドーナツ+アツアツは湯気
	2: (g, b, ev) => {
		const r = Math.max(b.w, b.h) * .23;
		const y = b.top + r * .72;
		nfTorus(g, "donutRingFront", r, r * .42, ev ? 0xf28a5a : 0xe8a0c0, b.cx, y, b.cz, undefined, undefined, { roughness: .5 });
		nfTorus(g, "donutRingFront", r * .98, r * .2, 0xfff0f6, b.cx, y + r * .16, b.cz + r * .18, undefined, undefined, { roughness: .45 });
		const cols = [
			0xffe45e,
			6215423,
			8115834,
			0xff6f91
		];
		for (let i = 0; i < 8; i++) {
			const a = i / 8 * Math.PI * 2 + .3;
			nfBox(g, "donutSprinkle", .09, .03, .03, cols[i % 4], b.cx + Math.cos(a) * r, y + Math.sin(a) * r, b.cz + r * .42, [
				0,
				0,
				a + .6
			]);
		}
		if (ev) nameFixSteam(g, {
			...b,
			top: y + r * 1.1
		});
	},
	// いちごタルト姫: 大きな苺と姫のティアラ。ダブルは苺2つ
	3: (g, b, ev) => {
		if (ev) {
			nameFixStrawberry(g, "tartBerry", b.cx - b.w * .24, b.top - .02, b.cz, 1.25);
			nameFixStrawberry(g, "tartBerry", b.cx + b.w * .24, b.top - .02, b.cz, 1.25);
		} else {
			nameFixStrawberry(g, "tartBerry", b.cx, b.top + .02, b.cz, 1.45);
		}
		nfTorus(g, "tartTiara", Math.min(b.w, b.h) * .2, .035, 0xf7c948, b.cx, b.top - b.h * .2, b.front - b.d * .08, [
			.25,
			0,
			0
		], undefined, {
			metalness: .6,
			roughness: .25
		}, Math.PI);
		nfSphere(g, "tartTiara", .05, 0xff5c8a, b.cx, b.top - b.h * .02, b.front - b.d * .06, [
			1,
			1.3,
			.6
		]);
	},
	// 抹茶ロール: 渦を強く。特濃は濃い緑
	4: (g, b, ev) => {
		if (ev) nameFixTint(g, [
			.5,
			.78,
			.5
		], {
			lerpTo: 1985058,
			lerpAmt: .35
		});
		const z = b.front - b.d * .22;
		const cy = b.bottom + b.h * .52;
		[
			[.36, ev ? 1985058 : 3103272],
			[.27, 0xfff6e0],
			[.18, ev ? 1985058 : 3829298],
			[.09, 0xfff6e0]
		].forEach(([fr, col]) => {
			nfTorus(g, "matchaSwirl", Math.min(b.w, b.h) * fr, .038, col, b.cx, cy, z);
		});
	},
	// たい焼き忍者: 鉢巻。特上は金の鉢巻+星
	7: (g, b, ev) => {
		const hx = b.cx + b.w * .27;
		const hy = b.bottom + b.h * .72;
		nfTorus(g, "taiyakiHachimaki", b.h * .42, .08, ev ? 0xf2c14e : 0xc22a3a, hx, b.cy, b.cz, [
			0,
			Math.PI / 2,
			0
		], [
			.68,
			1,
			1
		], ev ? {
			metalness: .5,
			roughness: .35
		} : undefined);
		nfCyl(g, "taiyakiHachimaki", .09, .09, .04, 0xffffff, hx, b.top - b.h * .12, b.front - b.d * .18, [
			Math.PI / 2,
			0,
			0
		]);
		nfSphere(g, "taiyakiHachimaki", .045, ev ? 0xf2c14e : 0xc22a3a, hx, b.top - b.h * .12, b.front - b.d * .14, [
			1,
			1,
			.5
		]);
		// 結び目の垂れ
		[-.06, .08].forEach((dx, i) => {
			nfBox(g, "taiyakiHachimaki", .09, .34, .03, ev ? 0xf2c14e : 0xc22a3a, hx + b.w * .3 + dx, hy - .12, b.cz - b.d * .1, [
				0,
				0,
				i === 0 ? .35 : -.2
			]);
		});
		if (ev) nfCone(g, "taiyakiStar", .07, .2, 0xffe28a, hx, b.top + .22, b.cz, undefined, undefined, {
			emissive: 0xffc93c,
			emissiveIntensity: .8,
			metalness: .5
		});
	},
	// 羊羹将軍 / 大将軍羊羹
	9: (g, b, ev) => {
		nameFixGeneral(g, b, ev);
		if (ev) nameFixTint(g, [
			1.1,
			.95,
			1
		]);
	},
	// いちごスライム: 完熟は濃い赤
	10: (g, b, ev) => {
		if (!ev) return;
		nameFixTint(g, [
			1.12,
			.52,
			.58
		], {
			lerpTo: 0xb01030,
			lerpAmt: .3,
			emissive: 5570576,
			emissiveIntensity: .3
		});
		nameFixSpots(g, b, "ripeSeed", 0xffe8b0, 8, .025, 13, .25, .8);
	},
	// パイナップル鎧武者: 黄金武者は金色
	11: (g, b, ev) => {
		if (ev) nameFixGold(g, b);
	},
	// ぶどう妖精トリオ / マスカット: 羽と杖
	12: (g, b, ev) => {
		[-1, 1].forEach((side) => {
			for (let i = 0; i < 3; i++) {
				nfSphere(g, "grapeWing", .2 - i * .035, ev ? 0xd8f4c8 : 0xe6dcff, b.cx + side * (b.w * .52 + i * .09), b.bottom + b.h * (.78 - i * .16), b.cz - b.d * .32, [
					1.5,
					.55,
					.22
				], {
					transparent: true,
					opacity: .85,
					roughness: .3,
					emissive: ev ? 3829290 : 4860538,
					emissiveIntensity: .35
				});
			}
		});
		// 星の杖
		nfCyl(g, "grapeWand", .025, .025, .55, 9067054, b.right + .08, b.bottom + b.h * .55, b.front - .05, [
			0,
			0,
			-.35
		]);
		nfCone(g, "grapeWand", .09, .26, 0xffe28a, b.right + .18, b.bottom + b.h * .55 + .32, b.front - .05, undefined, undefined, {
			emissive: 0xffc93c,
			emissiveIntensity: .9
		});
	},
	// マスクメロン将軍 / 大将軍
	13: (g, b, ev) => nameFixGeneral(g, b, ev),
	// カニマン: ビッグクローは大きな爪
	14: (g, b, ev) => {
		if (!ev) return;
		[-1, 1].forEach((side) => {
			nfSphere(g, "bigClaw", .24, 0xd94a2a, b.cx + side * b.w * .58, b.bottom + b.h * .62, b.cz + b.d * .1, [
				1,
				1.25,
				.8
			]);
			nfCone(g, "bigClaw", .13, .34, 0xe85a35, b.cx + side * b.w * .66, b.bottom + b.h * .85, b.cz + b.d * .1, [
				0,
				0,
				side * -.5
			]);
		});
	},
	// ケガ二マン: 包帯を正面へ。大将軍は将軍の記号
	15: (g, b, ev) => {
		const y = b.bottom + b.h * .55;
		nfBox(g, "keganiBandage", b.w * .4, .12, .05, 0xfff6e8, b.cx, y, b.front + .01, [
			0,
			0,
			.28
		]);
		nfBox(g, "keganiBandage", b.w * .4, .12, .05, 0xf2e4cc, b.cx, y, b.front + .02, [
			0,
			0,
			-.28
		]);
		nfBox(g, "keganiBandage", .16, .05, .03, 0xc22a3a, b.cx, y, b.front + .06);
		nfBox(g, "keganiBandage", .05, .16, .03, 0xc22a3a, b.cx, y, b.front + .06);
		if (ev) nameFixGeneral(g, b, true);
	},
	// 海の精霊: 深海の精霊は深海色
	17: (g, b, ev) => {
		if (ev) nameFixDeepSea(g, b);
	},
	// たこやきボンバー: 特製は金の帯と星の串
	19: (g, b, ev) => {
		if (!ev) return;
		nfBox(g, "takoyakiTokusei", b.w * .92, .12, .05, 0xf2c14e, b.cx, b.bottom + b.h * .32, b.front + .01, undefined, {
			metalness: .55,
			roughness: .3
		});
		[-.25, .25].forEach((fx) => {
			nfCyl(g, "takoyakiTokusei", .02, .02, .5, 0xd9a05b, b.cx + fx * b.w, b.top + .18, b.cz, [
				0,
				0,
				fx * .8
			]);
			nfCone(g, "takoyakiTokusei", .07, .2, 0xffe28a, b.cx + fx * b.w * 1.25, b.top + .48, b.cz, undefined, undefined, {
				emissive: 0xffc93c,
				emissiveIntensity: .85,
				metalness: .5
			});
		});
	},
	// まぐろ一太刀: 本まぐろは霜降り
	20: (g, b, ev) => {
		if (!ev) return;
		nameFixTint(g, [
			1.05,
			.72,
			.78
		], {
			lerpTo: 0x9a1830,
			lerpAmt: .22
		});
		for (let i = 0; i < 5; i++) {
			nfBox(g, "maguroMarbling", b.w * .34, .035, .03, 0xfff0f2, b.cx, b.bottom + b.h * (.28 + i * .15), b.front + .01, [
				0,
				0,
				.5
			]);
		}
	},
	// えびフライ兵士: 尾を大きく
	21: (g, b, ev) => {
		const s = ev ? 1.35 : 1;
		for (let i = -1; i <= 1; i++) {
			nfCone(g, "ebiTail", .13 * s, .44 * s, 0xe85a35, b.right + .1 * s, b.bottom + b.h * .55 + i * .14 * s, b.cz, [
				0,
				0,
				-Math.PI / 2 + i * .55
			], [
				1,
				1,
				.45
			]);
		}
		nfSphere(g, "ebiTail", .12 * s, 0xf2784a, b.right - .02, b.bottom + b.h * .55, b.cz, [
			1,
			1,
			.7
		]);
	},
	// うに大王: 深海は深海色+王冠
	23: (g, b, ev) => {
		if (ev) {
			nameFixDeepSea(g, b);
			nameFixCrown(g, b, "uniCrown", 0xf7c948, .85);
		}
	},
	// ハンバーグ小僧: チーズインはチーズのとろけ
	24: (g, b, ev) => {
		if (!ev) return;
		nfBox(g, "cheeseIn", b.w * .78, .09, .06, 0xffc93c, b.cx, b.bottom + b.h * .56, b.front - b.d * .12, [
			.15,
			0,
			.03
		], {
			roughness: .4,
			emissive: 6704392,
			emissiveIntensity: .3
		});
		const rand = nameFixRand(24);
		for (let i = 0; i < 6; i++) {
			const x = b.cx + (rand() * 2 - 1) * b.w * .34;
			const len = .16 + rand() * .22;
			nfCone(g, "cheeseIn", .055, len, 0xffd23c, x, b.bottom + b.h * .56 - len / 2, b.front + .01, [
				Math.PI,
				0,
				0
			], undefined, { roughness: .4 });
		}
		// 上に溶けたチーズの山
		nfSphere(g, "cheeseIn", Math.min(b.w, b.h) * .3, 0xffc93c, b.cx, b.bottom + b.h * .62, b.cz, [
			1.25,
			.42,
			1.1
		], { roughness: .4 });
	},
	// ぎょうざ忍者: ひだを強く
	25: (g, b, ev) => {
		const n = 7;
		for (let i = 0; i < n; i++) {
			const t = i / (n - 1);
			const x = b.left + b.w * (.1 + t * .8);
			const y = b.bottom + b.h * (ev ? .66 : .97) - Math.abs(t - .5) * b.h * .3;
			nfSphere(g, "gyozaPleat", .085, i % 2 ? 0xf7e3bc : 0xe8c890, x, y, b.cz + b.d * .12, [
				.75,
				1.15,
				.9
			], { roughness: .55 });
		}
	},
	// ニワトリ番長: 骨付き進化形に骨(GLB版に既にある場合は足さない)
	26: (g, b, ev) => {
		if (!ev) return;
		let hasBone = false;
		g.traverse((o) => {
			if (o.userData && o.userData.banchoProp === "bone") hasBone = true;
		});
		if (hasBone) return;
		const bx = b.right + .06, by = b.bottom + b.h * .72;
		nfCyl(g, "chickenBone", .04, .04, .42, 0xf7f1de, bx, by, b.cz + b.d * .15, [
			0,
			0,
			-.7
		]);
		[[-.15, .15], [.15, -.15]].forEach(([dx, dy]) => {
			[-.05, .05].forEach((off) => {
				nfSphere(g, "chickenBone", .065, 0xf7f1de, bx + dx + off, by + dy, b.cz + b.d * .15);
			});
		});
	},
	// 溶岩ステーキ王: 灼熱は炎と溶岩のひび
	29: (g, b, ev) => {
		if (!ev) return;
		nameFixTint(g, [
			1.3,
			.72,
			.6
		], {
			lerpTo: 9053192,
			lerpAmt: .3,
			emissive: 6691328,
			emissiveIntensity: .45
		});
		nameFixFlames(g, b, 8);
		for (let i = 0; i < 4; i++) {
			nfBox(g, "lavaCrack", b.w * (.3 + i * .08), .04, .03, 0xff8a26, b.cx + (i - 1.5) * b.w * .14, b.bottom + b.h * (.3 + i * .14), b.front + .01, [
				0,
				0,
				i % 2 ? .5 : -.4
			], {
				emissive: 0xff5a00,
				emissiveIntensity: 1.2
			});
		}
	},
	// メロンパンぼうや: 格子模様
	31: (g, b) => {
		const z = b.front - b.d * .38;
		for (let i = -2; i <= 2; i++) {
			const len = b.h * (.66 - Math.abs(i) * .11);
			nfBox(g, "melonpanLattice", .035, len, .035, 0xc99858, b.cx + i * b.w * .14, b.cy + b.h * .04, z, [
				0,
				0,
				.6
			]);
			nfBox(g, "melonpanLattice", .035, len, .035, 0xc99858, b.cx + i * b.w * .14, b.cy + b.h * .04, z, [
				0,
				0,
				-.6
			]);
		}
	},
	// あんぱん地蔵: 胡麻と光背
	32: (g, b, ev) => {
		nfTorus(g, "anpanHalo", Math.min(b.w, b.h) * (ev ? .42 : .38), .045, 0xf7d774, b.cx, b.top - b.h * .08, b.cz - b.d * .45, undefined, undefined, {
			emissive: 0xcc9922,
			emissiveIntensity: .55,
			metalness: .4
		});
		nameFixSpots(g, b, "anpanSesame", 0xfff2d8, 9, .028, 32, .55, .95);
	},
	// プレッツェルの騎士: 盾と剣。岩塩は塩粒
	34: (g, b, ev) => {
		// 盾(左前)
		const sx = b.left - .05, sy = b.bottom + b.h * .48;
		nfCyl(g, "pretzelShield", .3, .3, .07, ev ? 0xf2c14e : 9083568, sx, sy, b.front - .08, [
			Math.PI / 2,
			0,
			0
		], [
			.85,
			1,
			1.15
		], {
			metalness: .6,
			roughness: .3
		});
		nfSphere(g, "pretzelShield", .11, ev ? 0xffffff : 0xc22a3a, sx, sy, b.front - .02, [
			1,
			1,
			.45
		], {
			metalness: .4,
			roughness: .3
		});
		nfBox(g, "pretzelShield", .07, .44, .03, 0xf7f2e8, sx, sy, b.front - .01);
		nfBox(g, "pretzelShield", .36, .07, .03, 0xf7f2e8, sx, sy + .06, b.front - .01);
		// 剣(右前)
		const kx = b.right + .12;
		nfBox(g, "pretzelSword", .09, .62, .035, 0xd8e2ee, kx, b.bottom + b.h * .72, b.front - .1, [
			0,
			0,
			-.28
		], {
			metalness: .75,
			roughness: .22
		});
		nfCone(g, "pretzelSword", .065, .2, 0xd8e2ee, kx + .1, b.bottom + b.h * .72 + .4, b.front - .1, [
			0,
			0,
			-.28
		], [
			1,
			1,
			.4
		], {
			metalness: .75,
			roughness: .22
		});
		nfBox(g, "pretzelSword", .3, .06, .06, 0xf2c14e, kx - .09, b.bottom + b.h * .72 - .32, b.front - .1, [
			0,
			0,
			-.28
		], {
			metalness: .6,
			roughness: .3
		});
		nfCyl(g, "pretzelSword", .04, .04, .22, 7027231, kx - .14, b.bottom + b.h * .72 - .45, b.front - .1, [
			0,
			0,
			-.28
		]);
		if (ev) {
			// 岩塩の粒(白い結晶)
			const rand = nameFixRand(34);
			for (let i = 0; i < 14; i++) {
				const x = b.cx + (rand() * 2 - 1) * b.w * .4;
				const y = b.bottom + b.h * (.2 + rand() * .7);
				nameFixAdd(g, "pretzelSalt", new THREE.Mesh(new THREE.OctahedronGeometry(.04 + rand() * .03), nameFixMat(0xffffff, { roughness: .25 })), x, y, b.front + .01, undefined, [
					rand() * 3,
					rand() * 3,
					0
				]);
			}
		}
	},
	// 大あくびフランスパン将軍: 目覚めは目覚めた表情
	35: (g, b, ev) => {
		if (ev) nameFixAwake(g, b);
	},
	// カニ衛兵隊長: 精鋭は金の山形と星
	36: (g, b, ev) => {
		if (ev) nameFixElite(g, b);
	},
	37: (g, b, ev) => {
		if (ev) nameFixElite(g, b);
	},
	38: (g, b, ev) => {
		if (ev) nameFixElite(g, b);
	},
	// カニロード: 真紅は赤く
	39: (g, b, ev) => {
		if (!ev) return;
		nameFixTint(g, [
			1.5,
			.55,
			.6
		], {
			lerpTo: 0xc21030,
			lerpAmt: .42,
			emissive: 5570576,
			emissiveIntensity: .35
		});
	},
	// おにぎりロード: 黄金は金色
	40: (g, b, ev) => {
		if (ev) nameFixGold(g, b);
	},
	// マロンライダー: 黄金は金色
	41: (g, b, ev) => {
		if (ev) nameFixGold(g, b);
	},
	// ダークモンブラン: 真夜中はより暗く+星と月(目はピンクのまま)
	42: (g, b, ev) => {
		if (!ev) return;
		// 2026/12/19 明るさ調整: 真夜中らしさは残しつつ体が沈まない明るさへ
		nameFixTint(g, [
			.62,
			.64,
			.9
		], {
			lerpTo: 1314862,
			lerpAmt: .3,
			emissive: 1314872,
			emissiveIntensity: .55
		});
		nfTorus(g, "midnightMoon", .17, .055, 0xffe9a8, b.right + .05, b.top + .18, b.cz, [
			0,
			0,
			.7
		], undefined, {
			emissive: 0xccaa33,
			emissiveIntensity: .7
		}, Math.PI * 1.35);
		const rand = nameFixRand(42);
		for (let i = 0; i < 7; i++) {
			nfCone(g, "midnightStar", .04, .15, 0xfff2c8, b.cx + (rand() * 2 - 1) * b.w * .6, b.bottom + b.h * (.45 + rand() * .7), b.cz - b.d * .2, undefined, undefined, {
				emissive: 0xffd774,
				emissiveIntensity: 1
			});
		}
	},
	// いちごかき氷の精: 器と氷の山とシロップ
	43: (g, b) => {
		// 器(下部を包むガラスの器)
		nfCyl(g, "kakigoriBowl", b.w * .52, b.w * .3, b.h * .34, 0x9fd8f2, b.cx, b.bottom + b.h * .17, b.cz, undefined, undefined, {
			transparent: true,
			opacity: .75,
			roughness: .2
		});
		nfTorus(g, "kakigoriBowl", b.w * .52, .04, 0xe8f6ff, b.cx, b.bottom + b.h * .34, b.cz, [
			Math.PI / 2,
			0,
			0
		], undefined, { roughness: .25 });
		nfCyl(g, "kakigoriBowl", b.w * .3, b.w * .34, .07, 6994141, b.cx, b.bottom + .035, b.cz);
		// 氷の山(白い削り氷の盛り)
		nfSphere(g, "kakigoriIce", b.w * .42, 0xffffff, b.cx, b.top - b.h * .1, b.cz, [
			1,
			.72,
			1
		], { roughness: .9 });
		nfSphere(g, "kakigoriIce", b.w * .3, 0xfff6fa, b.cx, b.top + b.h * .08, b.cz, [
			1,
			.8,
			1
		], { roughness: .9 });
		// いちごシロップの垂れ
		nfSphere(g, "kakigoriSyrup", b.w * .32, 0xf03060, b.cx, b.top + b.h * .1, b.cz, [
			1,
			.5,
			1
		], { roughness: .35 });
		const rand = nameFixRand(43);
		for (let i = 0; i < 6; i++) {
			const a = i / 6 * Math.PI * 2 + rand() * .4;
			const len = .18 + rand() * .2;
			nfCone(g, "kakigoriSyrup", .06, len, 0xf03060, b.cx + Math.cos(a) * b.w * .36, b.top - len / 2, b.cz + Math.sin(a) * b.w * .36, [
				Math.PI,
				0,
				0
			], undefined, { roughness: .35 });
		}
		nameFixStrawberry(g, "kakigoriBerry", b.cx + b.w * .2, b.top + b.h * .22, b.cz, .8);
		// スプーン
		nfCyl(g, "kakigoriSpoon", .025, .025, .55, 0xd8e2ee, b.right + .05, b.top - .05, b.cz + b.d * .15, [
			0,
			0,
			-.5
		], undefined, {
			metalness: .7,
			roughness: .25
		});
		nfSphere(g, "kakigoriSpoon", .09, 0xd8e2ee, b.right + .19, b.top + .2, b.cz + b.d * .15, [
			1,
			1.3,
			.35
		], {
			metalness: .7,
			roughness: .25
		});
	},
	// ソフトクリーム(改名担当が「精」にする): 溶けかけ表現だけ任意で追加
	44: (g, b) => {
		const rand = nameFixRand(44);
		for (let i = 0; i < 5; i++) {
			const a = i / 5 * Math.PI * 2 + .5;
			const len = .16 + rand() * .18;
			nfCone(g, "softMelt", .055, len, 0xfff6e8, b.cx + Math.cos(a) * b.w * .34, b.bottom + b.h * .62 - len / 2, b.cz + Math.sin(a) * b.w * .34, [
				Math.PI,
				0,
				0
			], undefined, { roughness: .45 });
		}
		nfCyl(g, "softMelt", b.w * .42, b.w * .48, .045, 0xfff1d6, b.cx, b.bottom + .025, b.cz, undefined, undefined, { roughness: .4 });
	},
	// 干し柿ゴーレム: しわと白い粉
	46: (g, b) => {
		for (let i = 0; i < 4; i++) {
			nfTorus(g, "hoshigakiWrinkle", b.w * (.3 - i * .035), .028, 9062938, b.cx, b.bottom + b.h * (.32 + i * .16), b.front - b.d * .14, [
				.25,
				0,
				0
			], [
				1,
				.55,
				.6
			]);
		}
		nameFixSpots(g, b, "hoshigakiPowder", 0xfff6e8, 12, .04, 46, .2, .9, { roughness: 1 });
	},
	// するめん: 平たく乾いた色
	47: (g, b) => {
		g.scale.z *= .55;
		g.scale.x *= 1.12;
		nameFixTint(g, [
			1.05,
			.88,
			.72
		], {
			lerpTo: 0xc8a878,
			lerpAmt: .35
		});
		for (let i = 0; i < 4; i++) {
			nfBox(g, "surumenStripe", b.w * .55, .035, .03, 0xa87a4e, b.cx, b.bottom + b.h * (.3 + i * .15), b.front * .55 + .02, [
				0,
				0,
				i % 2 ? .12 : -.12
			]);
		}
	},
	// 高野豆腐将軍: 将軍の記号
	48: (g, b) => nameFixGeneral(g, b, false),
	// 杏仁豆腐の精: 器と杏仁の粒
	49: (g, b) => {
		nfCyl(g, "anninBowl", b.w * .63, b.w * .38, b.h * .38, 8042712, b.cx, b.bottom + b.h * .19, b.cz, undefined, undefined, { roughness: .35 });
		nfTorus(g, "anninBowl", b.w * .63, .045, 0xe8f6ff, b.cx, b.bottom + b.h * .38, b.cz, [
			Math.PI / 2,
			0,
			0
		]);
		nfCyl(g, "anninBowl", b.w * .32, b.w * .36, .07, 5937340, b.cx, b.bottom + .035, b.cz);
		// 杏仁の粒(上の面に)
		const rand = nameFixRand(49);
		for (let i = 0; i < 6; i++) {
			nfSphere(g, "anninGrain", .09, 0xf2e0c0, b.cx + (rand() * 2 - 1) * b.w * .3, b.top + .02, b.cz + (rand() * 2 - 1) * b.d * .25, [
				1.5,
				.55,
				.9
			], { roughness: .5 });
		}
		// クコの実
		nfSphere(g, "anninGrain", .06, 0xe83a3a, b.cx, b.top + .06, b.cz, [
			1,
			1.35,
			1
		], { roughness: .35 });
	},
	// 小籠包ボム: 導火線と火花
	50: (g, b) => {
		// ひだの寄せ目
		for (let i = 0; i < 6; i++) {
			const a = i / 6 * Math.PI * 2;
			nfSphere(g, "xiaolongbaoPleat", .07, 0xf7e8cc, b.cx + Math.cos(a) * b.w * .16, b.top - .03, b.cz + Math.sin(a) * b.w * .16, [
				1,
				.8,
				1
			]);
		}
		// 導火線(曲がった紐)
		const pts = [
			[
				b.cx,
				b.top + .02,
				b.cz
			],
			[
				b.cx + .08,
				b.top + .18,
				b.cz
			],
			[
				b.cx + .2,
				b.top + .3,
				b.cz
			],
			[
				b.cx + .34,
				b.top + .34,
				b.cz
			]
		];
		for (let i = 0; i < pts.length - 1; i++) {
			const [x1, y1, z1] = pts[i], [x2, y2, z2] = pts[i + 1];
			const len = Math.hypot(x2 - x1, y2 - y1);
			nfCyl(g, "xiaolongbaoFuse", .028, .028, len, 9071162, (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2, [
				0,
				0,
				Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2
			]);
		}
		// 火花
		const [fx, fy, fz] = pts[pts.length - 1];
		nfSphere(g, "xiaolongbaoSpark", .07, 0xffd23c, fx + .05, fy + .04, fz, undefined, {
			emissive: 0xffa500,
			emissiveIntensity: 1.4,
			roughness: .3
		});
		for (let i = 0; i < 5; i++) {
			const a = i / 5 * Math.PI * 2;
			nfCone(g, "xiaolongbaoSpark", .03, .16, 0xff8a26, fx + .05 + Math.cos(a) * .11, fy + .04 + Math.sin(a) * .11, fz, [
				0,
				0,
				a - Math.PI / 2
			], undefined, {
				emissive: 0xff5a00,
				emissiveIntensity: 1.2
			});
		}
	},
	// 麹の精: 米粒の集まり
	55: (g, b) => {
		const rand = nameFixRand(55);
		for (let i = 0; i < 26; i++) {
			const a = rand() * Math.PI * 2;
			const yy = .2 + rand() * .72;
			const rr = b.w * .42 * Math.sin(Math.PI * Math.min(1, yy + .15));
			nfSphere(g, "kojiGrain", .055, i % 3 ? 0xfffaf0 : 0xf2e8cc, b.cx + Math.cos(a) * rr, b.bottom + b.h * yy, b.cz + Math.sin(a) * rr * .85, [
				1.7,
				.75,
				.9
			], { roughness: .85 });
		}
	},
	// カビパン海賊: 眼帯
	56: (g, b) => {
		const ex = b.cx + b.w * .19, ey = b.bottom + b.h * .6;
		nfCyl(g, "pirateEyepatch", b.w * .13, b.w * .13, .05, 1710626, ex, ey, b.front + .02, [
			Math.PI / 2,
			0,
			0
		], undefined, { roughness: .6 });
		nfBox(g, "pirateEyepatch", b.w * .88, .055, .04, 1710626, b.cx, ey + b.h * .1, b.front - b.d * .05, [
			0,
			0,
			.42
		]);
		nfSphere(g, "pirateEyepatch", .04, 0xffffff, ex, ey, b.front + .055, [
			1,
			1,
			.5
		]);
	},
	// カビみかん砲手: 大砲を大きく正面へ
	57: (g, b) => {
		const cx = b.cx + b.w * .18, cy = b.bottom + b.h * .34;
		nfCyl(g, "mikanCannon", .24, .28, .55, 2764344, cx, cy, b.front + .12, [
			Math.PI / 2,
			0,
			0
		], undefined, {
			metalness: .55,
			roughness: .4
		});
		nfTorus(g, "mikanCannon", .24, .055, 4870754, cx, cy, b.front + .4, undefined, undefined, {
			metalness: .6,
			roughness: .35
		});
		nfCyl(g, "mikanCannon", .19, .19, .04, 790036, cx, cy, b.front + .41, [
			Math.PI / 2,
			0,
			0
		]);
		// みかんの砲弾
		nfSphere(g, "mikanCannonball", .17, 0xf08a24, b.left - .05, b.bottom + .17, b.front - .05);
		nfSphere(g, "mikanCannonball", .05, 3832366, b.left - .05, b.bottom + .35, b.front - .05, [
			1.4,
			.5,
			.8
		]);
		nameFixSpots(g, b, "mikanMold", 6262602, 6, .05, 57, .45, .95);
	},
	// カビハム見張り: ハム断面と見張り帽
	58: (g, b) => {
		const cy = b.bottom + b.h * .36;
		nfCyl(g, "hamSection", b.w * .34, b.w * .34, .06, 0xfff0e8, b.cx, cy, b.front + .01, [
			Math.PI / 2,
			0,
			0
		], [
			1,
			1,
			.82
		]);
		nfCyl(g, "hamSection", b.w * .28, b.w * .28, .07, 0xf28aa0, b.cx, cy, b.front + .02, [
			Math.PI / 2,
			0,
			0
		], [
			1,
			1,
			.82
		]);
		nfCyl(g, "hamSection", b.w * .1, b.w * .1, .08, 0xfffaf2, b.cx, cy, b.front + .03, [
			Math.PI / 2,
			0,
			0
		], [
			1,
			1,
			.82
		]);
		nameFixSpots(g, b, "hamMold", 6986322, 5, .045, 58, .6, .95);
		// 見張りの帽子
		nfCyl(g, "hamLookoutCap", b.w * .3, b.w * .34, .16, 2771578, b.cx, b.top + .02, b.cz);
		nfBox(g, "hamLookoutCap", b.w * .55, .04, .24, 1981026, b.cx, b.top - .05, b.cz + b.d * .32);
	},
	// 期限切れ缶づめ兵: 期限表示
	61: (g, b) => {
		const cy = b.bottom + b.h * .42;
		nfBox(g, "expiryLabel", b.w * .72, b.h * .34, .045, 0xfff6e0, b.cx, cy, b.front + .01);
		// 日付の行(数字の代わりのバー)
		for (let r = 0; r < 2; r++) {
			for (let i = 0; i < 4; i++) {
				nfBox(g, "expiryLabel", b.w * .11, .045, .03, 3816004, b.cx - b.w * .24 + i * b.w * .16, cy + b.h * (.08 - r * .11), b.front + .045);
			}
		}
		// 禁止マーク
		nfTorus(g, "expiryMark", Math.min(b.w, b.h) * .2, .04, 0xe83a3a, b.cx + b.w * .3, cy + b.h * .16, b.front + .06);
		nfBox(g, "expiryMark", Math.min(b.w, b.h) * .36, .055, .03, 0xe83a3a, b.cx + b.w * .3, cy + b.h * .16, b.front + .06, [
			0,
			0,
			-.78
		]);
	},
	// 梅干しの精: しわと塩の白さ
	65: (g, b) => {
		nameFixTint(g, [
			1.02,
			.72,
			.72
		], {
			lerpTo: 0x9a1a2a,
			lerpAmt: .25
		});
		for (let i = 0; i < 5; i++) {
			nfTorus(g, "umeboshiWrinkle", b.w * (.34 - i * .04), .03, 8000032, b.cx, b.bottom + b.h * (.3 + i * .13), b.front - b.d * .16, [
				.3,
				0,
				(i - 2) * .14
			], [
				1,
				.5,
				.6
			]);
		}
		nameFixSpots(g, b, "umeboshiSalt", 0xffffff, 14, .032, 65, .2, .92, { roughness: .9 });
	},
	// 板チョコ: 割れ目(ブロックの溝)
	67: (g, b) => {
		const z = b.front - .045;
		// 縦の溝(2列)
		nfBox(g, "chocoGroove", .055, b.h * .94, .05, 3020810, b.cx, b.cy, z);
		// 横の溝(3段)
		[-.17, .17].forEach((fy) => {
			nfBox(g, "chocoGroove", b.w * .94, .055, .05, 3020810, b.cx, b.cy + fy * b.h * 2 * .5, z);
		});
		// 各ブロックの盛り上がりと艶の縁
		[-.25, .25].forEach((fx) => {
			[
				-.33,
				0,
				.33
			].forEach((fy) => {
				nfBox(g, "chocoBlock", b.w * .38, b.h * .24, .045, 8013094, b.cx + fx * b.w, b.cy + fy * b.h, z + .01, undefined, { roughness: .42 });
				nfBox(g, "chocoBlock", b.w * .38, .035, .05, 0xa86a3e, b.cx + fx * b.w, b.cy + fy * b.h + b.h * .1, z + .015, undefined, { roughness: .35 });
			});
		});
	},
	// くされおにぎり: 三角輪郭とカビ斑点
	69: (g, b) => {
		nameFixAdd(g, "onigiriTriangle", new THREE.Mesh(new THREE.ConeGeometry(b.w * .55, b.h * .92, 3), nameFixMat(0xf2ecd8, { roughness: .9 })), b.cx, b.cy, b.front - b.d * .28, [
			1.1,
			1,
			.42
		], [
			0,
			Math.PI / 6,
			0
		]);
		nfBox(g, "onigiriNori", b.w * .42, b.h * .34, .05, 1977890, b.cx, b.bottom + b.h * .24, b.front + .03);
		nameFixSpots(g, b, "onigiriMold", 4880954, 6, .035, 69, .25, .92);
		nameFixSpots(g, b, "onigiriMold", 3033642, 6, .04, 70, .2, .85);
	},
	// キャンディツイスト: 両端のねじれ
	72: (g, b) => {
		[[b.top + .14, 1], [b.bottom - .02, -1]].forEach(([y, dir]) => {
			nfCone(g, "candyTwist", .26, .5, 0xfff0f2, b.cx, y, b.cz, [
				dir > 0 ? 0 : Math.PI,
				0,
				0
			], [
				1.25,
				1,
				.4
			]);
			for (let i = 0; i < 3; i++) {
				nfTorus(g, "candyTwist", .16 - i * .04, .03, 0xe8483f, b.cx, y + dir * (i - 1) * .11, b.cz, [
					Math.PI / 2,
					0,
					0
				], [
					1.25,
					.45,
					1
				]);
			}
		});
	},
	// カビきのこ航海士: 航海士帽とカビ色斑点
	78: (g, b) => {
		nfCyl(g, "navigatorCap", b.w * .32, b.w * .38, .2, 0xf7f2e8, b.cx, b.top + .06, b.cz);
		nfCyl(g, "navigatorCap", b.w * .38, b.w * .4, .09, 1981026, b.cx, b.top - .03, b.cz);
		nfBox(g, "navigatorCap", b.w * .6, .045, .26, 1981026, b.cx, b.top - .07, b.cz + b.d * .34);
		nfSphere(g, "navigatorCap", .055, 0xf2c14e, b.cx, b.top + .05, b.front - b.d * .12, [
			1,
			1,
			.5
		], {
			metalness: .55,
			roughness: .3
		});
		nameFixSpots(g, b, "navigatorMold", 4885098, 6, .045, 78, .35, .9);
		nameFixSpots(g, b, "navigatorMold", 3041882, 6, .04, 79, .3, .85);
	},
	// カビケーキ調理長: カビ斑点とコック帽
	79: (g, b) => {
		nameFixSpots(g, b, "cakeChefMold", 6265418, 10, .055, 80, .3, .9);
		nameFixSpots(g, b, "cakeChefMold", 3829306, 6, .04, 81, .25, .8);
		nfCyl(g, "chefHat", b.w * .3, b.w * .34, .24, 0xffffff, b.cx, b.top + .1, b.cz, undefined, undefined, { roughness: .85 });
		[
			[
				0,
				.34,
				0
			],
			[
				-.16,
				.26,
				0
			],
			[
				.16,
				.26,
				0
			],
			[
				0,
				.27,
				.14
			],
			[
				0,
				.27,
				-.14
			]
		].forEach(([dx, dy, dz]) => {
			nfSphere(g, "chefHat", .17, 0xffffff, b.cx + dx, b.top + dy, b.cz + dz, [
				1,
				.85,
				1
			], { roughness: .9 });
		});
		nfTorus(g, "chefHat", b.w * .33, .04, 0xe83a3a, b.cx, b.top + 0, b.cz, [
			Math.PI / 2,
			0,
			0
		]);
	},
	// ジンジャーブレッド将軍: アイシングと将軍の記号。大将軍は前立て
	90: (g, b, ev) => {
		nameFixTint(g, [
			1.65,
			1.45,
			1.25
		], {
			emissive: 4860948,
			emissiveIntensity: .55
		});
		// アイシングの縁取り(頭と胴の輪郭)
		// 2026/12/19 サイズ感点検: 実測寸法基準になり飾りが体に付くようになったため、
		// 頭の輪郭に合う大きさへ縮小(従来は体の後ろに浮いて見えていなかった)
		nfTorus(g, "gingerIcing", b.w * .23, .028, 0xfff6e8, b.cx, b.bottom + b.h * .82, b.front - b.d * .35, undefined, [
			.9,
			1.05,
			.6
		], { roughness: .5 });
		// ボタン
		[
			.62,
			.5,
			.38
		].forEach((fy, i) => {
			nfSphere(g, "gingerIcing", .07, [
				0xe83a3a,
				3840602,
				0xf2c14e
			][i], b.cx, b.bottom + b.h * fy, b.front + .02, [
				1,
				1,
				.55
			], { roughness: .35 });
		});
		// にっこり口のアイシング
		nfTorus(g, "gingerIcing", .09, .028, 0xfff6e8, b.cx, b.bottom + b.h * .76, b.front + .01, [
			0,
			0,
			Math.PI
		], undefined, { roughness: .5 }, Math.PI);
		nfBox(g, "gingerIcing", b.w * .5, .07, .04, 0xfff6e8, b.cx, b.bottom + b.h * .3, b.front + .01);
		nameFixSpots(g, b, "gingerIcing", 0xfff6e8, 8, .035, 90, .35, .9);
		nameFixGeneral(g, b, ev, .55);
	},
	// いか大将: 大将の帽子。深海は深海色
	91: (g, b, ev) => {
		if (ev) nameFixDeepSea(g, b);
		// 2026/12/19: 深海形の帽子が暗く沈んでいたため明るくした
		nfCyl(g, "squidCap", b.w * .34, b.w * .42, .2, ev ? 1983608 : 2771578, b.cx, b.top - b.h * .06, b.cz, [
			.12,
			0,
			.08
		]);
		nfBox(g, "squidCap", b.w * .62, .045, .26, ev ? 2775702 : 1981026, b.cx, b.top - b.h * .15, b.cz + b.d * .34, [
			.15,
			0,
			0
		]);
		nfSphere(g, "squidCap", .06, 0xf2c14e, b.cx, b.top - b.h * .05, b.front - b.d * .1, [
			1,
			1,
			.5
		], {
			metalness: .55,
			roughness: .3
		});
	},
	// クラーケン大王: 王冠。深海は深海色
	92: (g, b, ev) => {
		if (ev) {
			nameFixDeepSea(g, b);
			// 2026/12/19: 赤い体に深海色を重ねると黒く沈むため、深海形だけ
			// 明るさを持ち上げる(青寄りは維持。実測で暗い画素率を確認)
			nameFixTint(g, [
				1.35,
				1.25,
				1.55
			], {
				emissive: 1718894,
				emissiveIntensity: .5
			});
		}
		nameFixCrown(g, b, "krakenCrown", ev ? 0x9fd8f2 : 0xf7c948, .95);
	},
	// タコス/ブリトーファイター: 炎は炎
	93: (g, b, ev) => {
		if (!ev) return;
		nameFixTint(g, [
			1.25,
			.85,
			.65
		], {
			emissive: 6693376,
			emissiveIntensity: .4
		});
		nameFixFlames(g, b, 8);
	},
	// アレパ/まるパンファイター: 目覚めは目覚めた表情
	94: (g, b, ev) => {
		if (ev) nameFixAwake(g, b);
	},
	// バーガーファイター: 黄金は金色
	95: (g, b, ev) => {
		if (ev) nameFixGold(g, b);
	},
	// パンプキンナイト: 黄金は金色
	96: (g, b, ev) => {
		if (ev) nameFixGold(g, b, false);
	},
	// わたあめおばけ: 淡いピンクと棒。虹色は虹
	97: (g, b, ev) => {
		if (!ev) {
			nameFixTint(g, [
				1,
				.78,
				.88
			], {
				lerpTo: 0xf8b8d0,
				lerpAmt: .35
			});
		} else {
			const cols = [
				0xe83a3a,
				0xf28a26,
				0xf7d23c,
				4900954,
				3840728,
				9067224
			];
			cols.forEach((col, i) => {
				nfTorus(g, "rainbowArc", Math.max(b.w, b.h) * (.62 - i * .07), .05, col, b.cx, b.bottom + b.h * .72, b.cz - b.d * .35, undefined, undefined, {
					emissive: col,
					emissiveIntensity: .35,
					roughness: .5
				}, Math.PI);
			});
			const rand = nameFixRand(97);
			cols.forEach((col) => {
				nfSphere(g, "rainbowFluff", .13, col, b.cx + (rand() * 2 - 1) * b.w * .38, b.bottom + b.h * (.7 + rand() * .35), b.front - b.d * .1, [
					1,
					.85,
					.7
				], {
					transparent: true,
					opacity: .9,
					roughness: .9
				});
			});
		}
		// わたあめの棒(斜めに添える)
		nfCyl(g, "cottonStick", .035, .045, b.h * .85, 0xf2e0c0, b.cx + b.w * .3, b.bottom + b.h * .3, b.cz - b.d * .15, [
			0,
			0,
			.32
		]);
		// ふわふわの綿
		// 2026/12/19: 中心ずれ修正で体が中心に戻ると、綿が体の中に埋まって
		// 見えなくなったため、顔を避けて頭の周り・体の脇に置く
		const rand = nameFixRand(98);
		const fluffSpots = [
			[-.42, .94],
			[.42, .97],
			[-.5, .68],
			[.5, .65],
			[-.24, 1.1],
			[.27, 1.12]
		];
		fluffSpots.forEach(([fx, fy]) => {
			nfSphere(g, "cottonFluff", .14 + rand() * .08, ev ? 0xfff0f6 : 0xfbd3e4, b.cx + fx * b.w, b.bottom + fy * b.h, b.front - b.d * .3, [
				1,
				.85,
				.85
			], {
				transparent: true,
				opacity: .92,
				roughness: 1
			});
		});
	}
};
/** 精鋭カニ衛兵: 金の山形・星の勲章・羽飾り */
function nameFixElite(g, b) {
	nameFixTint(g, [
		1.15,
		1.08,
		.92
	], { metalness: .3 });
	for (let i = 0; i < 3; i++) {
		const y = b.bottom + b.h * (.34 + i * .13);
		nfBox(g, "eliteChevron", b.w * .26, .055, .04, 0xf2c14e, b.cx - b.w * .15, y, b.front + .01, [
			0,
			0,
			.55
		], {
			metalness: .55,
			roughness: .3
		});
		nfBox(g, "eliteChevron", b.w * .26, .055, .04, 0xf2c14e, b.cx + b.w * .15, y, b.front + .01, [
			0,
			0,
			-.55
		], {
			metalness: .55,
			roughness: .3
		});
	}
	nfCone(g, "eliteStar", .09, .26, 0xffe28a, b.cx, b.bottom + b.h * .82, b.front + .02, undefined, undefined, {
		emissive: 0xffc93c,
		emissiveIntensity: .8,
		metalness: .5
	});
	nfCone(g, "elitePlume", .08, .4, 0xe83a3a, b.cx, b.top + .16, b.cz - b.d * .1, [
		.3,
		0,
		0
	], [
		.7,
		1,
		.45
	]);
}
/**
* ENEMY_TYPES の生成関数を包んで、返ってきたモデルへ小修正を足す。
* idx で引くため改名の影響を受けない。二重に包まない。
*/
function installNameFixModels() {
	const types = typeof ENEMY_TYPES !== "undefined" && Array.isArray(ENEMY_TYPES) ? ENEMY_TYPES : [];
	types.forEach((t, idx) => {
		const fix = NAME_FIX_BY_IDX[idx];
		if (!fix || !t) return;
		const wrap = (key, evolved) => {
			const original = t[key];
			if (typeof original !== "function" || original.__nameFix) return;
			const wrapped = function(...args) {
				const model = original.apply(this, args);
				try {
					if (model && model.isObject3D) fix(model, nameFixBox(model), evolved);
				} catch (_e) {}
				return model;
			};
			wrapped.__nameFix = idx;
			t[key] = wrapped;
		};
		wrap("build", false);
		wrap("evolvedBuild", true);
	});
}
window.NAME_FIX_BY_IDX = NAME_FIX_BY_IDX;
window.installNameFixModels = installNameFixModels;
window.nameFixBox = nameFixBox;
installNameFixModels();
