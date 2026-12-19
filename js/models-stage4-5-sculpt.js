/* Stage 4-5 character-specific sculpt recovery + refinement. */
(function installStage4To5SculptPass() {
	const w = window, T = THREE;
	if (!T || w.__stage4To5SculptPassInstalled) return;
	w.__stage4To5SculptPassInstalled = true;
	const material = (color, roughness = .65, metalness = 0) => new T.MeshStandardMaterial({
		color,
		roughness,
		metalness
	});
	const mesh = (g, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
		const m = new T.Mesh(geo, mat);
		m.position.set(x, y, z);
		m.rotation.set(rx, ry, rz);
		m.castShadow = true;
		m.receiveShadow = true;
		g.add(m);
		return m;
	};
	const sphere = (g, c, x, y, z, sx, sy, sz) => {
		const m = mesh(g, new T.SphereGeometry(1, 12, 10), material(c), x, y, z);
		m.scale.set(sx, sy, sz);
		return m;
	};
	const tube = (g, c, pts, r) => mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), 18, r, 7, false), material(c), 0, 0, 0);
	const wrap = (name, detail) => {
		const original = w[name];
		if (typeof original !== "function" || original.__sculpted45) return;
		const fn = function(...args) {
			const g = original.apply(this, args);
			if (g && g.add) detail(g);
			return g;
		};
		fn.__sculpted45 = true;
		w[name] = fn;
	};
	// Crabman: articulated abdomen plates, knuckle joints, shell ridges and whisker-like feelers.
	wrap("buildCrabMan", (g) => {
		for (let i = 0; i < 4; i++) {
			const y = .24 + i * .075;
			mesh(g, new T.BoxGeometry(.38 - i * .045, .045, .055), material(9318434, .58), 0, y, .2, 0, 0, 0);
		}
		for (const side of [-1, 1]) {
			sphere(g, 0xe56b43, side * .31, .37, .05, .1, .1, .1);
			tube(g, 0x9e3c2b, [
				[
					side * .2,
					.32,
					0
				],
				[
					side * .39,
					.25,
					.02
				],
				[
					side * .49,
					.35,
					.04
				]
			], .035);
		}
		for (let i = 0; i < 3; i++) mesh(g, new T.TorusGeometry(.14 + i * .035, .012, 5, 16, Math.PI * .65), material(0xffb071, .48), 0, .58, .02, 0, 0, (i - 1) * .18);
		tube(g, 5514526, [
			[
				-.08,
				.82,
				0
			],
			[
				-.16,
				.94,
				.02
			],
			[
				-.21,
				.96,
				.02
			]
		], .012);
		tube(g, 5514526, [
			[
				.08,
				.82,
				0
			],
			[
				.16,
				.94,
				.02
			],
			[
				.21,
				.96,
				.02
			]
		], .012);
	});
	wrap("buildCrabManEvolved", (g) => {
		mesh(g, new T.TorusGeometry(.48, .035, 7, 24), material(0xf2c36b, .3, .45), 0, .48, 0, Math.PI / 2);
		for (let i = 0; i < 3; i++) mesh(g, new T.ConeGeometry(.045, .18, 5), material(0xffd77a, .35, .3), -.16 + i * .16, .93, 0);
	});
	wrap("buildKeganiMan", (g) => {
		const hair = material(5976101, .92);
		for (let i = 0; i < 18; i++) {
			const a = i * 2.399, r = .34 + i % 3 * .035;
			const x = Math.cos(a) * r, z = Math.sin(a) * r;
			const h = .13 + i % 4 * .035;
			mesh(g, new T.ConeGeometry(.018, h, 4), hair, x, .55 + i % 5 * .07, z, Math.cos(a) * .55, 0, Math.sin(a) * .55);
		}
		for (let i = 0; i < 5; i++) mesh(g, new T.BoxGeometry(.36 - i * .035, .055, .06), material(7684398, .78), 0, .18 + i * .07, .25);
		for (const s of [-1, 1]) {
			sphere(g, 0x9a4b35, s * .38, .42, .05, .14, .12, .13);
			tube(g, 7025448, [
				[
					s * .28,
					.3,
					.05
				],
				[
					s * .48,
					.2,
					.08
				],
				[
					s * .57,
					.34,
					.1
				]
			], .055);
		}
	});
	wrap("buildKeganiManEvolved", (g) => {
		mesh(g, new T.TorusGeometry(.58, .045, 8, 24), material(0xe5b75b, .3, .5), 0, .52, 0, Math.PI / 2);
		for (let i = 0; i < 5; i++) mesh(g, new T.ConeGeometry(.055, .22, 5), material(0xeac16b, .32, .35), -.3 + i * .15, 1, .02);
	});
	// Water echo: layered translucent fins, suspended droplets and a clear flowing silhouette.
	wrap("buildWaterEcho", (g) => {
		const water = new T.MeshStandardMaterial({
			color: 8579060,
			roughness: .18,
			metalness: .12,
			transparent: true,
			opacity: .58
		});
		for (let i = 0; i < 3; i++) {
			const fin = mesh(g, new T.SphereGeometry(.24, 12, 10), water, -.2 + i * .2, .48 + i % 2 * .13, -.12);
			fin.scale.set(.38, 1.25, .22);
			fin.rotation.z = (i - 1) * .42;
		}
		for (let i = 0; i < 5; i++) {
			const a = i * 2.4;
			const d = sphere(g, 0xb9f6ff, Math.cos(a) * .34, .72 + i % 2 * .16, Math.sin(a) * .22, .035, .055, .035);
			d.material.transparent = true;
			d.material.opacity = .72;
		}
		tube(g, 0x9ceefa, [
			[
				-.35,
				.2,
				0
			],
			[
				-.5,
				.36,
				.02
			],
			[
				-.42,
				.55,
				.04
			]
		], .018);
		tube(g, 0x9ceefa, [
			[
				.32,
				.22,
				0
			],
			[
				.49,
				.39,
				.02
			],
			[
				.4,
				.58,
				.04
			]
		], .018);
	});
	wrap("buildWaterEchoEvolved", (g) => {
		mesh(g, new T.TorusGeometry(.48, .02, 6, 24), new T.MeshBasicMaterial({
			color: 0x9df4ff,
			transparent: true,
			opacity: .7
		}), 0, .55, 0, Math.PI / 2);
		sphere(g, 0xe3ffff, 0, 1.03, 0, .08, .1, .08);
	});
	// Sea spirit: pearl-shell chest ornament, coral crown, flowing water mantle and pearls.
	wrap("buildSeaSpirit", (g) => {
		const shell = material(0xf1d9cb, .28, .18);
		mesh(g, new T.SphereGeometry(.2, 16, 12), shell, 0, .72, .36).scale.set(.82, .72, .25);
		for (let i = 0; i < 5; i++) {
			const a = Math.PI + i * Math.PI / 4;
			mesh(g, new T.TorusGeometry(.12 + i * .018, .009, 5, 18, Math.PI * .7), material(0xf7c9d4, .35), Math.cos(a) * .13, .72 + Math.sin(a) * .12, .34, 0, 0, a);
		}
		const coral = material(0xff8c9c, .42);
		tube(g, 0xff9aa9, [
			[
				-.2,
				1.08,
				0
			],
			[
				-.28,
				1.23,
				0
			],
			[
				-.38,
				1.3,
				0
			]
		], .025);
		tube(g, 0xff9aa9, [
			[
				0,
				1.1,
				0
			],
			[
				.02,
				1.3,
				0
			],
			[
				.12,
				1.38,
				0
			]
		], .025);
		tube(g, 0xff9aa9, [
			[
				.2,
				1.08,
				0
			],
			[
				.28,
				1.23,
				0
			],
			[
				.38,
				1.29,
				0
			]
		], .025);
		tube(g, 7723244, [
			[
				-.34,
				.55,
				-.05
			],
			[
				-.52,
				.38,
				-.12
			],
			[
				-.43,
				.16,
				-.18
			]
		], .045);
		tube(g, 7723244, [
			[
				.34,
				.55,
				-.05
			],
			[
				.52,
				.38,
				-.12
			],
			[
				.43,
				.16,
				-.18
			]
		], .045);
		for (let i = 0; i < 7; i++) {
			const a = i * 2.399;
			sphere(g, 0xfff1dc, Math.cos(a) * .4, .35 + i % 3 * .17, Math.sin(a) * .25, .035, .035, .035);
		}
	});
	wrap("buildSeaSpiritEvolved", (g) => {
		mesh(g, new T.TorusGeometry(.64, .025, 7, 28), material(0xd4f7ff, .22, .25), 0, .66, 0, Math.PI / 2);
		for (let i = 0; i < 7; i++) {
			const a = i * Math.PI * 2 / 7;
			mesh(g, new T.ConeGeometry(.035, .18, 5), material(0xffb4c4, .35), Math.cos(a) * .32, 1.36, Math.sin(a) * .32);
		}
	});
})();
