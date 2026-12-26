function bigFixMat(color, opts = {}) {
	const m = new THREE.MeshStandardMaterial({
		color,
		flatShading: true,
		roughness: opts.rough ?? .55,
		metalness: opts.metal ?? .05
	});
	if (opts.emissive != null) {
		m.emissive = new THREE.Color(opts.emissive);
		m.emissiveIntensity = .55;
	}
	if (opts.opacity != null) {
		m.transparent = true;
		m.opacity = opts.opacity;
	}
	return m;
}
/** モデルの外接箱(モデル座標)。2026/12/20 夜点検: 足元オーラ輪・小修正記号を
* 含む全体箱だと進化形で顔・王冠が前方へ浮いた。小側 nameFixBox
* (オーラ・記号除外+実測寸法優先)にそろえる。 */
function bigFixBox(model) {
	if (typeof nameFixBox === "function") {
		const b = nameFixBox(model);
		return {
			w: b.w,
			h: b.h,
			d: b.d,
			cx: b.cx,
			baseY: b.bottom,
			frontZ: b.front,
			topY: b.top
		};
	}
	const box = new THREE.Box3().setFromObject(model);
	const sx = model.scale.x || 1, sy = model.scale.y || 1, sz = model.scale.z || 1;
	const px = model.position.x || 0, py = model.position.y || 0, pz = model.position.z || 0;
	const minX = (box.min.x - px) / sx, maxX = (box.max.x - px) / sx;
	const minY = (box.min.y - py) / sy, maxY = (box.max.y - py) / sy;
	const minZ = (box.min.z - pz) / sz, maxZ = (box.max.z - pz) / sz;
	return {
		w: Math.max(.2, maxX - minX),
		h: Math.max(.2, maxY - minY),
		d: Math.max(.2, maxZ - minZ),
		cx: (minX + maxX) / 2,
		baseY: minY,
		frontZ: maxZ,
		topY: maxY
	};
}
class BigFixPainter {
	model;
	b;
	constructor(model) {
		this.model = model;
		this.b = bigFixBox(model);
	}
	/** 正規化座標: x=-0.5..0.5(幅), y=0..1(高さ), z=前面からの奥行き(0=前面) */
	pos(x, y, z) {
		return [
			this.b.cx + x * this.b.w,
			this.b.baseY + y * this.b.h,
			this.b.frontZ + z
		];
	}
	add(mesh, x, y, z, prop) {
		mesh.position.set(...this.pos(x, y, z));
		mesh.castShadow = true;
		mesh.userData.skipCharacterPolish = true;
		mesh.userData.nameFixProp = prop;
		this.model.add(mesh);
		return mesh;
	}
	ball(r, color, x, y, z, prop, scale) {
		const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), bigFixMat(color));
		if (scale) m.scale.set(...scale);
		return this.add(m, x, y, z, prop);
	}
	box(w, h, d, color, x, y, z, prop, rotZ = 0) {
		const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bigFixMat(color));
		m.rotation.z = rotZ;
		return this.add(m, x, y, z, prop);
	}
	cone(r, h, color, x, y, z, prop, rotZ = 0, rotX = 0) {
		const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), bigFixMat(color));
		m.rotation.z = rotZ;
		m.rotation.x = rotX;
		return this.add(m, x, y, z, prop);
	}
	cyl(r1, r2, h, color, x, y, z, prop, rotZ = 0, rotX = 0) {
		const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 12), bigFixMat(color));
		m.rotation.z = rotZ;
		m.rotation.x = rotX;
		return this.add(m, x, y, z, prop);
	}
	torus(r, tube, color, x, y, z, prop, arc = Math.PI * 2, rotZ = 0) {
		const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 28, arc), bigFixMat(color));
		m.rotation.z = rotZ;
		return this.add(m, x, y, z, prop);
	}
	/** 正面の顔(目+口)。既存の顔が埋もれているキャラ用 */
	face(y, z, eyeColor = 2759700, mouthColor = 8010542, spread = .16) {
		const s = Math.min(this.b.w, this.b.h);
		[-1, 1].forEach((side) => {
			this.ball(s * .055, eyeColor, side * spread, y, z, "faceEye", [
				.85,
				1.15,
				.45
			]);
			this.ball(s * .018, 0xffffff, side * spread + .02, y + .03, z + .03, "faceHighlight", [
				1,
				1,
				.4
			]);
		});
		this.torus(s * .07, s * .014, mouthColor, 0, y - .13, z, "faceMouth", Math.PI, Math.PI);
	}
	/** 将軍・元帥・大将の記号: 軍帽だけ。
	*  2026/12/21 全点検: 肩章は頭の両脇に浮き、勲章・リボンは顔前に
	*  重なって気持ち悪かったため外した。本体の肩あて・兜と二重にもなる。 */
	generalGear(capColor, y = 1, stars = 1) {
		const s = Math.min(this.b.w, this.b.h);
		const cap = this.cyl(s * .17, s * .2, s * .11, capColor, 0, y + .02, -this.b.d * .28, "generalCap");
		cap.scale.z = .85;
		this.box(s * .36, s * .03, s * .14, 2763315, 0, y - .045, -this.b.d * .28 + s * .14, "generalCapBrim");
		for (let i = 0; i < stars; i++) {
			this.ball(s * .032, 0xffd75e, (i - (stars - 1) / 2) * .09, y + .03, -this.b.d * .28 + s * .2, "generalStar", [
				1,
				1,
				.4
			]);
		}
	}
	/** 王冠(大きめ) */
	crown(y = 1, r = .18) {
		const s = Math.min(this.b.w, this.b.h);
		const gold = bigFixMat(0xf2c14e, {
			metal: .55,
			rough: .32
		});
		const band = new THREE.Mesh(new THREE.CylinderGeometry(s * r, s * r * 1.05, s * .1, 18, 1, true), gold);
		this.add(band, 0, y, -this.b.d * .3, "crownBand");
		for (let i = 0; i < 6; i++) {
			const a = i / 6 * Math.PI * 2;
			const spike = new THREE.Mesh(new THREE.ConeGeometry(s * .04, s * .12, 8), gold);
			spike.position.set(this.b.cx + Math.sin(a) * s * r, this.b.baseY + (y + .06) * this.b.h, this.b.frontZ - this.b.d * .3 + Math.cos(a) * s * r);
			spike.castShadow = true;
			spike.userData.skipCharacterPolish = true;
			spike.userData.nameFixProp = "crownSpike";
			this.model.add(spike);
		}
		this.ball(s * .045, 0xe84a5f, 0, y, -this.b.d * .3 + s * r, "crownGem", [
			1,
			1.25,
			.5
		]);
	}
	/** カニの爪(左右)+脚+目玉。器・舟に見える体へ輪郭を出す */
	crabParts(clawColor, legColor) {
		const s = Math.min(this.b.w, this.b.h);
		[-1, 1].forEach((side) => {
			// 腕の付け根から前に出す大きな爪(上下2枚)
			this.cyl(s * .05, s * .07, s * .34, legColor, side * .44, .42, -this.b.d * .18, "crabArm", side * 1.05);
			const claw = this.ball(s * .14, clawColor, side * .56, .46, -this.b.d * .05, "crabClaw", [
				1.05,
				.9,
				.75
			]);
			claw.rotation.z = side * -.35;
			const pincer = this.cone(s * .07, s * .19, clawColor, side * .62, .62, -this.b.d * .05, "crabPincer", side * -.7);
			pincer.scale.z = .6;
			const pincer2 = this.cone(s * .055, s * .15, clawColor, side * .5, .63, -this.b.d * .05, "crabPincer", side * .45);
			pincer2.scale.z = .6;
			// 脚3本(横へ張り出す)
			for (let i = 0; i < 3; i++) {
				this.cyl(s * .024, s * .017, s * .32, legColor, side * .52, .3 - i * .1, -this.b.d * (.25 + i * .16), "crabLeg", side * (.85 + i * .18));
			}
			// 目玉(柄つき)
			this.cyl(s * .02, s * .02, s * .16, legColor, side * .13, .86, -this.b.d * .12, "crabEyeStalk", side * -.2);
			this.ball(s * .055, 0xffffff, side * .15, .95, -this.b.d * .1, "crabEye", [
				1,
				1,
				.7
			]);
			this.ball(s * .03, 2365984, side * .15, .95, -this.b.d * .1 + s * .035, "crabPupil", [
				1,
				1,
				.5
			]);
		});
	}
	/** 水しぶきの飛沫(しずく) */
	droplets(color, count = 7, yBase = .75) {
		const s = Math.min(this.b.w, this.b.h);
		for (let i = 0; i < count; i++) {
			const a = i / count * Math.PI * 2 + .4;
			const drop = this.cone(s * .04, s * .12, color, Math.cos(a) * .42, yBase + Math.sin(a) * .16, -this.b.d * .35, "droplet", -Math.cos(a) * .7);
			drop.material = bigFixMat(color, {
				opacity: .9,
				rough: .25
			});
			this.ball(s * .036, color, Math.cos(a) * .42, yBase + Math.sin(a) * .16 - .07, -this.b.d * .35, "dropletBall");
		}
	}
}
/** 材質の色を寄せる(素材モデルの明るさ・色味の補正)。個体ごとに複製済みの材質だけ触る */
function bigFixTint(model, fn) {
	model.traverse((o) => {
		if (!o || !o.isMesh || !o.material || o.userData && o.userData.nameFixProp) return;
		const mats = Array.isArray(o.material) ? o.material : [o.material];
		mats.forEach((m) => {
			if (m && m.color) fn(m.color, m);
		});
	});
}
function decorateBigFixModel(idx, evolved, model) {
	if (!model || typeof THREE === "undefined") return model;
	// 2026/12/21: ライブラリ素材姿はそのまま。手組み姿だけ飾る。
	if (typeof isLibraryModel === "function" && isLibraryModel(model)) return model;
	try {
		const p = new BigFixPainter(model);
		const s = Math.min(p.b.w, p.b.h);
		switch (idx) {
			case 1:
 // バースデーケーキ王: 本体に王冠・ろうそく・さくらんぼがあるため
			// big側で重ねない(2026/12/20 夜点検: 二重付け・浮き解消)
			break;
			case 9:
				// 羊羹将軍: 切り口の艶面+将軍の記号
				// 2026/12/20: 体を覆う切り口の板は除去し、顔+将軍の記号だけ
				// 本体に金色の目・眉・口があるため顔は重ねない(夜点検)
				p.generalGear(3810360, 1, evolved ? 2 : 1);
				break;
			case 13:
				// ココナッツ大将軍
				// 2026/12/24: ココナッツ素材+顔で完成しているため、軍帽等の
				// 後付け記号は付けない(素材そのまま+顔だけ)。
				void evolved;
				break;
			case 15:
 // ケガ二マン: 包帯は small 側の細いものだけ(2026/12/20 二重付け解消)
			break;
			case 16:
				// 水しぶきの分身: 飛沫+顔
				// 本体に白い目があるため顔は重ねない(夜点検)
				p.droplets(8378610, 4, .72);
				p.torus(s * .42, s * .035, 0xbfeefc, 0, .1, -p.b.d * .4, "splashRing").rotation.x = Math.PI / 2;
				break;
			case 17:
 // 海の精霊: 本体に白い目があるため顔は重ねない(夜点検)
			break;
			case 27:
 // うでぐるぐるソーセージ
			// 2026/12/21 全点検: 本体の輪と目に、連結輪+顔を重ねると二重顔に
			// なるため追加は外す
			break;
			case 29:
 // 溶岩ステーキ王: 本体にシェフ帽と焼き目があるため重ねない(夜点検)
			break;
			case 30:
 // くるくるクロワッサン
			// 2026/12/21 全点検: 素材の渦の前に的のような渦を重ねない
			break;
			case 33:
 // くいしんぼうバゲット
			// 2026/12/21 全点検: 本体に大口があるため切り込み・大口・舌の
			// 追加は外す(浮く白い棒に見えた)
			break;
			case 35:
			// 大あくびフランスパン将軍 / 目覚めの進化形
			case 73: {
				// 2026/12/21 全点検: 本体に眠い目・あくび口・Zzz・肩章があるため
				// 眠気一式の追加は外し、軍帽だけ残す
				void evolved;
				p.generalGear(idx === 73 ? 2371658 : 4862496, 1.02, idx === 73 ? 3 : 1);
				break;
			}
			case 36:
			case 37:
			case 38:
			// カニ衛兵隊長: 本体に爪・脚・目があるため重ねない(夜点検)
			case 39:
 // カニロード: 本体に爪・脚・目・王冠があるため重ねない(夜点検)
			break;
			case 40:
 // おにぎりロード: 本体に梅干し・金兜、小側に黄金記号があるため
			// big王冠は重ねない(2026/12/20 夜点検: 王冠二重解消)
			break;
			case 48:
				// 高野豆腐将軍
				// 2026/12/21 全点検: 豆腐面の板・気泡・顔の被せ付けは外し軍帽だけ
				p.generalGear(6967856, 1.02, 1);
				break;
			case 51: {
				bigFixTint(model, (c) => {
					// 白い綿の塊に見える色を、飴色(琥珀)へ寄せる
					if (c.r > .85 && c.g > .8 && c.b > .7) c.setHex(0xf0c070);
					else if (c.r > .7 && c.g > .65 && c.b > .55) c.setHex(0xe8a84e);
				});
				model.scale.multiplyScalar(1.12);
				// 龍のひげ状の細い束(左右へ何本も垂れる)
				[-1, 1].forEach((side) => {
					for (let i = 0; i < 2; i++) {
						const strand = p.cyl(s * .012, s * .018, s * (.3 + i * .05), 0xf6d492, side * (.14 + i * .05), .48 - i * .02, .1, "beardCandyStrand", side * (.3 + i * .12));
						strand.material = bigFixMat(0xf6d492, { rough: .3 });
					}
				});
				// 2026/12/21 全点検: 本体に角・顔があるため角と顔の追加は外す
				break;
			}
			case 68: {
				const comma = p.torus(s * .3, s * .13, 4864618, -.08, .55, .06, "vibrioComma", Math.PI * 1.45, 2.4);
				comma.material = bigFixMat(4864618, { rough: .4 });
				p.ball(s * .16, 5917306, .2, .38, .08, "vibrioHead", [
					1,
					1,
					.7
				]);
				p.ball(s * .07, 0xffffff, .2, .42, .16, "vibrioEye", [
					1,
					1,
					.5
				]);
				p.ball(s * .038, 1840168, .2, .42, .21, "vibrioPupil", [
					1,
					1,
					.5
				]);
				for (let i = 0; i < 3; i++) {
					p.torus(s * (.16 + i * .07), s * .018, 9075384, .42 + i * .1, .3 - i * .06, 0, "flagellum", Math.PI * .9, .8 + i * .5);
				}
				break;
			}
			case 75: {
				// 2026/12/21 全点検: 本体に扉・取っ手・霜があるため扉一式・顔・
				// 霜・飛沫の被せ付けは外す
				break;
			}
			case 84:
				// チーズケーキの精: 淡いチーズ色+ミントの葉+小さめ(ケーキ王と分ける)
				bigFixTint(model, (c) => {
					c.r = Math.min(1, c.r * 1.08);
					c.g = Math.min(1, c.g * 1.05);
					c.b *= .82;
				});
				model.scale.multiplyScalar(.92);
				[-1, 1].forEach((side) => {
					const leaf = p.ball(s * .11, 4168266, side * .12, 1.08, -p.b.d * .2, "mintLeaf", [
						1.5,
						.45,
						.8
					]);
					leaf.rotation.z = side * .55;
				});
				[
					[-.24, .4],
					[.2, .3],
					[.02, .58]
				].forEach(([x, y]) => {
					p.ball(s * .045, 0xe8c87a, x, y, .04, "cheeseHole", [
						1,
						1,
						.35
					]);
				});
				break;
			case 85:
				// バタークロワッサンぼうや: 小さく+バターを大きく(くるくると分ける)
				model.scale.multiplyScalar(.84);
				const butter = p.box(s * .4, s * .2, s * .34, 0xffe28a, 0, 1.1, -p.b.d * .12, "butterBlock", .18);
				butter.material = bigFixMat(0xffe28a, { rough: .35 });
				p.box(s * .42, s * .06, s * .36, 0xfff3bc, 0, .99, -p.b.d * .12, "butterMelt", .18);
				break;
			case 87: {
				bigFixTint(model, (_c, mat) => {
					if (mat.name === "mat12") {
						mat.transparent = true;
						mat.opacity = 0;
						mat.depthWrite = false;
					}
				});
				// 2026/12/21 全点検: 本体が鏡餅のため餅スタックと顔の追加は外す
				break;
			}
			// idx90 ジンジャーブレッド将軍は対象外: 飾りは small 側だけ
			// (2026/12/20 二重付け・白い二重顔を解消)
			default: break;
		}
		model.userData.bigFixIdx = idx;
	} catch (_e) {}
	return model;
}
/** idx で引いて生成関数を包む。名前文字列には依存しない */
function installBigFixModels() {
	const types = typeof ENEMY_TYPES !== "undefined" && Array.isArray(ENEMY_TYPES) ? ENEMY_TYPES : [];
	const targets = [
		1,
		9,
		13,
		15,
		16,
		17,
		27,
		29,
		30,
		33,
		35,
		36,
		37,
		38,
		39,
		40,
		48,
		51,
		68,
		73,
		75,
		84,
		85,
		87
	];
	targets.forEach((idx) => {
		const t = types[idx];
		if (!t) return;
		if (typeof t.build === "function" && !t.build.__bigFix) {
			const original = t.build;
			const wrapped = function(...args) {
				return decorateBigFixModel(idx, false, original.apply(this, args));
			};
			wrapped.__bigFix = idx;
			t.build = wrapped;
		}
		if (typeof t.evolvedBuild === "function" && !t.evolvedBuild.__bigFix) {
			const original = t.evolvedBuild;
			const wrapped = function(...args) {
				return decorateBigFixModel(idx, true, original.apply(this, args));
			};
			wrapped.__bigFix = idx;
			t.evolvedBuild = wrapped;
		}
	});
}
window.decorateBigFixModel = decorateBigFixModel;
window.installBigFixModels = installBigFixModels;
installBigFixModels();
