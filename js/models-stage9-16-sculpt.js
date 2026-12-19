/* =========================================================
Character-specific sculpt pass: stages 9, 11, 12, 14-16.
Adds identity geometry to each original builder without replacing
its silhouette, stats, animation hooks, or ally/enemy behavior.
Three.js r128 / classic-script compatible.
========================================================= */
(function installLateStageSculptPass() {
	const w = window;
	const T = window.THREE;
	if (!T || w.__lateStageSculptPassInstalled) return;
	w.__lateStageSculptPassInstalled = true;
	// 2026/12/07 軽量化: 同じ色・質感のマテリアルは1体の中では1つにまとめ、
	// 追加した装飾メッシュ同士を結合できるようにする (被弾フラッシュが
	// マテリアル単位で効くため、個体をまたいだ共有はしない)。
	let materialCache = new Map();
	const material = (color, roughness = .62, metalness = 0) => {
		const key = `${color}|${roughness}|${metalness}`;
		let m = materialCache.get(key);
		if (!m) {
			m = new T.MeshStandardMaterial({
				color,
				roughness,
				metalness
			});
			materialCache.set(key, m);
		}
		return m;
	};
	const mesh = (g, geo, mat, p, r = [
		0,
		0,
		0
	], s = [
		1,
		1,
		1
	]) => {
		const m = new T.Mesh(geo, mat);
		m.position.set(...p);
		m.rotation.set(...r);
		m.scale.set(...s);
		m.castShadow = true;
		m.receiveShadow = true;
		g.add(m);
		return m;
	};
	// 2026/12/07 軽量化: 小さな装飾球は分割数を下げても輪郭がほぼ変わらないため、
	// 大きさに応じて分割数を選ぶ (大きな球は従来寄りの分割を残す)。
	const orb = (g, color, p, s, rough = .62) => mesh(g, Math.max(s[0], s[1], s[2]) >= .15 ? new T.SphereGeometry(1, 14, 10) : new T.SphereGeometry(1, 10, 8), material(color, rough), p, [
		0,
		0,
		0
	], s);
	const bar = (g, color, p, s, r = [
		0,
		0,
		0
	], metal = 0) => mesh(g, new T.BoxGeometry(1, 1, 1), material(color, .48, metal), p, r, s);
	const ring = (g, color, p, radius, tube, rx = Math.PI / 2) => mesh(g, new T.TorusGeometry(radius, tube, 7, 22), material(color, .38, .3), p, [
		rx,
		0,
		0
	]);
	const spike = (g, color, p, radius, height, r = [
		0,
		0,
		0
	]) => mesh(g, new T.ConeGeometry(radius, height, 8), material(color, .55, .08), p, r);
	// 2026/12/07 軽量化: 細い管は分割数を下げても曲線の見た目がほぼ変わらない。
	const tube = (g, color, points, radius, rough = .65) => {
		const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
		const segments = radius >= .04 ? [20, 7] : [14, 6];
		return mesh(g, new T.TubeGeometry(curve, segments[0], radius, segments[1], false), material(color, rough), [
			0,
			0,
			0
		]);
	};
	const wrap = (name, detail) => {
		const original = w[name];
		if (typeof original !== "function" || original.__lateSculpted) return;
		const enhanced = function(...args) {
			const g = original.apply(this, args);
			if (g && typeof g.add === "function") {
				materialCache = new Map();
				const before = new Set(g.children);
				detail(g, args[0] || {});
				// 2026/12/07 軽量化: 追加した装飾だけを同じマテリアル同士で結合し、
				// 描画回数を減らす (本体側の目など、まばたき対象のメッシュには触らない)。
				const added = g.children.filter((c) => !before.has(c));
				if (added.length >= 2 && typeof w.mergeStaticPropMeshes === "function") {
					const tmp = new T.Group();
					added.forEach((c) => tmp.add(c));
					w.mergeStaticPropMeshes(tmp);
					[...tmp.children].forEach((c) => g.add(c));
				}
			}
			return g;
		};
		enhanced.__lateSculpted = true;
		w[name] = enhanced;
	};
	// STAGE 9 — each crab guard gets a different heraldic silhouette.
	wrap("buildCrabGuardOne", (g) => {
		const gold = material(0xd9ad55, .34, .62);
		for (let i = 0; i < 3; i++) bar(g, 0xb38b49, [
			-.22 + i * .22,
			.88,
			[
				.41,
				.465,
				.41
			][i]
		], [
			.055,
			.22,
			.035
		], [
			0,
			0,
			(i - 1) * .18
		], .4);
		orb(g, 2430254, [
			0,
			.38,
			-.28
		], [
			.22,
			.12,
			.18
		]);
		ring(g, 0xd9ad55, [
			0,
			.68,
			.02
		], .52, .018);
		spike(g, 0xd9ad55, [
			-.55,
			.76,
			.22
		], .11, .3, [
			0,
			0,
			.8
		]);
		mesh(g, new T.BoxGeometry(.13, .42, .08), gold, [
			.55,
			.62,
			-.02
		], [
			0,
			0,
			-.35
		]);
	});
	wrap("buildCrabGuardOneEvolved", (g) => {
		ring(g, 0xb99aff, [
			0,
			.88,
			0
		], .72, .025);
		for (let i = 0; i < 3; i++) spike(g, 0xcbb8ff, [
			-.3 + i * .3,
			1.15,
			-.08
		], .07, .25);
	});
	wrap("buildCrabGuardTwo", (g) => {
		ring(g, 8117503, [
			0,
			.68,
			0
		], .52, .022);
		for (let i = 0; i < 3; i++) orb(g, 7065599, [
			-.24 + i * .24,
			.93,
			[
				.37,
				.44,
				.37
			][i]
		], [
			.045,
			.045,
			.045
		], .22);
		spike(g, 9234175, [
			-.57,
			.76,
			.2
		], .075, .32, [
			0,
			0,
			.55
		]);
		spike(g, 9234175, [
			.57,
			.76,
			.2
		], .075, .32, [
			0,
			0,
			-.55
		]);
		bar(g, 2577527, [
			0,
			.34,
			-.38
		], [
			.34,
			.12,
			.06
		]);
	});
	wrap("buildCrabGuardTwoEvolved", (g) => {
		ring(g, 0x9beaff, [
			0,
			.91,
			0
		], .72, .025);
		orb(g, 0xb8f4ff, [
			0,
			1.23,
			0
		], [
			.12,
			.12,
			.12
		], .18);
	});
	wrap("buildCrabGuardThree", (g) => {
		// Banner with a raised leaf crest and stitched border.
		bar(g, 3235122, [
			.17,
			1.1,
			-.22
		], [
			.34,
			.38,
			.035
		], [
			0,
			0,
			-.12
		]);
		bar(g, 0xd7c46c, [
			.17,
			1.1,
			-.19
		], [
			.025,
			.36,
			.012
		]);
		for (let i = 0; i < 3; i++) orb(g, 0x9acb63, [
			.05 + i * .12,
			1.1,
			-.17
		], [
			.035,
			.035,
			.018
		]);
		tube(g, 8370253, [
			[
				-.18,
				.88,
				-.22
			],
			[
				-.04,
				1.04,
				-.22
			],
			[
				.08,
				1.2,
				-.22
			]
		], .018);
		ring(g, 0xb2d66a, [
			0,
			.67,
			0
		], .52, .018);
	});
	wrap("buildCrabGuardThreeEvolved", (g) => {
		bar(g, 0xd9e9a0, [
			.2,
			1.17,
			-.24
		], [
			.42,
			.48,
			.025
		], [
			0,
			0,
			-.18
		]);
		ring(g, 0x9edb73, [
			0,
			.95,
			0
		], .7, .025);
	});
	wrap("buildCrabLord", (g, opts) => {
		const gold = material(0xe7bf62, .3, .72);
		// Royal abdominal plates, layered pauldrons and a face guard.
		// 2026/12/03 修正(du): 腹板を甲羅の下の前面に出す(zは球面から計算。甲羅はy=0.678まで)。
		const plateZ = [
			.51,
			.61,
			.68,
			.735
		];
		for (let i = 0; i < 4; i++) bar(g, 8266051, [
			0,
			.34 + i * .095,
			plateZ[i]
		], [
			.42 - i * .045,
			.055,
			.035
		], [
			0,
			0,
			0
		]);
		for (const x of [-.92, .92]) {
			orb(g, 0x9b3154, [
				x,
				1.05,
				.18
			], [
				.28,
				.2,
				.25
			]);
			ring(g, 0xe7bf62, [
				x,
				1.05,
				.18
			], .23, .022);
			spike(g, 0xe7bf62, [
				x * 1.08,
				1.35,
				.08
			], .12, .34, [
				0,
				0,
				x < 0 ? .25 : -.25
			]);
		}
		bar(g, 0xe7bf62, [
			0,
			.98,
			.81
		], [
			.5,
			.1,
			.045
		], [
			0,
			0,
			0
		], .7);
		orb(g, opts?.ally ? 0x9a526c : 0xff3c54, [
			0,
			.98,
			.84
		], [
			.075,
			.075,
			.025
		], .2);
		tube(g, 5050409, [
			[
				-.38,
				.18,
				-.47
			],
			[
				-.3,
				-.02,
				-.52
			],
			[
				0,
				-.1,
				-.54
			],
			[
				.3,
				-.02,
				-.52
			],
			[
				.38,
				.18,
				-.47
			]
		], .045);
	});
	wrap("buildCrabLordEvolved", (g) => {
		ring(g, 0xffd77b, [
			0,
			1.02,
			0
		], 1.02, .035);
		for (let i = 0; i < 7; i++) {
			const a = i * Math.PI * 2 / 7;
			spike(g, 0xffe29a, [
				Math.cos(a) * .34,
				1.9,
				Math.sin(a) * .34
			], .08, .32);
		}
		orb(g, 0xff526b, [
			0,
			1.55,
			.72
		], [
			.13,
			.13,
			.04
		], .2);
	});
	// STAGE 11 — rice-ball monarch: nori, grains, pickled plum and ceremonial cord.
	wrap("buildOnigiriLord", (g, opts) => {
		// 2026/12/03 修正(du): 全部、回転した本体の正面(z=0.5*r(y))の前に出す。
		// r(y)=1.0+(y-0.225)/1.65*0.12(本体)。海苔の帯はy=0.48で半径1.177。
		const nori = material(1518886, .82);
		mesh(g, new T.SphereGeometry(1, 18, 14), nori, [
			0,
			.42,
			.53
		], [
			0,
			0,
			0
		], [
			.31,
			.2,
			.055
		]);
		for (let i = 0; i < 18; i++) {
			const x = (i % 6 - 2.5) * .075;
			const y = .62 + Math.floor(i / 6) * .055;
			orb(g, 0xffffff, [
				x,
				y,
				.53
			], [
				.012,
				.018,
				.009
			], .3);
		}
		// 2026/12/11 修正: 頬の赤い丸が間の抜けた印象だったため、帯の宝玉へ移した。
		orb(g, 0xb82e46, [
			.52,
			.6,
			.55
		], [
			.1,
			.08,
			.09
		], .28);
		// 三角の帯(本体と同じ向き。頂点が海苔の帯の頂点にそろう)。
		mesh(g, new T.TorusGeometry(1.25, .018, 8, 3), material(0xd9b86a, .38, .3), [
			0,
			.48,
			0
		], [
			Math.PI / 2,
			0,
			Math.PI / 6
		]);
		if (!opts?.ally) orb(g, 2758688, [
			-.52,
			.6,
			.55
		], [
			.035,
			.035,
			.018
		], .3);
	});
	// 2026/12/03 修正(du): 帯を三角にして海苔の帯(y=0.6で半径1.167)に巻く。宝珠を正面に出す。
	// トゲはy=1.08で口・ひげ・目に重なるので外す。R=1.08だと海苔の帯の中に入るので1.25にする。
	wrap("buildOnigiriLordEvolved", (g) => {
		mesh(g, new T.TorusGeometry(1.25, .025, 8, 3), material(0xf2d58a, .38, .3), [
			0,
			.6,
			0
		], [
			Math.PI / 2,
			0,
			Math.PI / 6
		]);
		orb(g, 0xff6576, [
			.58,
			.62,
			.55
		], [
			.09,
			.09,
			.09
		], .22);
	});
	// STAGE 12 — chestnut rider / mimic / bog creature.
	wrap("buildChestnutRiderBoss", (g, opts) => {
		const bronze = material(9196846, .42, .38);
		for (let i = 0; i < 5; i++) spike(g, 7026724, [
			-.28 + i * .14,
			.94,
			.02
		], .055, .2, [
			0,
			0,
			(i - 2) * .12
		]);
		ring(g, 0xd7a35b, [
			0,
			.52,
			0
		], .42, .024);
		bar(g, 4860964, [
			0,
			.26,
			.34
		], [
			.34,
			.12,
			.06
		]);
		for (const x of [-.28, .28]) {
			orb(g, 0x9b6337, [
				x,
				.48,
				.32
			], [
				.13,
				.17,
				.12
			]);
			orb(g, 0xd9b27a, [
				x,
				.5,
				.43
			], [
				.035,
				.05,
				.02
			], .35);
		}
		mesh(g, new T.CylinderGeometry(.035, .05, .52, 8), bronze, [
			.48,
			.78,
			-.08
		], [
			0,
			0,
			-.2
		]);
	});
	wrap("buildChestnutRiderBossEvolved", (g) => {
		ring(g, 0xffd88a, [
			0,
			.65,
			0
		], .72, .028);
		for (let i = 0; i < 6; i++) spike(g, 0xffd88a, [
			-.36 + i * .144,
			1.16,
			-.02
		], .06, .28);
	});
	wrap("buildStage12Mimic", (g) => {
		// Hinged-looking lid, teeth and brass corner guards.
		// 2026/12/03 修正(du): フタのバーをフタの上面(y=1.25)に載せ、金具・歯・宝珠をフタの前面(z=0.48)に出す。
		bar(g, 0x9d713d, [
			0,
			1.25,
			0
		], [
			.94,
			.08,
			.72
		], [
			0,
			0,
			0
		]);
		bar(g, 0xd5b36b, [
			-.43,
			.55,
			.47
		], [
			.12,
			.34,
			.05
		]);
		bar(g, 0xd5b36b, [
			.43,
			.55,
			.47
		], [
			.12,
			.34,
			.05
		]);
		for (let i = 0; i < 7; i++) spike(g, 0xffe7c2, [
			-.3 + i * .1,
			.73,
			.48
		], .035, .1, [
			Math.PI,
			0,
			0
		]);
		orb(g, 0xf1c75b, [
			0,
			.55,
			.47
		], [
			.1,
			.07,
			.035
		], .25);
	});
	wrap("buildStage12BogPool", (g) => {
		const slime = material(5405507, .28);
		for (let i = 0; i < 7; i++) {
			const a = i * Math.PI * 2 / 7;
			orb(g, 8632411, [
				Math.cos(a) * .4,
				.18 + i % 2 * .06,
				Math.sin(a) * .35
			], [
				.12,
				.08,
				.1
			], .25);
		}
		mesh(g, new T.TorusGeometry(.48, .025, 8, 32), slime, [
			0,
			.12,
			0
		], [
			Math.PI / 2,
			0,
			0
		]);
		for (let i = 0; i < 4; i++) orb(g, 0xd4e68b, [
			-.28 + i * .18,
			.28,
			.16
		], [
			.025,
			.025,
			.025
		], .18);
	});
	// STAGES 14-16 — snow sweets, squid, tofu and steamed dumpling identities.
	wrap("buildIceStrawberrySpirit", (g) => {
		// 2026/12/03 修正(du): 氷の粒を20面体(0.44,y方向1.15)@y=0.48の表面に載せる(zは表面から計算)。
		for (let i = 0; i < 13; i++) {
			const a = i * 2.4;
			const y = .25 + i % 4 * .13;
			const ox = Math.cos(a) * .26;
			const cross = .44 * Math.sqrt(Math.max(0, 1 - (y - .48) / .506 * ((y - .48) / .506)));
			const oz = Math.sqrt(Math.max(0, cross * cross - ox * ox)) + .005;
			orb(g, 0xfff0d8, [
				ox,
				y,
				oz
			], [
				.018,
				.028,
				.012
			], .28);
		}
		for (let i = 0; i < 5; i++) spike(g, 7387243, [
			-.16 + i * .08,
			.95,
			0
		], .045, .18, [
			0,
			0,
			(i - 2) * .2
		]);
		ring(g, 0xaeeaff, [
			0,
			.35,
			0
		], .43, .018);
	});
	wrap("buildSoftServeSlime", (g) => {
		tube(g, 0xfff4dc, [
			[
				0,
				.48,
				.2
			],
			[
				.14,
				.58,
				.2
			],
			[
				.12,
				.72,
				.2
			],
			[
				-.04,
				.81,
				.2
			],
			[
				-.13,
				.94,
				.2
			],
			[
				.02,
				1.04,
				.2
			]
		], .105, .28);
		ring(g, 0xd7a96a, [
			0,
			.2,
			0
		], .34, .025);
		for (let i = 0; i < 5; i++) orb(g, 0xf3c9d4, [
			-.2 + i * .1,
			.42,
			.28
		], [
			.018,
			.018,
			.018
		], .3);
	});
	wrap("buildIceHeadachePrincess", (g) => {
		const ice = material(0x9fe6ff, .2, .18);
		for (let i = 0; i < 7; i++) {
			const a = i / 7 * Math.PI * 2;
			spike(g, 0xc8f4ff, [
				Math.cos(a) * .32,
				1.12,
				Math.sin(a) * .25
			], .07, .34, [
				0,
				0,
				Math.cos(a) * .25
			]);
		}
		mesh(g, new T.TorusGeometry(.36, .035, 8, 28), ice, [
			0,
			.95,
			0
		], [
			Math.PI / 2,
			0,
			0
		]);
		orb(g, 6211824, [
			0,
			1.6,
			.27
		], [
			.09,
			.12,
			.035
		], .2);
		for (const x of [-.23, .23]) spike(g, 9167615, [
			x,
			.48,
			.2
		], .055, .28, [
			0,
			0,
			x < 0 ? .3 : -.3
		]);
	});
	wrap("buildDriedPersimmonGolem", (g) => {
		const stem = material(6505258, .8);
		mesh(g, new T.CylinderGeometry(.035, .055, .28, 7), stem, [
			0,
			1.02,
			0
		]);
		for (let i = 0; i < 6; i++) {
			const a = i * Math.PI / 3;
			tube(g, 0xc77a32, [
				[
					Math.cos(a) * .08,
					.9,
					.22 + Math.sin(a) * .04
				],
				[
					Math.cos(a) * .19,
					.66,
					.23 + Math.sin(a) * .04
				],
				[
					Math.cos(a) * .25,
					.4,
					.2 + Math.sin(a) * .04
				]
			], .018, .85);
		}
		ring(g, 0xe3a04d, [
			0,
			.38,
			0
		], .38, .02);
		orb(g, 4859928, [
			0,
			.7,
			.28
		], [
			.07,
			.035,
			.025
		], .4);
	});
	wrap("buildSurumen", (g) => {
		for (let i = 0; i < 8; i++) {
			const a = i / 8 * Math.PI * 2;
			tube(g, 0xe9d2b0, [
				[
					Math.cos(a) * .12,
					.42,
					Math.sin(a) * .1
				],
				[
					Math.cos(a) * .25,
					.2,
					Math.sin(a) * .22
				],
				[
					Math.cos(a) * .34,
					.05,
					Math.sin(a) * .3
				]
			], .027, .72);
		}
		for (let i = 0; i < 3; i++) bar(g, 7032125, [
			0,
			.62 + i * .1,
			.16
		], [
			.34 - i * .04,
			.025,
			.02
		], [
			0,
			0,
			.08
		]);
		orb(g, 2694427, [
			-.08,
			.76,
			.2
		], [
			.025,
			.045,
			.02
		], .25);
		orb(g, 2694427, [
			.08,
			.76,
			.2
		], [
			.025,
			.045,
			.02
		], .25);
	});
	wrap("buildKoyaTofuGeneral", (g) => {
		for (let i = 0; i < 4; i++) bar(g, 0xe9dfc7, [
			-.24 + i * .16,
			.42,
			.27
		], [
			.11,
			.28,
			.08
		], [
			0,
			0,
			(i - 1.5) * .08
		]);
		const crest = material(0xb28a48, .38, .55);
		mesh(g, new T.TorusGeometry(.25, .025, 8, 24), crest, [
			0,
			.95,
			0
		], [
			Math.PI / 2,
			0,
			0
		]);
		for (let i = 0; i < 3; i++) orb(g, 9202496, [
			-.13 + i * .13,
			.94,
			.03
		], [
			.025,
			.035,
			.025
		], .35);
	});
	wrap("buildAlmondTofuSprite", (g) => {
		orb(g, 0xf4e3c9, [
			0,
			.83,
			0
		], [
			.11,
			.09,
			.1
		], .25);
		// 2026/12/03 修正(du): 飾りを豆腐の箱(0.82x0.68x0.7)の面に載せる(光線で面までの距離を計算)。
		// 丸いリングは四角い箱に巻けないので外す。笑顔の管を前面(z=0.35)の前に出す。
		for (let i = 0; i < 6; i++) {
			const a = i * Math.PI / 3;
			const ca = Math.cos(a), sa = Math.sin(a);
			const d = Math.min(.41 / Math.abs(ca), .35 / Math.abs(sa));
			orb(g, 0xd9b7a2, [
				ca * (d + .01),
				.4,
				sa * (d + .01)
			], [
				.035,
				.035,
				.025
			], .35);
		}
		tube(g, 9198407, [
			[
				-.18,
				.23,
				.36
			],
			[
				0,
				.16,
				.36
			],
			[
				.18,
				.23,
				.36
			]
		], .012, .5);
	});
	wrap("buildXiaolongbaoBomb", (g) => {
		for (let i = 0; i < 8; i++) {
			const a = i * Math.PI / 4;
			tube(g, 0xe9d4ad, [
				[
					0,
					.9,
					.05
				],
				[
					Math.cos(a) * .1,
					1.02,
					.05
				],
				[
					Math.cos(a) * .22,
					.9,
					.05
				]
			], .018, .8);
		}
		orb(g, 9259317, [
			0,
			1.05,
			.05
		], [
			.06,
			.06,
			.06
		], .4);
		ring(g, 0xe9cfa4, [
			0,
			.38,
			0
		], .47, .022);
		// 2026/12/03 修正(du): オーブを球面に載せる(z=sqrt(0.44^2-x^2)+0.005)。
		for (let i = 0; i < 4; i++) {
			const ox = -.18 + i * .12;
			orb(g, 0xfff1d6, [
				ox,
				.56,
				Math.sqrt(Math.max(0, .44 * .44 - ox * ox)) + .005
			], [
				.015,
				.015,
				.012
			], .25);
		}
	});
	wrap("buildDragonBeardCandySpirit", (g) => {
		const sugar = material(0xffe6ef, .28);
		for (let i = 0; i < 9; i++) {
			const x = -.32 + i * .08;
			tube(g, 0xffe8f0, [
				[
					x,
					.75,
					.12
				],
				[
					x + (i % 2 ? .06 : -.06),
					.45,
					.15
				],
				[
					x * .72,
					.18,
					.2
				]
			], .012, .3);
		}
		mesh(g, new T.TorusGeometry(.2, .025, 7, 24), sugar, [
			.12,
			.84,
			-.5
		], [
			Math.PI / 2,
			0,
			0
		]);
		// 2026/12/03 修正(du): オーブを頭の前面(y=0.42)に載せる(zは頭の球面から計算)。
		for (let i = 0; i < 5; i++) {
			const ox = -.16 + i * .08;
			orb(g, 0xfff8fb, [
				ox,
				.42,
				.85 + .312 * Math.sqrt(Math.max(0, .654 - ox / .24 * (ox / .24))) + .005
			], [
				.025,
				.025,
				.025
			], .18);
		}
	});
})();
