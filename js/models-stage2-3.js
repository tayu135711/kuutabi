/* =========================================================
models-stage2-3.js — ステージ2(わがしのしま)+ステージ3(フルーツパーラーのしま)専用モンスター
2026/08/11: models.js(4499行)から分割
========================================================= */
/* ---------------------------------------------------------
ステージ2専用モンスター (わがしのしま) — 2026/07/25 追加
これまでステージ1のチョコドロップ/抹茶ロールを使い回していたのを、
和菓子テーマの専用モンスターに一新する。
--------------------------------------------------------- */
/** 大福おばけ (闇属性) */
function buildDaifukuGhost() {
	const g = new THREE.Group();
	// 2026/08/03 修正: 元の色(0xfaf3e6)が白すぎて背景に溶け込み見えづらかったため、
	// 大福らしい白さは残しつつ少しだけ影を落として視認性を上げる
	const bodyMat = new THREE.MeshStandardMaterial({
		color: 0xede0c8,
		flatShading: true,
		roughness: .9
	});
	const body = new THREE.Mesh(new THREE.SphereGeometry(.58, 14, 10), bodyMat);
	body.scale.set(1.05, .95, 1.05);
	body.position.y = .55;
	body.castShadow = true;
	g.add(body);
	// 視認性確保のための縁取り(アウトライン)
	g.add(addOutline(body));
	// てっぺんのつまみ (大福らしいひねり)
	const knot = new THREE.Mesh(new THREE.ConeGeometry(.09, .16, 6), bodyMat);
	knot.position.set(0, 1.05, 0);
	g.add(knot);
	// きなこ粉 (小さな点々。体の表面にまぶす。上半分の前面に)
	const kinakoMat = new THREE.MeshStandardMaterial({
		color: 0xe0c078,
		flatShading: true
	});
	for (let i = 0; i < 10; i++) {
		// 楕円体の表面に沿わせる(中心に置くと埋もれて見えなくなるため)
		const theta = (Math.random() - .5) * Math.PI * 1.1;
		const phi = .35 + Math.random() * .85;
		const sx = Math.sin(phi) * Math.sin(theta);
		const sy = Math.cos(phi);
		const sz = Math.sin(phi) * Math.cos(theta);
		const dot = new THREE.Mesh(new THREE.SphereGeometry(.02 + Math.random() * .015, 5, 5), kinakoMat);
		dot.position.set(sx * .609, .55 + sy * .551, sz * .609);
		dot.userData.polishPart = "daifuku-kinako";
		g.add(dot);
	}
	// 2026/12/03 修正(dg): 目と口が体の表面より内側にあって、正面から見えなかった。
	// 体は楕円体(半径0.609)なので、目・口は表面より少し前に出す。
	const eyeMat = new THREE.MeshBasicMaterial({ color: 2763306 });
	[-.15, .15].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 8), eyeMat);
		eye.position.set(ex, .58, .6);
		g.add(eye);
	});
	const mouth = new THREE.Mesh(new THREE.TorusGeometry(.06, .016, 6, 10, Math.PI), new THREE.MeshStandardMaterial({ color: 0xc8a878 }));
	mouth.position.set(0, .44, .6);
	mouth.rotation.z = Math.PI;
	g.add(mouth);
	// 桜の葉 (大福のしるし。てっぺんのひねりの横に1枚)
	const leafMat = new THREE.MeshStandardMaterial({
		color: 4885050,
		flatShading: true,
		roughness: .7
	});
	const leaf = new THREE.Mesh(new THREE.ConeGeometry(.13, .3, 4), leafMat);
	leaf.scale.set(1, 1, .35);
	leaf.position.set(.17, 1.08, .03);
	leaf.rotation.z = -.55;
	leaf.rotation.x = .15;
	leaf.castShadow = true;
	leaf.userData.polishPart = "daifuku-leaf";
	g.add(leaf);
	// ほっぺ (もちのやわらかさを出す)
	const cheekMat = new THREE.MeshBasicMaterial({
		color: 0xffb0c0,
		transparent: true,
		opacity: .6
	});
	[-.3, .3].forEach((cx, idx) => {
		const cheek = new THREE.Mesh(new THREE.CircleGeometry(.055, 10), cheekMat);
		cheek.position.set(cx, .5, .54);
		cheek.rotation.y = idx === 0 ? -.55 : .55;
		cheek.userData.polishPart = "daifuku-cheek";
		g.add(cheek);
	});
	// もちのしわ (下の方に1本、やわらかい丸みのしるし)
	const fold = new THREE.Mesh(new THREE.TorusGeometry(.56, .018, 6, 20), new THREE.MeshStandardMaterial({
		color: 0xd8c8a8,
		flatShading: true,
		transparent: true,
		opacity: .55
	}));
	fold.rotation.x = Math.PI / 2;
	fold.position.y = .32;
	fold.userData.polishPart = "daifuku-fold";
	g.add(fold);
	// 2026/12/09 変更: 丸い球状のキャラは手足なし(ユーザー指示)。内蔵の腕を外した。
	return g;
}
function buildDaifukuGhostEvolved() {
	const g = buildDaifukuGhost();
	addAuraRing(g, 9060320, .02, .75);
	// 黒蜜のつや (進化で贅沢な見た目に)
	const syrup = new THREE.Mesh(new THREE.SphereGeometry(.6, 12, 8), new THREE.MeshStandardMaterial({
		color: 2758672,
		flatShading: true,
		transparent: true,
		opacity: .55
	}));
	syrup.scale.set(1.08, .5, 1.08);
	syrup.position.y = .85;
	g.add(syrup);
	// 2026/12/03 追加(dg): 金粉 (進化のごうかさ。きなこの上に金色の粒を少し)
	const goldPowderMat = new THREE.MeshBasicMaterial({ color: 0xffd24a });
	for (let i = 0; i < 4; i++) {
		const theta = (Math.random() - .5) * Math.PI;
		const phi = .5 + Math.random() * .6;
		const sx = Math.sin(phi) * Math.sin(theta);
		const sy = Math.cos(phi);
		const sz = Math.sin(phi) * Math.cos(theta);
		const gp = new THREE.Mesh(new THREE.SphereGeometry(.02, 5, 5), goldPowderMat);
		gp.position.set(sx * .609, .55 + sy * .551, sz * .609);
		gp.userData.polishPart = "daifuku-gold-powder";
		g.add(gp);
	}
	return g;
}
/** たい焼き忍者 (炎属性) */
function buildTaiyakiNinja() {
	const g = new THREE.Group();
	// こんがりきつね色のたい焼き生地マテリアル
	const batterMat = new THREE.MeshStandardMaterial({
		color: 0xd48b3b,
		roughness: .65,
		flatShading: true
	});
	// 魚型のボディ
	const body = new THREE.Mesh(new THREE.SphereGeometry(.55, 14, 10), batterMat);
	body.scale.set(1.35, .85, .9);
	body.position.y = .55;
	body.castShadow = true;
	g.add(body);
	// しっぽ (尾びれ)
	const finMat = new THREE.MeshStandardMaterial({
		color: 0xb56f26,
		roughness: .6,
		flatShading: true
	});
	const tail = new THREE.Mesh(new THREE.ConeGeometry(.32, .4, 4), finMat);
	tail.rotation.z = Math.PI / 2;
	tail.position.set(-.8, .55, 0);
	tail.scale.set(1, 1, .35);
	tail.castShadow = true;
	g.add(tail);
	// 背びれ
	const finTop = new THREE.Mesh(new THREE.ConeGeometry(.16, .22, 4), finMat);
	finTop.position.set(.05, .95, 0);
	finTop.rotation.x = Math.PI;
	finTop.scale.set(1, 1, .3);
	g.add(finTop);
	// 2026/12/03 追加(dg): 焼き目の格子 (たい焼きのしるし。斜めの筋を前後に交差させる。
	// 体は楕円体なので、筋は表面より少し前に出して埋もれないようにする)
	const grillMat = new THREE.MeshStandardMaterial({
		color: 0x9a6420,
		flatShading: true,
		roughness: .6
	});
	[.49, -.49].forEach((z) => {
		[-.15, .15].forEach((x) => {
			[.6, -.6].forEach((rot) => {
				const strip = new THREE.Mesh(new THREE.BoxGeometry(.34, .035, .03), grillMat);
				strip.position.set(x, .55, z);
				strip.rotation.z = rot;
				strip.userData.polishPart = "taiyaki-grill";
				g.add(strip);
			});
		});
	});
	// 2026/12/03 追加(dg): 魚の口 (目の下に小さく。目と同じ顔の面に置く)
	const mouth = new THREE.Mesh(new THREE.TorusGeometry(.05, .012, 6, 10, Math.PI), new THREE.MeshStandardMaterial({ color: 8014362 }));
	mouth.position.set(.34, .43, .43);
	mouth.rotation.z = Math.PI;
	mouth.userData.polishPart = "taiyaki-mouth";
	g.add(mouth);
	// 2026/12/03 追加(dg): 腹びれ (下の方に小さく2枚)
	const finSideMat = new THREE.MeshStandardMaterial({
		color: 0xc87d2a,
		flatShading: true
	});
	[1, -1].forEach((side) => {
		const pfin = new THREE.Mesh(new THREE.ConeGeometry(.07, .18, 4), finSideMat);
		pfin.position.set(.22, .28, side * .42);
		pfin.rotation.x = side * 1.1;
		pfin.scale.set(1, 1, .4);
		pfin.userData.polishPart = "taiyaki-fin";
		g.add(pfin);
	});
	// 忍者の鉢巻 (結び目つき)
	const bandMat = new THREE.MeshStandardMaterial({
		color: 2039583,
		roughness: .8
	});
	const band = new THREE.Mesh(new THREE.BoxGeometry(.52, .09, .05), bandMat);
	band.position.set(.32, .66, .405);
	band.rotation.y = .35;
	g.add(band);
	// 鉢巻の結び目 (風になびくリボン)
	const ribbon1 = new THREE.Mesh(new THREE.BoxGeometry(.06, .22, .03), bandMat);
	ribbon1.position.set(.1, .72, -.45);
	ribbon1.rotation.z = .6;
	g.add(ribbon1);
	// 背中に背負ったあんこ手裏剣
	const shurikenMat = new THREE.MeshStandardMaterial({
		color: 4005137,
		roughness: .3,
		metalness: .2
	});
	const shuriken = new THREE.Mesh(new THREE.BoxGeometry(.18, .18, .04), shurikenMat);
	shuriken.position.set(-.25, .82, -.35);
	shuriken.rotation.set(.4, .3, .7);
	g.add(shuriken);
	// 鋭い眼光の目
	const eyeMat = new THREE.MeshBasicMaterial({ color: 2232576 });
	const eyeHlMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
	[-.13, .13].forEach((ex) => {
		// 2026/12/03 修正(du): 楕円体(0.7425,0.4675,0.495)@y=0.55の表面に載せる。
		// z=0.495*sqrt(1-(x/0.7425)^2)+0.01、ハイライトは表面+0.05。
		const exx = ex + .32;
		const eyeZ = .495 * Math.sqrt(Math.max(0, 1 - exx / .7425 * (exx / .7425))) + .01;
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.048, 8, 8), eyeMat);
		eye.position.set(exx, .55, eyeZ);
		g.add(eye);
		const hl = new THREE.Mesh(new THREE.CircleGeometry(.015, 6), eyeHlMat);
		const hlX = ex + .33;
		const hlZ = .495 * Math.sqrt(Math.max(0, 1 - hlX / .7425 * (hlX / .7425))) + .05;
		hl.position.set(hlX, .56, hlZ);
		g.add(hl);
	});
	return g;
}
function buildTaiyakiNinjaEvolved() {
	const g = buildTaiyakiNinja();
	g.scale.set(1.2, 1.2, 1.2);
	// 特上の金文字ハチマキ
	const goldBandMat = new THREE.MeshStandardMaterial({
		color: 0xe5a823,
		metalness: .6,
		roughness: .3
	});
	const goldPlaque = new THREE.Mesh(new THREE.BoxGeometry(.14, .08, .03), goldBandMat);
	goldPlaque.position.set(.32, .66, .46);
	g.add(goldPlaque);
	// 背中の二刀流 (黒漆鞘の忍者刀)
	const scabbardMat = new THREE.MeshStandardMaterial({
		color: 1118481,
		metalness: .4,
		roughness: .4
	});
	const hiltMat = new THREE.MeshStandardMaterial({
		color: 0xd4af37,
		metalness: .8,
		roughness: .2
	});
	[-.12, .12].forEach((offset, idx) => {
		const sword = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .55, 6), scabbardMat);
		sword.position.set(-.25 + offset, .75, -.38);
		sword.rotation.z = idx === 0 ? .7 : -.7;
		g.add(sword);
		const hilt = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .12, 6), hiltMat);
		hilt.position.set(-.25 + offset * 2.2, .95, -.38);
		hilt.rotation.z = idx === 0 ? .7 : -.7;
		g.add(hilt);
	});
	// 2026/12/03 追加(dg): 金の手裏剣 (特上の証。あんこ手裏剣の向かい側に)
	const goldShuriken = new THREE.Mesh(new THREE.BoxGeometry(.18, .18, .04), goldBandMat);
	goldShuriken.position.set(.15, .7, -.42);
	goldShuriken.rotation.set(.3, -.4, .9);
	goldShuriken.userData.polishPart = "taiyaki-gold-shuriken";
	g.add(goldShuriken);
	// 二尾化 (特上の証)
	const tail2 = new THREE.Mesh(new THREE.ConeGeometry(.24, .32, 4), new THREE.MeshStandardMaterial({
		color: 0xc87d2a,
		flatShading: true
	}));
	tail2.rotation.z = Math.PI / 2;
	tail2.position.set(-.85, .72, .18);
	tail2.scale.set(1, 1, .35);
	g.add(tail2);
	addAuraRing(g, 0xff6622, .025, .9);
	return wrapModelRootScale(g);
}
/** はなみ団子三兄弟 (自然属性) */
function buildMitarashiDangoTrio() {
	const g = new THREE.Group();
	const glazeMat = new THREE.MeshStandardMaterial({
		color: 9067048,
		flatShading: true,
		transparent: true,
		opacity: .12
	});
	const eyeMat = new THREE.MeshBasicMaterial({ color: 2763306 });
	// 2026/12/03 変更(dg): 三兄弟で色分け (下から よもぎ・プレーン・さくら)。
	// 三色(よもぎ・プレーン・さくら)がはなみ団子らしく見えるよう、つやは共通のままにする。
	const ballColors = [
		8368233,
		0xfff6e8,
		0xf28bb4
	];
	[
		.32,
		.72,
		1.12
	].forEach((y, bi) => {
		const dangoMat = new THREE.MeshStandardMaterial({
			color: ballColors[bi],
			flatShading: true
		});
		const ball = new THREE.Mesh(new THREE.SphereGeometry(.32, 12, 10), dangoMat);
		ball.position.y = y;
		ball.castShadow = true;
		ball.userData.polishPart = "dango-ball";
		g.add(ball);
		const glaze = new THREE.Mesh(new THREE.SphereGeometry(.335, 12, 10), glazeMat);
		glaze.position.y = y;
		g.add(glaze);
		[-.1, .1].forEach((ex) => {
			const eye = new THREE.Mesh(new THREE.SphereGeometry(.042, 6, 6), eyeMat);
			eye.position.set(ex, y + .02, .3);
			g.add(eye);
		});
		// 2026/12/03 変更(dg): 三兄弟で口を変える (下から にっこり・あーん・すました口)。
		// 顔が3つとも同じだと見分けがつかないため。
		if (bi === 0) {
			const mouth = new THREE.Mesh(new THREE.TorusGeometry(.035, .01, 5, 8, Math.PI), new THREE.MeshStandardMaterial({ color: 6961688 }));
			mouth.position.set(0, y - .08, .31);
			mouth.rotation.z = Math.PI;
			g.add(mouth);
		} else if (bi === 1) {
			const mouth = new THREE.Mesh(new THREE.CircleGeometry(.04, 10), new THREE.MeshStandardMaterial({ color: 6961688 }));
			mouth.position.set(0, y - .08, .31);
			g.add(mouth);
		} else {
			const mouth = new THREE.Mesh(new THREE.BoxGeometry(.07, .014, .01), new THREE.MeshStandardMaterial({ color: 6961688 }));
			mouth.position.set(0, y - .08, .31);
			g.add(mouth);
		}
	});
	// 2026/12/03 追加(dg): タレの垂れ (真ん中の団子から1滴)
	const drip = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 8), new THREE.MeshStandardMaterial({
		color: 9067048,
		flatShading: true
	}));
	drip.scale.set(1, 1.8, 1);
	drip.position.set(.14, .42, .18);
	drip.userData.polishPart = "dango-drip";
	g.add(drip);
	// 竹串
	const skewer = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, 1.5, 6), new THREE.MeshStandardMaterial({
		color: 0xc8a878,
		flatShading: true
	}));
	skewer.position.y = .7;
	g.add(skewer);
	// 2026/12/03 追加(dg): 串の先 (上だけとがらせる)
	const tip = new THREE.Mesh(new THREE.ConeGeometry(.035, .14, 6), new THREE.MeshStandardMaterial({
		color: 0xc8a878,
		flatShading: true
	}));
	tip.position.y = 1.5;
	tip.userData.polishPart = "dango-skewer-tip";
	g.add(tip);
	return g;
}
function buildMitarashiDangoTrioEvolved() {
	const g = buildMitarashiDangoTrio();
	addAuraRing(g, 5221967, .02, .6);
	const sesameMat = new THREE.MeshBasicMaterial({ color: 1710618 });
	[
		.32,
		.72,
		1.12
	].forEach((y) => {
		for (let i = 0; i < 4; i++) {
			const angle = Math.random() * Math.PI * 2;
			const sesame = new THREE.Mesh(new THREE.SphereGeometry(.018, 4, 4), sesameMat);
			// 2026/12/03 修正(dg): 以前は団子の中心から0.28の位置に置いていて、団子(半径0.32)の
			// 中にすっぽり埋もれて見えなかった。表面(0.315)に沿わせて見えるようにする。
			sesame.position.set(Math.cos(angle) * .315, y + (Math.random() - .5) * .1, Math.sin(angle) * .315);
			sesame.userData.polishPart = "dango-sesame";
			g.add(sesame);
		}
	});
	// 2026/12/03 追加(dg): 桜の花 (進化のしるし。一番上の団子のてっぺん、串のまわりに)
	const petalMat = new THREE.MeshBasicMaterial({ color: 0xffb0c0 });
	for (let i = 0; i < 5; i++) {
		const ang = i / 5 * Math.PI * 2;
		const petal = new THREE.Mesh(new THREE.SphereGeometry(.035, 6, 6), petalMat);
		petal.scale.set(1, .5, 1);
		petal.position.set(Math.cos(ang) * .09, 1.45, Math.sin(ang) * .09);
		petal.userData.polishPart = "dango-blossom";
		g.add(petal);
	}
	return g;
}
/** 羊羹将軍 (ステージ2ボス。闇属性) */
function buildYokanGeneral(opts = {}) {
	const g = new THREE.Group();
	const bodyMat = new THREE.MeshStandardMaterial({
		color: 4856352,
		flatShading: true,
		roughness: .4
	});
	const body = new THREE.Mesh(new THREE.BoxGeometry(1, 1.1, .7), bodyMat);
	body.position.y = .65;
	body.castShadow = true;
	g.add(body);
	// つや (羊羹らしい照り)
	const shine = new THREE.Mesh(new THREE.BoxGeometry(1.01, 1.11, .02), new THREE.MeshBasicMaterial({
		color: 0xffffff,
		transparent: true,
		opacity: .16
	}));
	shine.position.set(0, .65, .36);
	g.add(shine);
	// 兜
	const kabutoMat = new THREE.MeshStandardMaterial({
		color: 3811864,
		flatShading: true,
		metalness: .3,
		roughness: .5
	});
	const dome = new THREE.Mesh(new THREE.SphereGeometry(.42, 12, 8, 0, Math.PI * 2, 0, Math.PI * .55), kabutoMat);
	dome.position.y = 1.28;
	dome.castShadow = true;
	g.add(dome);
	const goldMat = new THREE.MeshStandardMaterial({
		color: 0xd4a838,
		metalness: .4,
		roughness: .4,
		flatShading: true
	});
	const crescent = new THREE.Mesh(new THREE.TorusGeometry(.28, .045, 6, 12, Math.PI), goldMat);
	crescent.position.set(0, 1.55, .05);
	crescent.rotation.x = Math.PI / 2;
	g.add(crescent);
	// 眉
	const browMat = new THREE.MeshStandardMaterial({ color: 1706504 });
	[-.16, .16].forEach((ex, idx) => {
		const brow = new THREE.Mesh(new THREE.BoxGeometry(.2, .05, .05), browMat);
		brow.position.set(ex, 1.08, .37);
		brow.rotation.z = idx === 0 ? .3 : -.3;
		g.add(brow);
	});
	// 2026/12/16 委任判断: 敵ボスの目は金色。味方表示(opts.ally)は落ち着いた色のまま
	const eyeMat = new THREE.MeshBasicMaterial({ color: opts.ally ? 2759184 : 0xffc94d });
	eyeMat.userData = { preserveBossEyeColor: !opts.ally };
	[-.16, .16].forEach((ex) => {
		// 2026/12/17 微調整(夜間点検): 目を大きくし、小さな口を足す
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.075, 10, 10), eyeMat);
		eye.position.set(ex, .98, .37);
		g.add(eye);
	});
	const mouth = new THREE.Mesh(new THREE.BoxGeometry(.18, .04, .04), new THREE.MeshStandardMaterial({
		color: 0xd8a878,
		flatShading: true
	}));
	mouth.position.set(0, .82, .37);
	g.add(mouth);
	// 背中の軍旗
	const pole = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 1, 6), new THREE.MeshStandardMaterial({ color: 5914664 }));
	pole.position.set(0, 1.3, -.4);
	g.add(pole);
	const flag = new THREE.Mesh(new THREE.BoxGeometry(.28, .4, .02), new THREE.MeshStandardMaterial({
		color: 9052192,
		flatShading: true
	}));
	flag.position.set(.16, 1.55, -.4);
	g.add(flag);
	return g;
}
function buildYokanGeneralEvolved(opts = {}) {
	const g = buildYokanGeneral(opts);
	addAuraRing(g, 9060320, .02, 1);
	const shoulder = new THREE.Mesh(new THREE.BoxGeometry(.25, .12, .4), new THREE.MeshStandardMaterial({
		color: 0xd4a838,
		metalness: .4,
		roughness: .4,
		flatShading: true
	}));
	shoulder.position.set(0, 1.05, 0);
	g.add(shoulder);
	return g;
}
/* ---------------------------------------------------------
ステージ3(フルーツパーラーのしま)専用モンスター (2026/07/28 追加)
--------------------------------------------------------- */
/** いちごスライム (水属性) */
function buildStrawberrySlime() {
	const g = new THREE.Group();
	const bodyMat = new THREE.MeshStandardMaterial({
		color: 0xff3f5f,
		flatShading: true
	});
	const body = new THREE.Mesh(new THREE.SphereGeometry(.5, 14, 12), bodyMat);
	body.scale.set(1, .85, 1);
	body.position.y = .42;
	body.castShadow = true;
	g.add(body);
	// つや
	const shine = new THREE.Mesh(new THREE.SphereGeometry(.13, 8, 8), new THREE.MeshBasicMaterial({
		color: 0xffffff,
		transparent: true,
		opacity: .5
	}));
	shine.position.set(-.2, .62, .32);
	g.add(shine);
	// 種つぶ
	const seedMat = new THREE.MeshBasicMaterial({ color: 0xffe066 });
	for (let i = 0; i < 10; i++) {
		const theta = Math.random() * Math.PI * 2;
		const phi = Math.random() * Math.PI * .6 + .15;
		const seed = new THREE.Mesh(new THREE.SphereGeometry(.028, 5, 5), seedMat);
		seed.position.set(Math.sin(phi) * Math.cos(theta) * .49, .42 + Math.cos(phi) * .41, Math.sin(phi) * Math.sin(theta) * .49);
		g.add(seed);
	}
	// ヘタ (葉っぱ5枚)
	const leafMat = new THREE.MeshStandardMaterial({
		color: 4889674,
		flatShading: true
	});
	for (let i = 0; i < 5; i++) {
		const angle = i / 5 * Math.PI * 2;
		const leaf = new THREE.Mesh(new THREE.ConeGeometry(.09, .22, 4), leafMat);
		leaf.position.set(Math.cos(angle) * .13, .85, Math.sin(angle) * .13);
		leaf.rotation.x = .5 * Math.cos(angle + Math.PI / 2);
		leaf.rotation.z = .5 * Math.sin(angle + Math.PI / 2);
		g.add(leaf);
	}
	// 目・ハイライト
	const eyeMat = new THREE.MeshBasicMaterial({ color: 2763306 });
	const hlMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
	[-.16, .16].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.065, 10, 10), eyeMat);
		eye.position.set(ex, .46, .44);
		g.add(eye);
		const hl = new THREE.Mesh(new THREE.SphereGeometry(.02, 6, 6), hlMat);
		hl.position.set(ex + .02, .49, .48);
		g.add(hl);
	});
	// 口
	const mouth = new THREE.Mesh(new THREE.TorusGeometry(.04, .011, 6, 10, Math.PI), new THREE.MeshBasicMaterial({ color: 0x9c1a30 }));
	mouth.position.set(0, .34, .5);
	mouth.rotation.x = Math.PI;
	g.add(mouth);
	// ほっぺ
	const blush = new THREE.MeshBasicMaterial({
		color: 0xffb0c0,
		transparent: true,
		opacity: .55
	});
	[-.34, .34].forEach((ex) => {
		const cheek = new THREE.Mesh(new THREE.CircleGeometry(.07, 12), blush);
		cheek.position.set(ex, .4, .4);
		cheek.rotation.y = ex < 0 ? -.7 : .7;
		g.add(cheek);
	});
	return g;
}
function buildStrawberrySlimeEvolved() {
	const g = buildStrawberrySlime();
	addAuraRing(g, 4172031, .02, .55);
	// つぶつぶがきらめく大粒の種を追加
	const bigSeedMat = new THREE.MeshBasicMaterial({ color: 0xfff2a0 });
	for (let i = 0; i < 4; i++) {
		const angle = i / 4 * Math.PI * 2;
		const seed = new THREE.Mesh(new THREE.SphereGeometry(.045, 6, 6), bigSeedMat);
		seed.position.set(Math.cos(angle) * .5, .5, Math.sin(angle) * .5);
		g.add(seed);
	}
	return g;
}
/** パイナップル鎧武者 (火属性) */
function buildPineappleWarrior() {
	const g = new THREE.Group();
	const bodyMat = new THREE.MeshStandardMaterial({
		color: 0xd9a52c,
		flatShading: true,
		roughness: .5
	});
	const body = new THREE.Mesh(new THREE.CylinderGeometry(.38, .44, .95, 12), bodyMat);
	body.position.y = .68;
	body.castShadow = true;
	g.add(body);
	// 鎧の菱形模様 (斜めの帯を2方向に交差させる)
	const plateMat = new THREE.MeshStandardMaterial({
		color: 0xb9821c,
		flatShading: true,
		roughness: .5
	});
	for (let row = 0; row < 3; row++) {
		for (let i = 0; i < 6; i++) {
			const angle = i / 6 * Math.PI * 2;
			[.5, -.5].forEach((dir) => {
				const strip = new THREE.Mesh(new THREE.BoxGeometry(.03, .32, .05), plateMat);
				const r = .41;
				strip.position.set(Math.cos(angle) * r, .35 + row * .3, Math.sin(angle) * r);
				strip.rotation.y = -angle;
				strip.rotation.z = dir * .9;
				g.add(strip);
			});
		}
	}
	// 葉の冠 (トゲトゲの葉っぱが上に広がる)
	const leafMat = new THREE.MeshStandardMaterial({
		color: 4164159,
		flatShading: true
	});
	for (let i = 0; i < 7; i++) {
		const angle = i / 7 * Math.PI * 2;
		const leaf = new THREE.Mesh(new THREE.ConeGeometry(.07, .5, 4), leafMat);
		const outward = i % 2 === 0 ? .55 : .3;
		leaf.position.set(Math.cos(angle) * outward * .3, 1.28, Math.sin(angle) * outward * .3);
		leaf.rotation.x = Math.cos(angle) * outward;
		leaf.rotation.z = Math.sin(angle) * outward;
		g.add(leaf);
	}
	// 脚
	const legMat = new THREE.MeshStandardMaterial({
		color: 9067036,
		flatShading: true
	});
	const builtInLegs = [];
	[-.16, .16].forEach((ex) => {
		const leg = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .24, 8), legMat);
		leg.position.set(ex, .12, 0);
		g.add(leg);
		builtInLegs.push(leg);
	});
	// 2026/12/03 追加(dg): この脚はモデル内蔵のもの。ensureModelArmNodes が同じ場所に
	// もう1組の脚を付けないよう、userData に登録する(トレーナーモデルと同じ決まり)。
	g.userData.legL = builtInLegs[0];
	g.userData.legR = builtInLegs[1];
	// りりしい眉+目
	const browMat = new THREE.MeshStandardMaterial({ color: 3810312 });
	[-.14, .14].forEach((ex, idx) => {
		const brow = new THREE.Mesh(new THREE.BoxGeometry(.15, .04, .04), browMat);
		brow.position.set(ex, .86, .36);
		brow.rotation.z = idx === 0 ? .35 : -.35;
		g.add(brow);
	});
	const eyeMat = new THREE.MeshBasicMaterial({ color: 2759176 });
	[-.14, .14].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 8), eyeMat);
		eye.position.set(ex, .78, .37);
		g.add(eye);
	});
	// 葉の剣 (右手側に構える)
	// 2026/12/09 修正(夜間監査): 剣を根元の軸で回るグループにし、武器パーツとして明示登録する。
	// 以前は登録上限で押し出され、剣が振られていなかった。
	const bladeMat = new THREE.MeshStandardMaterial({
		color: 4164159,
		flatShading: true
	});
	const leafSword = new THREE.Group();
	leafSword.position.set(.46, .3, .1);
	leafSword.rotation.z = -.7;
	const blade = new THREE.Mesh(new THREE.ConeGeometry(.07, .65, 4), bladeMat);
	blade.position.set(0, .3, 0);
	leafSword.add(blade);
	g.add(leafSword);
	g.userData.weaponMesh = leafSword;
	g.userData.weaponKind = "sword";
	return g;
}
function buildPineappleWarriorEvolved() {
	const g = buildPineappleWarrior();
	addAuraRing(g, 0xff5522, .02, .55);
	const shoulder = new THREE.Mesh(new THREE.BoxGeometry(.55, .1, .5), new THREE.MeshStandardMaterial({
		color: 0xffd24a,
		metalness: .3,
		roughness: .4,
		flatShading: true
	}));
	shoulder.position.y = 1.02;
	g.add(shoulder);
	return g;
}
/** ぶどう妖精トリオ (闇属性) */
function buildGrapeFairyTrio() {
	const g = new THREE.Group();
	const berryMat = new THREE.MeshStandardMaterial({
		color: 8146862,
		flatShading: true
	});
	const shineMat = new THREE.MeshBasicMaterial({
		color: 0xffffff,
		transparent: true,
		opacity: .45
	});
	const eyeMat = new THREE.MeshBasicMaterial({ color: 1710634 });
	const wingMat = new THREE.MeshStandardMaterial({
		color: 0xd8c8f0,
		flatShading: true,
		transparent: true,
		opacity: .75
	});
	const positions = [
		{
			x: -.3,
			z: .15,
			y: .42,
			s: 1
		},
		{
			x: .3,
			z: .15,
			y: .42,
			s: 1
		},
		{
			x: 0,
			z: -.2,
			y: .68,
			s: .85
		}
	];
	positions.forEach((p) => {
		const berry = new THREE.Mesh(new THREE.SphereGeometry(.26 * p.s, 12, 10), berryMat);
		berry.position.set(p.x, p.y, p.z);
		berry.castShadow = true;
		g.add(berry);
		const shine = new THREE.Mesh(new THREE.SphereGeometry(.06 * p.s, 6, 6), shineMat);
		shine.position.set(p.x - .1 * p.s, p.y + .1 * p.s, p.z + .2 * p.s);
		g.add(shine);
		[-.09, .09].forEach((ex) => {
			const eye = new THREE.Mesh(new THREE.SphereGeometry(.035 * p.s, 6, 6), eyeMat);
			eye.position.set(p.x + ex * p.s, p.y, p.z + .24 * p.s);
			g.add(eye);
		});
		// 羽
		[-1, 1].forEach((dir) => {
			const wing = new THREE.Mesh(new THREE.ConeGeometry(.09 * p.s, .22 * p.s, 3), wingMat);
			wing.position.set(p.x + dir * .24 * p.s, p.y + .08 * p.s, p.z);
			wing.rotation.z = dir * 1.1;
			wing.rotation.x = .3;
			g.add(wing);
		});
	});
	// つるとリーフ (3粒をつなぐ)
	const vineMat = new THREE.MeshStandardMaterial({
		color: 4881471,
		flatShading: true
	});
	const vine = new THREE.Mesh(new THREE.TorusGeometry(.22, .025, 6, 12, Math.PI * 1.3), vineMat);
	vine.position.set(0, .78, -.05);
	vine.rotation.x = Math.PI / 2.2;
	g.add(vine);
	const leaf = new THREE.Mesh(new THREE.ConeGeometry(.1, .2, 4), vineMat);
	leaf.position.set(0, .95, -.15);
	leaf.rotation.x = -.6;
	g.add(leaf);
	return g;
}
function buildGrapeFairyTrioEvolved() {
	const g = buildGrapeFairyTrio();
	// 2026/12/17 修正(見た目と名前の点検): 進化名はマスカットなのに紫のぶどうのままだった。
	// 実の色をマスカットの黄緑へ、羽も淡い緑へ寄せる(形・数値・手足なしは不変)。
	g.traverse((o) => {
		if (!o || !o.isMesh || !o.material || !o.material.color) return;
		const hex = o.material.color.getHex();
		if (hex === 8146862) o.material = o.material.clone(), o.material.color.setHex(0x9fd66a);
		else if (hex === 0xd8c8f0) o.material = o.material.clone(), o.material.color.setHex(0xd8f0c8);
	});
	addAuraRing(g, 8046415, .02, .6);
	const sparkleMat = new THREE.MeshBasicMaterial({ color: 0xffe9ff });
	for (let i = 0; i < 6; i++) {
		const angle = i / 6 * Math.PI * 2;
		const sparkle = new THREE.Mesh(new THREE.OctahedronGeometry(.03), sparkleMat);
		sparkle.position.set(Math.cos(angle) * .5, .55 + Math.random() * .3, Math.sin(angle) * .5);
		g.add(sparkle);
	}
	return g;
}
/** ココナッツ大将軍 (ステージ3ボス。GLB読み込み失敗時の手組みヤシ姿) */
function buildCoconutGeneral(opts = {}) {
	const g = new THREE.Group();
	// 承認姿の代替: 幹・葉には顔を付けず、手も付けない。大きな実3個だけに目を置く。
	const trunkMat = new THREE.MeshStandardMaterial({
		color: 9067060,
		flatShading: true,
		roughness: .9
	});
	const bandMat = new THREE.MeshStandardMaterial({
		color: 7291942,
		flatShading: true,
		roughness: .9
	});
	for (let i = 0; i < 6; i++) {
		const seg = new THREE.Mesh(new THREE.CylinderGeometry(.15 - i * .008, .17 - i * .008, .38, 9), i % 2 ? bandMat : trunkMat);
		seg.position.set(Math.sin(i * .42) * .08, .2 + i * .34, 0);
		seg.rotation.z = -.07;
		seg.castShadow = true;
		seg.receiveShadow = true;
		seg.userData.skipCharacterPolish = true;
		g.add(seg);
	}
	const leafMat = new THREE.MeshStandardMaterial({
		color: 4168266,
		flatShading: true,
		roughness: .85,
		side: THREE.DoubleSide
	});
	for (let i = 0; i < 7; i++) {
		const angle = i / 7 * Math.PI * 2 + .25;
		const leaf = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), leafMat);
		leaf.scale.set(.78, .1, .24);
		leaf.position.set(Math.cos(angle) * .62, 2.28 - Math.abs(Math.sin(angle)) * .08, Math.sin(angle) * .62);
		leaf.rotation.y = -angle;
		leaf.rotation.z = Math.cos(angle) * -.38;
		leaf.rotation.x = Math.sin(angle) * .38;
		leaf.castShadow = true;
		leaf.userData.skipCharacterPolish = true;
		g.add(leaf);
	}
	const colors = [
		0xc4742e,
		0xcd8038,
		0xbc6c2c
	];
	const positions = [
		[
			-.24,
			1.82,
			.15
		],
		[
			0,
			1.92,
			.19
		],
		[
			.25,
			1.81,
			.15
		]
	];
	const eyes = [];
	positions.forEach((pos, i) => {
		let nut = null;
		if (typeof window.makeCoconutNutModel === "function") {
			nut = window.makeCoconutNutModel(.17, colors[i], !!opts.phase2);
		} else {
			nut = new THREE.Group();
			const body = new THREE.Mesh(new THREE.SphereGeometry(.17, 18, 14), new THREE.MeshStandardMaterial({
				color: colors[i],
				flatShading: true,
				roughness: .85
			}));
			body.scale.set(1, .9, .92);
			body.castShadow = true;
			nut.add(body);
			[-1, 1].forEach((side) => {
				const eye = new THREE.Mesh(new THREE.SphereGeometry(.022, 10, 8), new THREE.MeshBasicMaterial({ color: opts.phase2 ? 12714e3 : 2102286 }));
				eye.scale.set(opts.phase2 ? 2.4 : .85, opts.phase2 ? .55 : 1.15, .45);
				eye.position.set(side * .063, .004, .145);
				eye.rotation.z = opts.phase2 ? side * .5 : 0;
				nut.add(eye);
				eyes.push(eye);
			});
		}
		nut.position.set(pos[0], pos[1], pos[2]);
		g.add(nut);
		(nut.userData?.coconutEyes || []).forEach((eye) => eyes.push(eye));
	});
	g.userData.coconutPhase2 = !!opts.phase2;
	// 葉の広がりで戦闘表示が潰れないよう、GLB版と近い実寸で正規化する。
	g.userData.measuredSize = {
		width: 2.2,
		height: 2.38,
		depth: 2.2,
		bottom: 0,
		centerX: 0
	};
	g.userData.foodGlbEyes = eyes;
	g.userData.setBlink = (blink) => {
		const squash = typeof blink === "number" ? blink : blink ? .12 : 1;
		eyes.forEach((eye) => {
			eye.scale.y = squash;
		});
	};
	const dummy = () => {
		const o = new THREE.Object3D();
		g.add(o);
		return o;
	};
	g.userData.armL = dummy();
	g.userData.armR = dummy();
	g.userData.legL = dummy();
	g.userData.legR = dummy();
	const head = new THREE.Object3D();
	head.position.set(0, 1.9, 0);
	g.add(head);
	g.userData.head = head;
	g.userData.headGroup = head;
	return g;
}
function buildCoconutGeneralEvolved(opts = {}) {
	// 進化形も素材姿とそろえ、オーラ輪・マント等の後付け記号は付けない。
	return buildCoconutGeneral(opts);
}
