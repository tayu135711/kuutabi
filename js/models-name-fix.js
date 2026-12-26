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
			// 2026/12/20 夜点検: 保護印の目(金色の目等)と白目は染めない
			if (m.userData && m.userData.preserveBossEyeColor) return;
			if (m.color.r > .92 && m.color.g > .92 && m.color.b > .92) return;
			const c = m.color;
			const lum = .2126 * c.r + .7152 * c.g + .0722 * c.b;
			const sat = Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b);
			if (lum < .16 && sat < .09) return;
			// ダークモンブランのピンクの目(0xff5c8a)は絶対に変えない
			if (c.r > .75 && c.g > .2 && c.g < .55 && c.b > .35 && c.b < .7 && c.r > c.b + .25) return;
			c.setRGB(c.r * mul[0], c.g * mul[1], c.b * mul[2]);
			if (target && opts.lerpAmt) c.lerp(target, opts.lerpAmt);
			// 1を超えると getHex 等で色が化けるため上限で止める。
			// ただしテクスチャ素材で材質色が白基準のものは、倍率を掛けても
			// 上限1で止まって明るくならない(ジンジャーブレッド将軍が戦闘で
			// 暗く埋もれていた原因)。その場合だけ maxColor で上限を緩める。
			const cap = opts.maxColor != null ? opts.maxColor : 1;
			c.setRGB(Math.min(cap, c.r), Math.min(cap, c.g), Math.min(cap, c.b));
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
	// 2026/12/20: 全身が金色一色になって気持ち悪いという指摘を受け、
	// 金は装飾(王冠)中心にし、体の色寄せは弱める。浮く星の三角は外す。
	nameFixTint(g, [
		1.14,
		1.05,
		.82
	], {
		lerpTo: 0xf2c14e,
		lerpAmt: .08,
		emissive: 6704392,
		emissiveIntensity: .1
	});
	if (crown) nameFixCrown(g, b, "goldCrown", 0xf7c948);
}
function nameFixCrown(g, b, kind, color, scale = 1, yOff = 0, xOff = 0) {
	const r = Math.min(b.w, b.h) * .15 * scale;
	const y = b.top - r * .55 + yOff;
	// 頭の中心が外接箱の中心とずれる素材(クラーケン)は xOff で頭頂中央へ寄せる
	const cx = b.cx + xOff;
	nfCyl(g, kind, r, r * 1.08, r * .62, color, cx, y, b.cz, undefined, undefined, {
		metalness: .55,
		roughness: .3
	});
	for (let i = 0; i < 5; i++) {
		const a = i / 5 * Math.PI * 2;
		nfCone(g, kind, r * .28, r * .65, color, cx + Math.cos(a) * r * .82, y + r * .45, b.cz + Math.sin(a) * r * .82, undefined, undefined, {
			metalness: .55,
			roughness: .3
		});
	}
	nfSphere(g, kind, r * .3, 0xe83a5a, cx, y + r * .1, b.cz + r * 1.02, [
		1,
		1,
		.5
	], { roughness: .25 });
}
/** 深海系: 暗い深海色へ寄せて泡と発光の粒。
*  2026/12/19 明るさ調整: 暗すぎて体が沈む指摘を受け、倍率と発光を上げた
*  (深海の青寄りは維持。平均輝度は実測で確認)。 */
function nameFixDeepSea(g, b) {
	// 2026/12/20: 暗すぎて顔が消えるため明るくし、泡・発光粒は最小限に
	nameFixTint(g, [
		.8,
		.92,
		1.12
	], {
		lerpTo: 1723006,
		lerpAmt: .18,
		emissive: 1723006,
		emissiveIntensity: .25
	});
	// 2026/12/21 全点検: 浮く泡・発光粒は外し、色だけで深海を読ませる
	void b;
}
/** 炎: 周囲に炎の舌 */
function nameFixFlames(g, b, count = 7) {
	for (let i = 0; i < count; i++) {
		const t = count === 1 ? .5 : i / (count - 1);
		const x = b.left + b.w * (.06 + t * .88);
		const y = b.bottom + b.h * (.48 + Math.sin(t * Math.PI) * .38);
		// 2026/12/20: 浮遊する三角に見えないよう小さく体に寄せる
		nfCone(g, "flame", .04, .14, 0xff7a26, x, y, b.cz - b.d * .3, [
			0,
			0,
			(t - .5) * -.5
		], undefined, {
			emissive: 0xff5a00,
			emissiveIntensity: .7,
			roughness: .4
		});
		nfCone(g, "flameCore", .022, .09, 0xffd23c, x, y - .02, b.cz - b.d * .22, [
			0,
			0,
			(t - .5) * -.5
		], undefined, {
			emissive: 0xffb020,
			emissiveIntensity: .8,
			roughness: .4
		});
	}
}
/** 将軍の記号: 2026/12/21 全点検で肩章・勲章の後付けは外した。
*  本体に肩あて・兜があるキャラでは浮いて二重に見えたため。
*  将軍は本体の帽子・肩あて・名前で読ませる。 */
function nameFixGeneral(g, b, big, shoulderFy = .72) {
	void g;
	void b;
	void big;
	void shoulderFy;
}
/** 目覚め: 2026/12/21 全点検で目覚め目の後付けは外した。
*  本体・素材の目の上に別位置で目が増えて二重顔に見えたため。 */
function nameFixAwake(g, b) {
	void g;
	void b;
}
/** 湯気: 白いもくもく */
function nameFixSteam(g, b) {
	[[0, .1]].forEach(([fx, fy]) => {
		for (let i = 0; i < 2; i++) {
			nfSphere(g, "steam", .065 + i * .018, 0xffffff, b.cx + fx * b.w + Math.sin(i * 1.6) * .05, b.top + .08 + fy + i * .12, b.cz, [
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
			.68,
			.6,
			.56
		], {
			lerpTo: 2757640,
			lerpAmt: .18
		});
		nfCone(g, "chocoDropTip", .09, .22, ev ? 2757640 : 4860951, b.cx + b.w * .18, b.top + .08, b.cz, [
			0,
			0,
			-.25
		], undefined, { roughness: .35 });
	},
	// ドーナツリング: 正面から輪(穴)が読める立ちドーナツ+アツアツは湯気
	2: (g, b, ev) => {
		// 2026/12/21 全点検: 本体がドーナツなのに頭上にもう1個輪が乗る
		// 二重付けを外す。アツアツは湯気だけ。
		if (ev) nameFixSteam(g, b);
	},
	// いちごタルト姫: 大きな苺と姫のティアラ。ダブルは苺2つ
	3: (g, b, ev) => {
		// 2026/12/21 全点検: 本体に苺があるため大苺の追加は外し、ティアラだけ小さく
		void ev;
		nfTorus(g, "tartTiara", Math.min(b.w, b.h) * .13, .02, 0xf7c948, b.cx, b.top - b.h * .2, b.front - b.d * .08, [
			.25,
			0,
			0
		], undefined, {
			metalness: .6,
			roughness: .25
		}, Math.PI);
		nfSphere(g, "tartTiara", .04, 0xff5c8a, b.cx, b.top - b.h * .04, b.front - b.d * .06, [
			1,
			1.3,
			.6
		]);
	},
	// 抹茶ロール: 特濃は濃い緑だけ。中身の渦は本体(クリームの端面+中心の四角)が
	// 持っているため、後付けの渦リングは付けない(2026/12/21 ユーザー訂正:
	// 「中の渦がいらない」。的のような同心円になっていた)。
	4: (g, b, ev) => {
		void b;
		if (ev) nameFixTint(g, [
			.5,
			.78,
			.5
		], {
			lerpTo: 1985058,
			lerpAmt: .35
		});
	},
	// 7 たい焼き忍者: 赤V帯・金の輪・星は2026/12/20に除去(素材の顔をそのまま出す)
	// 羊羹将軍 / 大将軍羊羹
	9: (g, b, ev) => {
		if (ev) nameFixTint(g, [
			1.08,
			.97,
			1
		]);
	},
	// いちごスライム: 完熟は濃い赤
	10: (g, b, ev) => {
		if (!ev) return;
		nameFixTint(g, [
			1.08,
			.68,
			.72
		], {
			lerpTo: 0xc03048,
			lerpAmt: .18,
			emissive: 5570576,
			emissiveIntensity: .15
		});
		nameFixSpots(g, b, "ripeSeed", 0xffe8b0, 4, .018, 13, .25, .8);
	},
	// パイナップル鎧武者: 黄金武者は金色
	11: (g, b, ev) => {
		if (ev) nameFixGold(g, b, false);
	},
	// ぶどう妖精トリオ / マスカット: 羽と杖
	12: (g, b, ev) => {
		// 2026/12/21 全点検: 本体3体それぞれに羽があるため、箱の両端の
		// 浮く白い楕円の羽は外す
		void g;
		void b;
		void ev;
	},
	// ココナッツ大将軍 / 大将軍ココナッツ
	// 13 ココナッツ大将軍: 後付け記号なし(2026/12/24 ココナッツ素材+顔だけ)
	// カニマン: ビッグクローは大きな爪
	14: (g, b, ev) => {
		// 2026/12/21 全点検: 本体に爪一式があるため大爪の追加は外す
		void g;
		void b;
		void ev;
	},
	// ケガ二マン: 包帯を正面へ。大将軍は将軍の記号
	15: (g, b, ev) => {
		const y = b.bottom + b.h * .55;
		// 2026/12/20: X包帯・赤十字は除去(顔を隠さない)。大将軍は肩章+勲章だけ。
		void y;
		if (ev) nameFixGeneral(g, b, false);
	},
	// 海の精霊: 深海の精霊は深海色
	17: (g, b, ev) => {
		if (ev) nameFixDeepSea(g, b);
	},
	// たこやきボンバー: 特製は金の帯と星の串
	19: (g, b, ev) => {
		if (!ev) return;
		// 2026/12/20: 円錐・棒(串+星)は外し、細い金の帯だけ残す
		nfBox(g, "takoyakiTokusei", b.w * .8, .07, .04, 0xf2c14e, b.cx, b.bottom + b.h * .3, b.front + .01, undefined, {
			metalness: .55,
			roughness: .3
		});
	},
	// まぐろ一太刀: 本まぐろは霜降り
	20: (g, b, ev) => {
		if (!ev) return;
		// 2026/12/20: 顔を横切る斜線(霜降り)と浮玉は外し、色だけ少し深く
		nameFixTint(g, [
			1.04,
			.82,
			.86
		], {
			lerpTo: 0x9a1830,
			lerpAmt: .14
		});
	},
	// えびフライ兵士: 尾を大きく
	21: (g, b, ev) => {
		// 2026/12/21 全点検: 本体に尾びれがあるため追加の尾は外す
		void g;
		void b;
		void ev;
	},
	// うに大王: 深海は深海色+王冠
	23: (g, b, ev) => {
		if (ev) {
			nameFixDeepSea(g, b);
		}
	},
	// ハンバーグ小僧: チーズインはチーズのとろけ
	24: (g, b, ev) => {
		if (!ev) return;
		// 2026/12/21 全点検: 浮く黄色い板と上面の山は外し、垂れだけ残す
		const rand = nameFixRand(24);
		for (let i = 0; i < 4; i++) {
			const x = b.cx + (rand() * 2 - 1) * b.w * .34;
			const len = .08 + rand() * .09;
			nfCone(g, "cheeseIn", .055, len, 0xffd23c, x, b.bottom + b.h * .56 - len / 2, b.front + .01, [
				Math.PI,
				0,
				0
			], undefined, { roughness: .4 });
		}
	},
	// ぎょうざ忍者: ひだを強く
	25: (g, b, ev) => {
		// 2026/12/21 全点検: 本体にひだの環があるため正面のひだ追加は外す
		void g;
		void b;
		void ev;
	},
	// 26 ニワトリ番長: 浮く骨は2026/12/20に除去
	// 溶岩ステーキ王: 灼熱は炎と溶岩のひび
	29: (g, b, ev) => {
		if (!ev) return;
		nameFixTint(g, [
			1.18,
			.82,
			.72
		], {
			lerpTo: 9053192,
			lerpAmt: .18,
			emissive: 6691328,
			emissiveIntensity: .3
		});
		nameFixFlames(g, b, 3);
		for (let i = 0; i < 2; i++) {
			nfBox(g, "lavaCrack", b.w * (.24 + i * .08), .028, .03, 0xff8a26, b.cx + (i - 1.5) * b.w * .14, b.bottom + b.h * (.3 + i * .14), b.front + .01, [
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
		// 2026/12/21 全点検: 本体に網目模様があるため格子線の重ね描きは外す
		void g;
		void b;
	},
	// あんぱん地蔵: 胡麻と光背
	32: (g, b, ev) => {
		// 2026/12/20: 光輪と白玉は外し、胡麻だけ少し
		void ev;
		nameFixSpots(g, b, "anpanSesame", 0xfff2d8, 5, .02, 32, .6, .95);
	},
	// プレッツェルの騎士: 盾と剣。岩塩は塩粒
	34: (g, b, ev) => {
		// 盾(左前)
		const sx = b.left - .05, sy = b.bottom + b.h * .48;
		nfCyl(g, "pretzelShield", .15, .15, .06, ev ? 0xf2c14e : 9083568, sx, sy, b.front - .08, [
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
		nfSphere(g, "pretzelShield", .07, ev ? 0xffffff : 0xc22a3a, sx, sy, b.front - .02, [
			1,
			1,
			.45
		], {
			metalness: .4,
			roughness: .3
		});
		nfBox(g, "pretzelShield", .05, .28, .03, 0xf7f2e8, sx, sy, b.front - .01);
		nfBox(g, "pretzelShield", .24, .05, .03, 0xf7f2e8, sx, sy + .06, b.front - .01);
		// 剣(右前)
		const kx = b.right + .12;
		nfBox(g, "pretzelSword", .06, .34, .03, 0xd8e2ee, kx, b.bottom + b.h * .72, b.front - .1, [
			0,
			0,
			-.28
		], {
			metalness: .75,
			roughness: .22
		});
		nfCone(g, "pretzelSword", .05, .14, 0xd8e2ee, kx + .07, b.bottom + b.h * .72 + .28, b.front - .1, [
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
		nfBox(g, "pretzelSword", .2, .05, .05, 0xf2c14e, kx - .06, b.bottom + b.h * .72 - .22, b.front - .1, [
			0,
			0,
			-.28
		], {
			metalness: .6,
			roughness: .3
		});
		nfCyl(g, "pretzelSword", .035, .035, .16, 7027231, kx - .1, b.bottom + b.h * .72 - .32, b.front - .1, [
			0,
			0,
			-.28
		]);
		// 2026/12/21 全点検: 本体に岩塩粒があるため結晶の追加は外す
		void ev;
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
			1.28,
			.72,
			.76
		], {
			lerpTo: 0xc21030,
			lerpAmt: .2,
			emissive: 5570576,
			emissiveIntensity: .18
		});
	},
	// おにぎりロード: 黄金は金色
	40: (g, b, ev) => {
		if (ev) nameFixGold(g, b, false);
	},
	// マロンライダー: 黄金は金色
	41: (g, b, ev) => {
		if (ev) nameFixGold(g, b, false);
	},
	// ダークモンブラン: 真夜中はより暗く+星と月(目はピンクのまま)
	42: (g, b, ev) => {
		if (!ev) return;
		// 2026/12/19 明るさ調整: 真夜中らしさは残しつつ体が沈まない明るさへ
		// 2026/12/20: 月・白三角(星)は除去し、顔が見える明るさへ
		nameFixTint(g, [
			.8,
			.82,
			1.02
		], {
			lerpTo: 2367042,
			lerpAmt: .2,
			emissive: 1841208,
			emissiveIntensity: .4
		});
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
		// 2026/12/21 全点検: 本体に氷・シロップ・苺があるため追加は外し器だけ残す
		// 2026/12/20: 浮くスプーンは除去
	},
	// ソフトクリーム(改名担当が「精」にする): 溶けかけ表現だけ任意で追加
	44: (g, b) => {
		const rand = nameFixRand(44);
		for (let i = 0; i < 3; i++) {
			const a = i / 5 * Math.PI * 2 + .5;
			const len = .09 + rand() * .08;
			nfCone(g, "softMelt", .055, len, 0xfff6e8, b.cx + Math.cos(a) * b.w * .34, b.bottom + b.h * .62 - len / 2, b.cz + Math.sin(a) * b.w * .34, [
				Math.PI,
				0,
				0
			], undefined, { roughness: .45 });
		}
		// 2026/12/20: 足元の輪(溶けた円盤)は除去
	},
	// 干し柿ゴーレム: しわと白い粉
	46: (g, b) => {
		// 2026/12/20: 螺旋リングと白玉は除去し、粉は少しだけ
		nameFixSpots(g, b, "hoshigakiPowder", 0xfff6e8, 4, .028, 46, .3, .85, { roughness: 1 });
	},
	// するめん: 平たく乾いた色
	47: (g, b) => {
		g.scale.z *= .75;
		g.scale.x *= 1.05;
		nameFixTint(g, [
			1.03,
			.92,
			.8
		], {
			lerpTo: 0xc8a878,
			lerpAmt: .2
		});
		// 2026/12/20: 目の上の帯(縞)は除去
	},
	// 高野豆腐将軍: 将軍の記号
	// 48 高野豆腐将軍: 将軍の記号は big 側だけ(2026/12/20 二重付け解消)
	// 杏仁豆腐の精: 器と杏仁の粒
	49: (g, b) => {
		nfCyl(g, "anninBowl", b.w * .52, b.w * .34, b.h * .26, 8042712, b.cx, b.bottom + b.h * .13, b.cz, undefined, undefined, { roughness: .35 });
		nfTorus(g, "anninBowl", b.w * .52, .035, 0xe8f6ff, b.cx, b.bottom + b.h * .26, b.cz, [
			Math.PI / 2,
			0,
			0
		]);
		nfCyl(g, "anninBowl", b.w * .32, b.w * .36, .07, 5937340, b.cx, b.bottom + .035, b.cz);
		// 2026/12/21 全点検: 本体上面に杏仁・クコがあるため粒の追加は外し器だけ残す
	},
	// 小籠包ボム: 導火線と火花
	50: (g, b) => {
		// 2026/12/21 全点検: 本体にひだがあるため追加は外す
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
		nfSphere(g, "xiaolongbaoSpark", .05, 0xffd23c, fx + .05, fy + .04, fz, undefined, {
			emissive: 0xffa500,
			emissiveIntensity: 1.4,
			roughness: .3
		});
		for (let i = 0; i < 5; i++) {
			const a = i / 5 * Math.PI * 2;
			nfCone(g, "xiaolongbaoSpark", .022, .1, 0xff8a26, fx + .05 + Math.cos(a) * .11, fy + .04 + Math.sin(a) * .11, fz, [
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
		for (let i = 0; i < 12; i++) {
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
	// 56 カビパン海賊: 眼帯の二重付けは2026/12/20に除去
	// カビみかん砲手: 大砲を大きく正面へ
	57: (g, b) => {
		// 2026/12/20: 本体に砲があるため二重の砲と小みかんは外す。
		nameFixSpots(g, b, "mikanMold", 6262602, 3, .035, 57, .55, .9);
	},
	// カビハム見張り: ハム断面と見張り帽
	58: (g, b) => {
		// 2026/12/20: ハム断面の輪の二重付けは除去
		nameFixSpots(g, b, "hamMold", 6986322, 3, .035, 58, .65, .92);
		// 見張りの帽子
		nfCyl(g, "hamLookoutCap", b.w * .26, b.w * .3, .13, 2771578, b.cx, b.top - .03, b.cz);
		nfBox(g, "hamLookoutCap", b.w * .55, .04, .24, 1981026, b.cx, b.top - .05, b.cz + b.d * .32);
	},
	// 期限切れ缶づめ兵: 期限表示
	61: (g, b) => {
		const cy = b.bottom + b.h * .34;
		nfBox(g, "expiryLabel", b.w * .42, b.h * .18, .04, 0xfff6e0, b.cx - b.w * .08, cy, b.front + .01);
		// 日付の行(数字の代わりのバー)
		for (let r = 0; r < 2; r++) {
			for (let i = 0; i < 4; i++) {
				nfBox(g, "expiryLabel", b.w * .11, .045, .03, 3816004, b.cx - b.w * .28 + i * b.w * .13, cy + b.h * (.05 - r * .09), b.front + .045);
			}
		}
		// 2026/12/21 全点検: 禁止マークは顔の横で目立つため外す
	},
	// 梅干しの精: しわと塩の白さ
	65: (g, b) => {
		nameFixTint(g, [
			1.02,
			.8,
			.8
		], {
			lerpTo: 0x9a1a2a,
			lerpAmt: .16
		});
		// 2026/12/21 全点検: 本体にしわ・塩があるため追加は外し色だけ残す
	},
	// 板チョコ: 割れ目(ブロックの溝)
	67: (g, b) => {
		// 2026/12/21 全点検: 本体に区切りブロックがあるため溝線の追加は外す
		void g;
		void b;
	},
	// 69 くされおにぎり: 三角の被せ物・海苔・カビ玉の二重付けは2026/12/20に除去
	// キャンディツイスト: 両端のねじれ
	72: (g, b) => {
		[[b.top + .04, 1], [b.bottom + .03, -1]].forEach(([y, dir]) => {
			nfCone(g, "candyTwist", .19, .36, 0xfff0f2, b.cx, y, b.cz, [
				dir > 0 ? 0 : Math.PI,
				0,
				0
			], [
				1.25,
				1,
				.4
			]);
			for (let i = 0; i < 3; i++) {
				nfTorus(g, "candyTwist", .12 - i * .03, .024, 0xe8483f, b.cx, y + dir * (i - 1) * .11, b.cz, [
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
		// 2026/12/21 全点検: 傘が帽子に見える本体へ航海士帽を重ねない
		nameFixSpots(g, b, "navigatorMold", 4885098, 3, .035, 78, .3, .75);
		nameFixSpots(g, b, "navigatorMold", 3041882, 2, .032, 79, .25, .7);
	},
	// カビケーキ調理長: カビ斑点とコック帽
	79: (g, b) => {
		nameFixSpots(g, b, "cakeChefMold", 6265418, 3, .04, 80, .25, .7);
		nameFixSpots(g, b, "cakeChefMold", 3829306, 2, .032, 81, .2, .65);
		// 2026/12/21 全点検: 本体にコック帽があるため帽子の追加は外す
	},
	// ジンジャーブレッド将軍: アイシングと将軍の記号。大将軍は前立て
	90: (g, b, ev) => {
		// 暗いシルエットを明るくして顔・模様を読めるように。材質色が白基準の
		// テクスチャ素材のため上限1だと倍率が効かず暗いままだった(2026/12/20)。
		// maxColor で上限を緩め、複製時の明るさ補正(models-food-monsters.ts)と
		// 合わせて実効約1.95/1.65/1.38倍にする。
		nameFixTint(g, [
			1.45,
			1.32,
			1.18
		], {
			emissive: 7224598,
			emissiveIntensity: .4,
			maxColor: 2.4
		});
		// アイシングの縁取り(頭と胴の輪郭)
		// 2026/12/19 サイズ感点検: 実測寸法基準になり飾りが体に付くようになったため、
		// 頭の輪郭に合う大きさへ縮小(従来は体の後ろに浮いて見えていなかった)
		// 2026/12/21 全点検: アイシング輪・帯・斑点は外し、ボタンと口だけ残す
		// ボタン
		[
			.62,
			.5,
			.38
		].forEach((fy, i) => {
			nfSphere(g, "gingerIcing", .09, [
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
		// 軍帽は実測寸法基準のこちらだけ(big側と二重にしない。2026/12/20)
		if (!ev) {
			nfCyl(g, "generalCap", b.w * .18, b.w * .21, b.h * .08, 8010270, b.cx, b.top - b.h * .03, b.cz - b.d * .05, [
				.1,
				0,
				.06
			]);
			nfBox(g, "generalCapBrim", b.w * .38, .03, b.d * .2, 2763315, b.cx, b.top - b.h * .08, b.cz + b.d * .18, [
				.12,
				0,
				0
			]);
		}
		nameFixGeneral(g, b, false, .55);
	},
	// いか大将: 大将の帽子。深海は深海色
	91: (g, b, ev) => {
		if (ev) {
			nameFixDeepSea(g, b);
			// 2026/12/20: 本体側(models-food-monsters.ts)の明るさ補正が
			// 進化形にも乗るため、深海形が明るくなりすぎないよう少し戻す
			nameFixTint(g, [
				.88,
				.92,
				1
			]);
		}
		// 2026/12/19: 深海形の帽子が暗く沈んでいたため明るくした
		// 2026/12/20: 通常形の帽子も戦闘で暗く沈むためもう一段明るくした
		nfCyl(g, "squidCap", b.w * .34, b.w * .42, .2, ev ? 2775702 : 3498140, b.cx, b.top - b.h * .06, b.cz, [
			.12,
			0,
			.08
		]);
		nfBox(g, "squidCap", b.w * .62, .045, .26, ev ? 3498140 : 2772866, b.cx, b.top - b.h * .15, b.cz + b.d * .34, [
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
		// 2026/12/21 全点検: 下端の頬・口は上下逆に見えるため外し、帽子だけ残す
	},
	// クラーケン大王: 深海形は深海色。王冠記号は付けない(下記)
	92: (g, b, ev) => {
		if (ev) {
			nameFixDeepSea(g, b);
			// 2026/12/19: 赤い体に深海色を重ねると黒く沈むため、深海形だけ
			// 明るさを持ち上げる(青寄りは維持。実測で暗い画素率を確認)
			// 2026/12/20: 本体側の明るさ補正を上げた分、深海形は少し戻す
			nameFixTint(g, [
				1.35,
				1.28,
				1.55
			], {
				emissive: 1718894,
				emissiveIntensity: .55
			});
		}
		// 2026/12/20 監視係判断: 王冠は骨非追従の静的配置では頭頂中央に
		// 密着して読めず(触手で外接箱中心が頭からずれ、左寄り・浮き・
		// 頭に埋没して帯に見える)、記号最小限・読めない記号は残さない
		// 方針で外した。「大王」は名前・水盤・触手の圧で読ませる。
		// 装備「ウニの王冠」(固定ドロップ)は別物で変更なし。
	},
	// タコス/ブリトーファイター: 炎は炎
	93: (g, b, ev) => {
		if (!ev) return;
		nameFixTint(g, [
			1.15,
			.9,
			.75
		], {
			emissive: 6693376,
			emissiveIntensity: .28
		});
		nameFixFlames(g, b, 3);
	},
	// アレパ/まるパンファイター: 目覚めは目覚めた表情
	94: (g, b, ev) => {
		if (ev) nameFixAwake(g, b);
	},
	// バーガーファイター: 黄金は金色
	95: (g, b, ev) => {
		if (ev) nameFixGold(g, b, false);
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
				lerpAmt: .18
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
			cols.filter((_, i) => i % 2 === 0).forEach((col, i) => {
				// 2026/12/20: 虹が頭上へ大きく突出していたため、体の幅内に収まる
				// 小さめ・細め・発光弱めにする(記号最小限・色は抑える)
				nfTorus(g, "rainbowArc", Math.max(b.w, b.h) * (.34 - i * .036), .022, col, b.cx, b.bottom + b.h * .58, b.cz - b.d * .35, undefined, undefined, {
					emissive: col,
					emissiveIntensity: .18,
					roughness: .6
				}, Math.PI);
			});
		}
		// わたあめの棒(斜めに添える)
		// 2026/12/20: 棒は体を貫通させず、中心下に短く添える
		// 2026/12/20: 棒の下端が地面(bottom)より下へ刺さっていたため短くする
		nfCyl(g, "cottonStick", .03, .04, b.h * .38, 0xf2e0c0, b.cx + b.w * .12, b.bottom + b.h * .24, b.cz - b.d * .2, [
			0,
			0,
			.12
		]);
		// 2026/12/21 全点検: 浮く綿球は外す(体自体が綿)
	}
};
/** 精鋭カニ衛兵: 金の山形・星の勲章・羽飾り */
function nameFixElite(g, b) {
	// 2026/12/20: 金X格子(山形)・星・赤い棘は除去。精鋭は色の艶だけ。
	void b;
	nameFixTint(g, [
		1.12,
		1.06,
		.95
	], { metalness: .25 });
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
					const library = typeof isLibraryModel === "function" && isLibraryModel(model);
					if (model && model.isObject3D && !library) fix(model, nameFixBox(model), evolved);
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
