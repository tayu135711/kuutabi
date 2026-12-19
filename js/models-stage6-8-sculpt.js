/* =========================================================
Stage 6-8 character-specific sculpt pass
Each builder receives a small set of identity-defining forms.
Deterministic placement; no random geometry; Three.js r128 compatible.
========================================================= */
(function installStage6To8SculptPass() {
	const w = window;
	const T = THREE;
	if (!T || w.__stage6To8SculptPassInstalled) return;
	w.__stage6To8SculptPassInstalled = true;
	const mat = (color, roughness = .72, metalness = 0) => new T.MeshStandardMaterial({
		color,
		roughness,
		metalness
	});
	const add = (g, geo, material, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
		const m = new T.Mesh(geo, material);
		m.position.set(x, y, z);
		m.rotation.set(rx, ry, rz);
		m.scale.set(sx, sy, sz);
		m.castShadow = true;
		m.receiveShadow = true;
		g.add(m);
		return m;
	};
	const sphere = (g, color, x, y, z, sx, sy, sz, rough = .72) => add(g, new T.SphereGeometry(1, 12, 10), mat(color, rough), x, y, z, 0, 0, 0, sx, sy, sz);
	const tube = (g, color, pts, radius, rough = .7) => {
		const curve = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2])));
		return add(g, new T.TubeGeometry(curve, Math.max(12, pts.length * 5), radius, 7, false), mat(color, rough), 0, 0, 0);
	};
	const cone = (g, color, x, y, z, radius, height, rotZ = 0) => add(g, new T.ConeGeometry(radius, height, 7), mat(color, .58), x, y, z, 0, 0, rotZ);
	const torus = (g, color, x, y, z, radius, tubeR, rx = Math.PI / 2) => add(g, new T.TorusGeometry(radius, tubeR, 7, 20), mat(color, .55), x, y, z, rx);
	const wrap = (name, detail) => {
		const original = w[name];
		if (typeof original !== "function" || original.__sculpted) return;
		const enhanced = function(...args) {
			const g = original.apply(this, args);
			if (g && typeof g.add === "function") detail(g, args[0] || {});
			return g;
		};
		enhanced.__sculpted = true;
		w[name] = enhanced;
	};
	// STAGE 6 — sushi / seafood: rice, batter, fish-flesh, roe and sea-urchin identities.
	wrap("buildSakeNigiriKid", (g) => {
		const salmon = mat(0xf27e62, .42);
		for (let i = 0; i < 4; i++) add(g, new T.TorusGeometry(.17, .012, 5, 18, Math.PI * .78), salmon, -.19 + i * .12, .666, .02, Math.PI / 2, 0, -.18);
		// 2026/12/17 修正(見た目と名前の点検): 緑の葉が大きく、正面からサーモンの切り身が
		// 見えず玉子にぎりのように見えていた。葉を小さく後ろへ寄せ、切り身を見せる。
		sphere(g, 2378554, 0, .74, -.14, .17, .03, .11);
		// 2026/12/03 修正(du): スカルプトの目は外す(ベースの目と二重になる)。
		tube(g, 3562048, [
			[
				-.25,
				.22,
				.02
			],
			[
				-.36,
				.12,
				.04
			],
			[
				-.39,
				.2,
				.06
			]
		], .025);
		tube(g, 3562048, [
			[
				.25,
				.22,
				.02
			],
			[
				.36,
				.12,
				.04
			],
			[
				.39,
				.2,
				.06
			]
		], .025);
	});
	wrap("buildSakeNigiriKidEvolved", (g) => {
		torus(g, 0xffd46a, 0, .93, 0, .22, .025);
		cone(g, 0xffd46a, 0, .91, 0, .11, .2);
	});
	wrap("buildTakoyakiBomber", (g) => {
		const leg = mat(9389346, .68);
		for (let i = 0; i < 4; i++) {
			const a = i * Math.PI / 2 + Math.PI / 4;
			tube(g, 0x9c4c2b, [
				[
					Math.cos(a) * .25,
					.25,
					Math.sin(a) * .25
				],
				[
					Math.cos(a) * .42,
					.17,
					Math.sin(a) * .42
				],
				[
					Math.cos(a) * .5,
					.08,
					Math.sin(a) * .5
				]
			], .035);
		}
		for (let i = 0; i < 3; i++) add(g, new T.TorusGeometry(.09, .018, 5, 14, Math.PI * .72), mat(0xf5dfb3, .4), -.13 + i * .13, .69, .17, 0, 0, .2);
		sphere(g, 4006164, 0, .32, .35, .075, .025, .018);
	});
	wrap("buildTakoyakiBomberEvolved", (g) => {
		torus(g, 0xff9b36, 0, .48, 0, .47, .018);
		for (let i = 0; i < 3; i++) cone(g, 0xffc34b, -.2 + i * .2, 1.02, .02, .035, .12);
	});
	wrap("buildMaguroIttachi", (g) => {
		const fin = mat(7609394, .55);
		add(g, new T.ConeGeometry(.16, .36, 4), fin, -.29, .48, 0, 0, 0, Math.PI / 2);
		add(g, new T.ConeGeometry(.12, .3, 4), fin, .29, .48, 0, 0, 0, -Math.PI / 2);
		for (let i = 0; i < 4; i++) add(g, new T.TorusGeometry(.16 + i * .025, .009, 4, 16, Math.PI * .7), mat(0xffc1c2, .45), 0, .32 + i * .1, .19, Math.PI / 2, 0, .1);
		// 2026/12/03 修正(du): スカルプトの目は外す(ベースの白目と二重になる)。
		tube(g, 2891046, [
			[
				.18,
				.2,
				.02
			],
			[
				.34,
				.12,
				.08
			],
			[
				.48,
				.18,
				.1
			]
		], .025);
	});
	wrap("buildMaguroIttachiEvolved", (g) => {
		torus(g, 0xd9e6ff, 0, .52, 0, .48, .018);
		sphere(g, 0xffd36a, 0, 1.08, 0, .08, .08, .08, .35);
	});
	wrap("buildEbiFrySoldier", (g) => {
		for (let i = 0; i < 5; i++) sphere(g, 0xd88c39, -.2 + i * .1, .48 + Math.sin(i * .7) * .08, .15, .075, .09, .12, .8);
		tube(g, 0x9f4528, [
			[
				-.34,
				.72,
				0
			],
			[
				-.47,
				.88,
				.03
			],
			[
				-.52,
				.98,
				.04
			]
		], .018);
		tube(g, 0x9f4528, [
			[
				-.25,
				.75,
				0
			],
			[
				-.28,
				.94,
				.04
			],
			[
				-.22,
				1.02,
				.04
			]
		], .018);
		cone(g, 0xe65b45, .44, .2, 0, .09, .22, -Math.PI / 2);
		// 2026/12/03 修正(du): スカルプトの目は外す(ベースの目と二重になる)。
	});
	wrap("buildEbiFrySoldierEvolved", (g) => {
		torus(g, 0xffd16a, -.3, .78, 0, .18, .025, 0);
		cone(g, 0xffe2a0, -.3, 1.04, 0, .08, .2);
	});
	wrap("buildIkuraSwarm", (g) => {
		const membrane = mat(0xffbd79, .28);
		tube(g, 0xffa04a, [
			[
				-.25,
				.4,
				.02
			],
			[
				-.12,
				.54,
				.03
			],
			[
				.02,
				.52,
				.04
			],
			[
				.18,
				.63,
				.02
			]
		], .012);
		tube(g, 0xffa04a, [
			[
				.18,
				.63,
				.02
			],
			[
				.28,
				.5,
				.02
			],
			[
				.12,
				.36,
				.02
			],
			[
				-.05,
				.32,
				.02
			]
		], .012);
		sphere(g, 0xffe2bd, 0, .8, 0, .045, .045, .045, .22);
		sphere(g, 0xffe2bd, -.27, .42, .1, .025, .025, .025, .22);
	});
	wrap("buildIkuraSwarmEvolved", (g) => {
		torus(g, 0xffd66b, 0, .52, 0, .48, .018);
		sphere(g, 0xfff2cf, 0, .95, 0, .09, .07, .09, .2);
	});
	wrap("buildUniKing", (g, opts) => {
		const shell = mat(5324893, .52);
		for (let i = 0; i < 8; i++) {
			const a = i * Math.PI / 4;
			sphere(g, 4930136, Math.cos(a) * .46, .72 + Math.sin(a) * .18, Math.sin(a) * .46, .11, .11, .11, .55);
		}
		torus(g, 0xb9a1d7, 0, .73, 0, .39, .018);
		for (let i = 0; i < 3; i++) sphere(g, 0xffd86b, -.18 + i * .18, 1.35, .02, .035, .05, .035, .3);
		if (!opts?.ally) {
			sphere(g, 0xff5b70, 0, .53, .58, .09, .025, .025, .3);
		}
	});
	wrap("buildUniKingEvolved", (g) => {
		torus(g, 0xffd36a, 0, .72, 0, .72, .025);
		sphere(g, 9168895, 0, 1.48, 0, .11, .11, .11, .22);
	});
	// STAGE 7 — grilled meat: char lines, folded wrappers, spice crust and butcher regalia.
	wrap("buildHambaguKid", (g) => {
		const char = mat(4860440, .9);
		// 2026/12/03 修正(du): 焼き目のバーをパティの前面(z=0.33)に載せ、短くする(長いと中に埋まる)。
		// 2026/12/10: 目に重なって見えたため、短くして目の下へ下げた。
		for (let i = 0; i < 4; i++) add(g, new T.BoxGeometry(.02, .12, .018), char, -.2 + i * .13, .37, .33, 0, 0, -.3);
		sphere(g, 7027749, -.36, .3, .02, .11, .12, .1);
		sphere(g, 7027749, .36, .3, .02, .11, .12, .1);
		// 2026/12/03 修正(du): スカルプトの目は外す(ベースの目と二重になる)。
		tube(g, 5974299, [
			[
				-.08,
				.31,
				.4
			],
			[
				0,
				.27,
				.44
			],
			[
				.08,
				.31,
				.4
			]
		], .014);
	});
	wrap("buildHambaguKidEvolved", (g) => {
		torus(g, 0xffb44d, 0, .48, 0, .46, .022);
		sphere(g, 0xffd477, 0, .94, 0, .1, .1, .1, .3);
	});
	wrap("buildGyozaNinja", (g) => {
		const pleat = mat(0xe5c58a, .82);
		for (let i = 0; i < 7; i++) {
			const x = -.24 + i * .08;
			sphere(g, 0xe5c58a, x, .62, .03, .035, .045, .035);
		}
		tube(g, 3679516, [
			[
				-.3,
				.35,
				.05
			],
			[
				-.43,
				.22,
				.12
			],
			[
				-.48,
				.12,
				.12
			]
		], .025);
		tube(g, 3679516, [
			[
				.3,
				.35,
				.05
			],
			[
				.43,
				.22,
				.12
			],
			[
				.48,
				.12,
				.12
			]
		], .025);
		// 2026/12/03 修正(du): スカルプトのハチマキは外す(体の上面y=0.60より上で浮く。直したベースのハチマキがある)。
		// 2026/12/03 修正(du): スカルプトの目は外す(ベースの目と二重になる)。
	});
	wrap("buildGyozaNinjaEvolved", (g) => {
		torus(g, 0x9cdbff, 0, .48, 0, .52, .02);
		cone(g, 2566966, 0, 1.02, 0, .12, .24);
	});
	wrap("buildKaraageBoss", (g) => {
		const crust = mat(0xd49a45, .88);
		for (let i = 0; i < 11; i++) {
			const a = i * 2.399;
			sphere(g, 0xe5b85e, Math.cos(a) * .32, .42 + i % 3 * .11, Math.sin(a) * .26, .055, .07, .05, .9);
		}
		for (let i = 0; i < 3; i++) sphere(g, 0xe0a850, -.18 + i * .18, .78, 0, .07, .055, .07);
		// 2026/12/03 修正(du): スカルプトの目は外す(ベースの円錐の目と二重になる)。
	});
	wrap("buildKaraageBossEvolved", (g) => {
		torus(g, 0xffcf6a, 0, .55, 0, .58, .025);
		sphere(g, 8074016, 0, 1.08, 0, .14, .08, .11);
	});
	wrap("buildSausageCoil", (g) => {
		tube(g, 9322026, [
			[
				-.34,
				.26,
				.05
			],
			[
				-.25,
				.48,
				.08
			],
			[
				-.08,
				.56,
				.08
			],
			[
				.1,
				.46,
				.08
			],
			[
				.26,
				.54,
				.05
			],
			[
				.36,
				.32,
				.02
			]
		], .055, .55);
		for (let i = 0; i < 5; i++) sphere(g, 0xe7a15a, -.24 + i * .12, .47 + Math.sin(i * 1.4) * .07, .14, .025, .018, .012, .4);
		// 2026/12/03 修正(du): スカルプトの目は外す(ベースの目と二重になる)。
	});
	wrap("buildSausageCoilEvolved", (g) => {
		torus(g, 0xe5bd78, 0, .48, 0, .48, .02);
		sphere(g, 0xf8d48a, 0, .86, 0, .09, .12, .09, .3);
	});
	wrap("buildShabuShabuYurari", (g) => {
		tube(g, 9362660, [
			[
				-.35,
				.8,
				0
			],
			[
				-.25,
				1.02,
				.02
			],
			[
				-.05,
				.9,
				.02
			],
			[
				.12,
				1.08,
				0
			],
			[
				.3,
				.84,
				0
			]
		], .018, .35);
		// 2026/12/03 修正(du): 横の管をシートの面に沿わせる(前の管はz=0.08〜0.12で浮いていた)。
		tube(g, 0xf0c1c1, [
			[
				-.32,
				.32,
				.02
			],
			[
				-.4,
				.2,
				.02
			],
			[
				-.42,
				.3,
				.02
			]
		], .025);
		tube(g, 0xf0c1c1, [
			[
				.32,
				.32,
				.02
			],
			[
				.4,
				.2,
				.02
			],
			[
				.42,
				.3,
				.02
			]
		], .025);
		sphere(g, 0xffe8cf, 0, .68, .25, .07, .04, .025, .25);
	});
	wrap("buildShabuShabuYurariEvolved", (g) => {
		torus(g, 0xa4f0ef, 0, .5, 0, .55, .02);
		sphere(g, 0x9ce7ee, 0, 1.15, 0, .1, .14, .08, .25);
	});
	wrap("buildLavaSteakKing", (g) => {
		const gold = mat(0xd8a64d, .35, .55);
		// 2026/12/03 修正(du): ハットの飾りをハットの前面(膨らみ)に載せる。
		for (let i = 0; i < 3; i++) add(g, new T.BoxGeometry(.11, .3, .07), gold, [
			-.17,
			0,
			.17
		][i], 1, [
			.2,
			.27,
			.2
		][i], 0, 0, (i - 1) * .22);
		for (let i = 0; i < 5; i++) add(g, new T.BoxGeometry(.025, .34, .02), mat(4858901, .9), -.28 + i * .14, .54, .46, 0, 0, -.3);
		tube(g, 8139295, [
			[
				-.42,
				.3,
				.02
			],
			[
				-.58,
				.18,
				.08
			],
			[
				-.6,
				.08,
				.1
			]
		], .06);
		tube(g, 8139295, [
			[
				.42,
				.3,
				.02
			],
			[
				.58,
				.18,
				.08
			],
			[
				.6,
				.08,
				.1
			]
		], .06);
		sphere(g, 0xff8b36, 0, 1.27, 0, .09, .12, .09, .3);
	});
	wrap("buildLavaSteakKingEvolved", (g) => {
		torus(g, 0xff7438, 0, .55, 0, .75, .028);
		cone(g, 0xffd16b, 0, 1.4, 0, .14, .3);
	});
	// STAGE 8 — bakery: laminated dough, scored crust, sugar, flour and baker's insignia.
	wrap("buildCroissantSwirl", (g) => {
		for (let i = 0; i < 5; i++) add(g, new T.TorusGeometry(.2 + i * .018, .012, 5, 18, Math.PI * .85), mat(0x9a5c26, .75), -.12 + i * .06, .43 + i * .025, .16, Math.PI / 2, 0, .22);
		cone(g, 0xc9863b, -.34, .35, 0, .11, .24, Math.PI / 2);
		cone(g, 0xc9863b, .34, .35, 0, .11, .24, -Math.PI / 2);
		sphere(g, 0xffe6a8, 0, .69, .02, .1, .035, .06, .25);
	});
	wrap("buildCroissantSwirlEvolved", (g) => {
		torus(g, 0xffd77b, 0, .48, 0, .48, .02);
		sphere(g, 0xfff0c0, 0, .88, 0, .09, .07, .09, .2);
	});
	wrap("buildMelonPanBoy", (g) => {
		const score = mat(0xb17b3c, .8);
		for (let i = -2; i <= 2; i++) {
			add(g, new T.TorusGeometry(.365, .009, 4, 18, Math.PI * .65), score, 0, .39, .03, Math.PI / 2, 0, i * .25);
		}
		// 2026/12/03 修正(du): 砂糖つぶを体の表面に載せる(z=sqrt(0.226^2-x^2)+0.005)。
		for (let i = 0; i < 5; i++) {
			const x = -.22 + i * .11;
			const sz = Math.sqrt(Math.max(0, .226 * .226 - x * x)) + .005;
			sphere(g, 0xfff0c9, x, .66, sz, .018, .012, .014, .3);
		}
		sphere(g, 5212994, 0, .73, -.12, .12, .035, .1, .8);
		// 2026/12/03 修正(du): スカルプトの目は外す(ベースの目と二重になる)。
	});
	wrap("buildMelonPanBoyEvolved", (g) => {
		torus(g, 0xffe29a, 0, .42, 0, .46, .02);
		cone(g, 4954708, 0, .88, -.08, .12, .22);
	});
	wrap("buildAnpanJizo", (g) => {
		const robe = mat(7028520, .88);
		// 2026/12/03 修正(du): 法衣を水平の前半分の帯にする(縦のリングは体の中に入る)。
		add(g, new T.TorusGeometry(.42, .055, 8, 20, Math.PI), robe, 0, .35, 0, Math.PI / 2, 0, 0);
		// 2026/12/03 修正(du): 数珠を体の表面に載せる(zは球面から計算)。
		for (let i = 0; i < 7; i++) {
			const a = Math.PI * .15 + i * Math.PI * .7 / 6;
			const bx = Math.cos(a) * .3, by = .28 + Math.sin(a) * .14;
			const bz = Math.sqrt(Math.max(0, .4 * .4 * (1 - (by - .34) / .34 * ((by - .34) / .34)) - bx * bx)) + .01;
			sphere(g, 0xd8b36b, bx, by, bz, .025, .025, .025, .35);
		}
		sphere(g, 5906711, 0, .65, .2, .045, .035, .025, .4);
		tube(g, 7028520, [
			[
				-.24,
				.24,
				.3
			],
			[
				-.12,
				.16,
				.33
			],
			[
				0,
				.18,
				.33
			],
			[
				.12,
				.16,
				.33
			],
			[
				.24,
				.24,
				.3
			]
		], .045);
	});
	wrap("buildAnpanJizoEvolved", (g) => {
		torus(g, 0xe7c77b, 0, .34, 0, .52, .02);
		sphere(g, 0xffe3a0, 0, .88, 0, .1, .1, .1, .3);
	});
	wrap("buildGluttonBaguette", (g) => {
		const crust = mat(9196585, .82);
		// 2026/12/03 修正(du): クラストをバゲットの前面に載せる(前は体の上0.58で浮いていた)。
		for (let i = -2; i <= 2; i++) add(g, new T.BoxGeometry(.08, .04, .06), crust, i * .22, .44, .11, 0, 0, -.22);
		tube(g, 5976088, [
			[
				-.35,
				.28,
				.1
			],
			[
				-.48,
				.17,
				.18
			],
			[
				-.55,
				.22,
				.16
			]
		], .035);
		tube(g, 5976088, [
			[
				.35,
				.28,
				.1
			],
			[
				.48,
				.17,
				.18
			],
			[
				.55,
				.22,
				.16
			]
		], .035);
		sphere(g, 3938834, .35, .32, .19, .075, .045, .025, .3);
	});
	wrap("buildGluttonBaguetteEvolved", (g) => {
		torus(g, 0xf1d18a, 0, .42, 0, .52, .02);
		sphere(g, 0xffe4aa, 0, .84, 0, .1, .08, .08, .3);
	});
	wrap("buildPretzelKnight", (g) => {
		const steel = mat(0x9da8b4, .38, .58);
		add(g, new T.BoxGeometry(.16, .32, .06), steel, -.36, .43, .03, 0, 0, -.18);
		add(g, new T.BoxGeometry(.16, .32, .06), steel, .36, .43, .03, 0, 0, .18);
		torus(g, 0xe9c987, 0, .44, .1, .14, .025, 0);
		for (let i = 0; i < 3; i++) sphere(g, 0xf6e7c4, -.12 + i * .12, .7, .13, .025, .025, .02, .25);
	});
	wrap("buildPretzelKnightEvolved", (g) => {
		torus(g, 0xc9eaff, 0, .48, 0, .58, .022);
		cone(g, 0xc4d6e8, 0, 1.02, 0, .13, .28);
	});
	wrap("buildYawningBaguetteGeneral", (g) => {
		const gold = mat(0xd5ad58, .32, .62);
		add(g, new T.BoxGeometry(.55, .12, .1), gold, 0, 1.03, .18);
		for (let i = 0; i < 5; i++) cone(g, 0xe7c56d, -.24 + i * .12, 1.17, .18, .035, .12);
		tube(g, 5582877, [
			[
				-.25,
				.72,
				.25
			],
			[
				-.14,
				.66,
				.29
			],
			[
				0,
				.7,
				.3
			],
			[
				.14,
				.66,
				.29
			],
			[
				.25,
				.72,
				.25
			]
		], .035);
		// 2026/12/03 修正(du): スカルプトの目は外す(ベースの目と二重になる)。
		// 2026/12/03 修正(du): 金の板を体の前面に載せる(前は体の中)。
		add(g, new T.BoxGeometry(.12, .2, .09), gold, -.42, .75, .28, -.32, 0, -.15);
		add(g, new T.BoxGeometry(.12, .2, .09), gold, .42, .75, .28, -.32, 0, .15);
	});
	wrap("buildYawningBaguetteGeneralEvolved", (g) => {
		torus(g, 0xffe0a0, 0, .68, 0, .92, .025);
		sphere(g, 0xfff0c2, 0, 1.35, 0, .12, .12, .12, .2);
	});
})();
