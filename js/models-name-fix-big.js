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
/** モデルの外接箱(モデル座標)。モデル自体の scale を割り戻して子座標に合わせる */
function bigFixBox(model) {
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
	/** 将軍・元帥・大将の記号: 軍帽+肩章+勲章 */
	generalGear(capColor, y = 1, stars = 1) {
		const s = Math.min(this.b.w, this.b.h);
		const cap = this.cyl(s * .2, s * .23, s * .13, capColor, 0, y + .02, -this.b.d * .28, "generalCap");
		cap.scale.z = .85;
		this.box(s * .42, s * .035, s * .16, 2763315, 0, y - .045, -this.b.d * .28 + s * .14, "generalCapBrim");
		for (let i = 0; i < stars; i++) {
			this.ball(s * .032, 0xffd75e, (i - (stars - 1) / 2) * .09, y + .03, -this.b.d * .28 + s * .2, "generalStar", [
				1,
				1,
				.4
			]);
		}
		[-1, 1].forEach((side) => {
			const ep = this.box(s * .2, s * .045, s * .14, 0xf2c14e, side * .42, y - .16, -this.b.d * .3, "epaulette", side * -.18);
			ep.material = bigFixMat(0xf2c14e, {
				metal: .5,
				rough: .35
			});
			for (let i = 0; i < 3; i++) {
				this.cyl(s * .012, s * .012, s * .09, 0xf2c14e, side * (.42 + (i - 1) * .045), y - .23, -this.b.d * .3, "epauletteFringe");
			}
		});
		const medal = this.cyl(s * .055, s * .055, s * .025, 0xffd75e, .17, y - .34, .02, "medal", 0, Math.PI / 2);
		medal.material = bigFixMat(0xffd75e, {
			metal: .6,
			rough: .3
		});
		this.box(s * .05, s * .1, s * .02, 0xc23b4e, .17, y - .25, .01, "medalRibbon");
	}
	/** 王冠(大きめ) */
	crown(y = 1.02, r = .24) {
		const s = Math.min(this.b.w, this.b.h);
		const gold = bigFixMat(0xf2c14e, {
			metal: .55,
			rough: .32
		});
		const band = new THREE.Mesh(new THREE.CylinderGeometry(s * r, s * r * 1.05, s * .13, 18, 1, true), gold);
		this.add(band, 0, y, -this.b.d * .3, "crownBand");
		for (let i = 0; i < 6; i++) {
			const a = i / 6 * Math.PI * 2;
			const spike = new THREE.Mesh(new THREE.ConeGeometry(s * .05, s * .17, 8), gold);
			spike.position.set(this.b.cx + Math.sin(a) * s * r, this.b.baseY + (y + .09) * this.b.h, this.b.frontZ - this.b.d * .3 + Math.cos(a) * s * r);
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
			const claw = this.ball(s * .17, clawColor, side * .56, .46, -this.b.d * .05, "crabClaw", [
				1.05,
				.9,
				.75
			]);
			claw.rotation.z = side * -.35;
			const pincer = this.cone(s * .09, s * .24, clawColor, side * .62, .62, -this.b.d * .05, "crabPincer", side * -.7);
			pincer.scale.z = .6;
			const pincer2 = this.cone(s * .07, s * .19, clawColor, side * .5, .63, -this.b.d * .05, "crabPincer", side * .45);
			pincer2.scale.z = .6;
			// 脚3本(横へ張り出す)
			for (let i = 0; i < 3; i++) {
				this.cyl(s * .028, s * .02, s * .4, legColor, side * .52, .3 - i * .1, -this.b.d * (.25 + i * .16), "crabLeg", side * (.85 + i * .18));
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
			const drop = this.cone(s * .05, s * .16, color, Math.cos(a) * .42, yBase + Math.sin(a) * .16, -this.b.d * .35, "droplet", -Math.cos(a) * .7);
			drop.material = bigFixMat(color, {
				opacity: .9,
				rough: .25
			});
			this.ball(s * .045, color, Math.cos(a) * .42, yBase + Math.sin(a) * .16 - .07, -this.b.d * .35, "dropletBall");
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
	try {
		const p = new BigFixPainter(model);
		const s = Math.min(p.b.w, p.b.h);
		switch (idx) {
			case 1:
				// バースデーケーキ王: ろうそく3本+大きな王冠
				p.crown(1.06, .27);
				[
					-.3,
					0,
					.3
				].forEach((x, i) => {
					p.cyl(s * .035, s * .035, s * .3, [
						0xff8fb0,
						8376575,
						0xffd75e
					][i], x, 1.08, -p.b.d * .18, "candle");
					const flame = p.cone(s * .04, s * .13, 0xffa02e, x, 1.28, -p.b.d * .18, "candleFlame");
					flame.material = bigFixMat(0xffa02e, { emissive: 0xff8a1e });
				});
				break;
			case 9:
				// 羊羹将軍: 切り口の艶面+将軍の記号
				p.box(p.b.w * .62, p.b.h * .34, .03, 8007744, 0, .38, .015, "yokanCutFace");
				p.box(p.b.w * .62, p.b.h * .05, .035, 0xa85a68, 0, .52, .02, "yokanGloss");
				p.face(.66, .03);
				p.generalGear(3810360, 1, evolved ? 2 : 1);
				break;
			case 13:
				// マスクメロン将軍: 網目の前に顔+将軍の記号
				p.face(.58, .04);
				p.generalGear(4156206, 1.02, evolved ? 2 : 1);
				break;
			case 15:
				// ケガ二マン: 包帯を正面へ大きく
				p.box(p.b.w * .72, p.b.h * .16, .04, 0xf6f0e2, 0, .52, .03, "bandage", .22);
				p.box(p.b.w * .72, p.b.h * .16, .04, 0xefe4d0, 0, .52, .045, "bandage", -.22);
				p.box(s * .16, s * .16, .05, 0xffffff, .18, .52, .06, "bandagePad");
				p.box(s * .1, s * .035, .055, 0xe84a5f, .18, .52, .07, "bandageCross");
				p.box(s * .035, s * .1, .055, 0xe84a5f, .18, .52, .07, "bandageCross");
				break;
			case 16:
				// 水しぶきの分身: 飛沫+顔
				p.face(.55, .03, 1327710, 1731210);
				p.droplets(8378610, 8, .72);
				p.torus(s * .42, s * .035, 0xbfeefc, 0, .1, -p.b.d * .4, "splashRing").rotation.x = Math.PI / 2;
				break;
			case 17:
				// 海の精霊: 顔+波の冠+しぶき
				p.face(.62, .03, 932434, 1337994);
				[
					-.28,
					0,
					.28
				].forEach((x, i) => {
					p.torus(s * (.13 + (i === 1 ? .05 : 0)), s * .045, 0xeaf9ff, x, 1, -p.b.d * .3, "waveCrest", Math.PI * 1.15, .2);
				});
				p.droplets(0x9fe4f7, 7, .6);
				p.torus(s * .46, s * .04, 4175576, 0, .08, -p.b.d * .4, "waveBase").rotation.x = Math.PI / 2;
				break;
			case 27:
				// うでぐるぐるソーセージ: 連結した輪を正面へ
				for (let i = 0; i < 7; i++) {
					const a = i / 7 * Math.PI * 2;
					const seg = p.ball(s * .13, i % 2 ? 0xc44a38 : 0xd65a44, Math.cos(a) * .3, .48 + Math.sin(a) * .3, .05, "sausageLink", [
						1.25,
						.85,
						.7
					]);
					seg.rotation.z = a + Math.PI / 2;
				}
				p.face(.48, .14);
				break;
			case 29:
				// 溶岩ステーキ王: 焼き目+溶岩のひび+大きな王冠
				[
					-.24,
					0,
					.24
				].forEach((x) => {
					p.box(s * .07, p.b.h * .5, .03, 4858901, x, .45, .025, "grillMark", .5);
				});
				[
					[-.3, .28],
					[.05, .2],
					[.32, .34]
				].forEach(([x, y]) => {
					const crack = p.box(s * .2, s * .035, .035, 0xff6a1e, x, y, .04, "lavaCrack", .4);
					crack.material = bigFixMat(0xff6a1e, { emissive: 0xff4a00 });
				});
				p.crown(1.04, .26);
				break;
			case 30:
				// くるくるクロワッサン: 渦巻きを正面へ+少し大きく
				model.scale.multiplyScalar(1.1);
				p.torus(s * .24, s * .055, 9062934, 0, .5, .16, "croissantSwirl", Math.PI * 1.7, .6);
				p.torus(s * .13, s * .05, 0xa85f22, 0, .5, .2, "croissantSwirl", Math.PI * 1.7, 2.2);
				p.ball(s * .06, 0xe0a850, 0, .5, .24, "croissantSwirlCore", [
					1,
					1,
					.6
				]);
				break;
			case 33:
				// くいしんぼうバゲット: 切り込み+大きな口
				[
					-.32,
					-.11,
					.11,
					.32
				].forEach((x) => {
					p.box(s * .05, p.b.h * .42, .03, 0xf6e3bc, x, .72, .03, "baguetteSlash", .55);
				});
				const mouth = p.ball(s * .17, 6956056, .18, .34, .05, "bigMouth", [
					1.15,
					.95,
					.45
				]);
				mouth.material = bigFixMat(6956056, { rough: .8 });
				p.ball(s * .09, 0xe87a8a, .18, .28, .1, "tongue", [
					1.2,
					.55,
					.4
				]);
				[-.07, .07].forEach((dx) => {
					p.cone(s * .035, s * .09, 0xffffff, .18 + dx, .44, .1, "fang", Math.PI);
				});
				break;
			case 35:
			// 大あくびフランスパン将軍 / 目覚めの進化形
			case 73: {
				const awake = idx === 35 && evolved;
				p.face(.55, .04);
				if (!awake) {
					// 眠い目(閉じた弧)+あくびの丸い口+Zzz
					[-1, 1].forEach((side) => {
						p.torus(s * .06, s * .016, 2759700, side * .16, .57, .09, "sleepyEye", Math.PI, 0);
					});
					p.ball(s * .09, 6960168, 0, .36, .06, "yawnMouth", [
						.9,
						1.15,
						.45
					]);
					[
						[
							.34,
							.92,
							.07
						],
						[
							.44,
							1.06,
							.1
						],
						[
							.56,
							1.22,
							.13
						]
					].forEach(([x, y, r]) => {
						p.box(s * r, s * .03, .02, 4885192, x, y, .18, "zzz");
						p.box(s * r, s * .03, .02, 4885192, x, y - .07, .18, "zzz");
						p.box(s * r * 1.15, s * .028, .02, 4885192, x, y - .035, .18, "zzz", -.7);
					});
				} else {
					const sun = p.ball(s * .09, 0xffd75e, .42, 1.05, 0, "awakeSun");
					sun.material = bigFixMat(0xffd75e, { emissive: 0xffb02e });
				}
				p.generalGear(idx === 73 ? 2371658 : 4862496, 1.02, idx === 73 ? 3 : 1);
				break;
			}
			case 36:
			case 37:
			case 38: {
				const colors = [
					9067231,
					3832792,
					4173402
				];
				const claw = [
					0xb08ae8,
					6992112,
					7329930
				][idx - 36];
				p.crabParts(claw, colors[idx - 36]);
				p.generalGear(colors[idx - 36], 1.06, 1);
				break;
			}
			case 39:
				// カニロード: 大きな爪+王冠
				p.crabParts(0xe84a6a, 9053248);
				p.crown(1.1, .24);
				break;
			case 40: {
				const tri = new THREE.Mesh(new THREE.CylinderGeometry(s * .52, s * .52, s * .22, 3), bigFixMat(0xfdf8ec, { rough: .85 }));
				tri.rotation.x = Math.PI / 2;
				tri.rotation.z = Math.PI;
				p.add(tri, 0, .52, .02, "onigiriTriangle");
				p.box(s * .34, p.b.h * .34, .04, 2240542, 0, .3, .16, "onigiriNori");
				p.face(.66, .18);
				p.crown(1.08, .22);
				break;
			}
			case 48:
				// 高野豆腐将軍: 豆腐の面+顔+将軍の記号
				p.box(p.b.w * .66, p.b.h * .5, .03, 0xe8cf9a, 0, .45, .02, "tofuFace");
				[
					[-.2, .62],
					[.16, .34],
					[-.08, .26]
				].forEach(([x, y]) => {
					p.ball(s * .035, 0xc9a86a, x, y, .05, "tofuPore", [
						1,
						1,
						.4
					]);
				});
				p.face(.55, .06);
				p.generalGear(6967856, 1.02, 1);
				break;
			case 51: {
				bigFixTint(model, (c) => {
					// 白い綿の塊に見える色を、飴色(琥珀)へ寄せる
					if (c.r > .85 && c.g > .8 && c.b > .7) c.setHex(0xf0c070);
					else if (c.r > .7 && c.g > .65 && c.b > .55) c.setHex(0xe8a84e);
				});
				model.scale.multiplyScalar(1.28);
				// 龍のひげ状の細い束(左右へ何本も垂れる)
				[-1, 1].forEach((side) => {
					for (let i = 0; i < 5; i++) {
						const strand = p.cyl(s * .012, s * .02, s * (.55 + i * .07), 0xf6d492, side * (.14 + i * .05), .42 - i * .03, .1, "beardCandyStrand", side * (.35 + i * .13));
						strand.material = bigFixMat(0xf6d492, { rough: .3 });
					}
					p.cone(s * .05, s * .3, 0xd88a2e, side * .2, .92, -p.b.d * .2, "dragonHorn", side * -.35);
				});
				p.face(.66, .12, 6961680, 9062942, .15);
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
				p.box(p.b.w * .84, p.b.h * .88, .04, 0x9fc8de, 0, .5, .02, "freezerDoorFrame");
				p.box(p.b.w * .74, p.b.h * .78, .04, 0xd8ecf6, 0, .5, .045, "freezerDoor");
				p.box(p.b.w * .78, p.b.h * .04, .05, 0x9fc4d8, 0, .68, .05, "freezerDoorLine");
				p.cyl(s * .025, s * .025, p.b.h * .34, 6982304, .32, .5, .09, "freezerHandle");
				p.face(.8, .08, 1849930, 2779786, .15);
				[
					[-.28, .3],
					[.05, .22],
					[.26, .36],
					[-.12, .42]
				].forEach(([x, y]) => {
					for (let i = 0; i < 3; i++) {
						p.box(s * .13, s * .02, .02, 0xffffff, x, y, .08, "frostCrystal", i * Math.PI / 3);
					}
				});
				p.droplets(0xbfe8f7, 5, .95);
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
				// 三方の前に大きな餅の台座を足して立体感を出す
				p.cyl(s * .42, s * .46, s * .16, 0xfffaf0, 0, .1, -p.b.d * .25, "mochiBase");
				p.ball(s * .3, 0xfff6e8, 0, .3, -p.b.d * .25, "mochiLower", [
					1.25,
					.62,
					1
				]);
				p.ball(s * .22, 0xfffaf0, 0, .5, -p.b.d * .25, "mochiUpper", [
					1.2,
					.65,
					.95
				]);
				p.ball(s * .11, 0xf28c28, 0, .72, -p.b.d * .25, "mochiOrange");
				p.ball(s * .05, 4165434, .05, .83, -p.b.d * .25, "mochiLeaf", [
					1.4,
					.5,
					.8
				]);
				p.face(.42, .1);
				break;
			}
			case 90: {
				bigFixTint(model, (c) => {
					c.setRGB(1.9, 1.55, 1.2);
				});
				p.face(.8, .05, 0xffffff, 0xffffff, .13);
				[
					.62,
					.5,
					.38
				].forEach((y, i) => {
					p.ball(s * .045, [
						0xe84a5f,
						4173402,
						3832792
					][i], 0, y, .06, "icingButton", [
						1,
						1,
						.5
					]);
				});
				[-1, 1].forEach((side) => {
					for (let i = 0; i < 4; i++) {
						p.ball(s * .028, 0xffffff, side * (.3 + i * .055), .62 - i * .045, .04, "icingDots", [
							1,
							1,
							.5
						]);
						p.ball(s * .028, 0xffffff, side * (.14 + i * .02), .24 - i * .05, .04, "icingDots", [
							1,
							1,
							.5
						]);
					}
				});
				p.generalGear(8010270, 1.04, evolved ? 2 : 1);
				break;
			}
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
		87,
		90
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
