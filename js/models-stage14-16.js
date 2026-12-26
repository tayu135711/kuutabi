/* =========================================================
models-stage14-16.ts — ステージ14(雪)+ステージ15(砂漠)+ステージ16(龍)専用モンスター
2026/09/13 新規追加。

★このファイルの現在地(引き継ぎメモ)★
・各ステージの雑魚2体+ボス1体(計9体)の3Dモデルを実装する。
・ENEMY_TYPESへの登録は未実施。ステージ14〜16自体がまだSTAGESに無く、
baseHp/atk/catchMod/ultimateEffect等の設定と一緒に追加する。
・tsconfig.json の include と src/main.ts の legacyScripts 配列には
このファイルを追加済み(models-stage12.tsの直後、models-enemy-types.tsの直前)。
・opts.ally の使い分け(野生時は目が赤い/怖い、なかまになったら落ち着いた色)は
既存の羊羹将軍(buildYokanGeneral)などのボス級モンスターの慣習に合わせている。
・Evolved版(buildXxxEvolved)は未実装。ENEMY_TYPES登録時に既存の
「addAuraRingを足すだけ」パターンで追加する想定。
========================================================= */
/* ---------------------------------------------------------
ステージ14専用モンスター (ゆきのしま/かき氷・アイスクリーム系)
2026/09/13 追加。曲(雪ステージ.mp3, 143BPMと速いが音色は暗くくぐもった質感)の
分析結果から「静かで綺麗な雪山」ではなく「速い・不穏・見通しが悪い」方向で
世界観を作る方針(本人と合意済み)。
--------------------------------------------------------- */
/**
* こおりいちごの精 (水属性想定)
* かき氷のいちごシロップが人格化したような、半透明の赤いゼリー状の精霊。
* 豆知識: かき氷のシロップは色・名前が違っても中身の香料はほぼ同じ(レモン風味+着色料の違いだけ)。
*/
function buildIceStrawberrySpirit(opts = {}) {
	const g = new THREE.Group();
	// 半透明の氷いちごゼリー本体(氷らしい透明感を出すためtransparent+opacity)
	const bodyMat = new THREE.MeshStandardMaterial({
		color: 0xe8455f,
		flatShading: true,
		roughness: .25,
		transparent: true,
		opacity: .78
	});
	const body = new THREE.Mesh(new THREE.IcosahedronGeometry(.44, 1), bodyMat);
	body.scale.set(1, 1.15, 1);
	body.position.y = .48;
	body.castShadow = true;
	g.add(body);
	// 氷の欠片(本体から角度をつけて突き出す、氷感の演出)
	const iceMat = new THREE.MeshStandardMaterial({
		color: 0xcfefff,
		flatShading: true,
		roughness: .15,
		metalness: .05,
		transparent: true,
		opacity: .85
	});
	const shardAngles = [
		[
			.32,
			.7,
			.1,
			.5
		],
		[
			-.34,
			.55,
			-.15,
			-.6
		],
		[
			.05,
			.85,
			-.3,
			.9
		]
	];
	shardAngles.forEach(([dx, dy, dz, rot]) => {
		const shard = new THREE.Mesh(new THREE.ConeGeometry(.07, .26, 5), iceMat);
		shard.position.set(dx, dy, dz);
		shard.rotation.z = rot;
		shard.castShadow = true;
		g.add(shard);
	});
	// てっぺんの本物のいちご(かき氷のトッピングらしさ)
	const berryMat = new THREE.MeshStandardMaterial({
		color: 0xd6304a,
		flatShading: true,
		roughness: .5
	});
	const berry = new THREE.Mesh(new THREE.ConeGeometry(.14, .2, 8), berryMat);
	berry.position.y = .98;
	berry.rotation.x = Math.PI;
	berry.castShadow = true;
	g.add(berry);
	const calyxMat = new THREE.MeshStandardMaterial({
		color: 3832372,
		flatShading: true
	});
	for (let i = 0; i < 5; i++) {
		const leaf = new THREE.Mesh(new THREE.ConeGeometry(.035, .09, 4), calyxMat);
		const angle = i / 5 * Math.PI * 2;
		leaf.position.set(Math.cos(angle) * .06, 1.06, Math.sin(angle) * .06);
		leaf.rotation.x = Math.PI * .15;
		g.add(leaf);
	}
	// 目(opts.ally: 野生時は少し冷たい印象の水色、なかま後は柔らかい色)
	const eyeMat = new THREE.MeshBasicMaterial({ color: opts.ally ? 2763306 : 1718874 });
	[-.16, .16].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 8), eyeMat);
		eye.position.set(ex, .5, .4);
		g.add(eye);
	});
	// シロップのしずく(下にぽたりと垂れる演出)
	const dripMat = new THREE.MeshStandardMaterial({
		color: 0xd6304a,
		flatShading: true,
		transparent: true,
		opacity: .7
	});
	const drip = new THREE.Mesh(new THREE.ConeGeometry(.05, .14, 6), dripMat);
	drip.position.set(.1, .02, .32);
	drip.rotation.x = Math.PI;
	g.add(drip);
	return g;
}
/**
* ソフトクリーム・スライム (ステージ14雑魚/水属性想定)
* 雪山で溶けかけたソフトクリームが、コーンを引きずって歩き出した姿。
*/
function buildSoftServeSlime(opts = {}) {
	const g = new THREE.Group();
	const coneMat = new THREE.MeshStandardMaterial({
		color: 0xc98a4a,
		flatShading: true,
		roughness: .9
	});
	const cone = new THREE.Mesh(new THREE.ConeGeometry(.34, .62, 8), coneMat);
	cone.position.y = .34;
	cone.rotation.x = Math.PI;
	cone.castShadow = true;
	g.add(cone);
	const creamMat = new THREE.MeshStandardMaterial({
		color: 0xfff1d8,
		flatShading: true,
		roughness: .38,
		metalness: .02
	});
	const scoops = [
		{
			x: 0,
			y: .68,
			z: 0,
			r: .32
		},
		{
			x: -.13,
			y: .89,
			z: .02,
			r: .25
		},
		{
			x: .11,
			y: 1.05,
			z: -.01,
			r: .19
		}
	];
	scoops.forEach(({ x, y, z, r }) => {
		const scoop = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), creamMat);
		scoop.position.set(x, y, z);
		scoop.castShadow = true;
		g.add(scoop);
	});
	const tip = new THREE.Mesh(new THREE.ConeGeometry(.12, .22, 8), creamMat);
	tip.position.set(.11, 1.23, -.01);
	g.add(tip);
	const syrupMat = new THREE.MeshStandardMaterial({
		color: 0xe8455f,
		flatShading: true,
		roughness: .4
	});
	const syrup = new THREE.Mesh(new THREE.SphereGeometry(.075, 8, 6), syrupMat);
	syrup.position.set(.17, 1.19, .13);
	g.add(syrup);
	const eyeMat = new THREE.MeshBasicMaterial({ color: 2763306 });
	[-.105, .105].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 8), eyeMat);
		eye.position.set(ex, .72, .3);
		g.add(eye);
	});
	return g;
}
/**
* キーンとひめ (ステージ14ボス/水属性想定)
* かき氷の山がそのままドレスになった姫。「アイスクリーム頭痛」がモチーフ。
* 豆知識: 通称アイスクリーム頭痛は、冷たい物で喉の奥が急冷され、それを察知した
* 神経が脳への血流を勘違いして頭痛信号を出す現象(実際に脳が凍るわけではない)。
*/
function buildIceHeadachePrincess(opts = {}) {
	const g = new THREE.Group();
	// かき氷の山ドレス(白→薄水色→ピンクの3段、既存のカップケーキのフロスティング
	// 積み上げパターンをドレスのシルエットに応用)
	const moundColors = [
		0xffffff,
		0xd8f0ff,
		0xffd8e8
	];
	let y = .05;
	const moundRadii = [
		.62,
		.46,
		.3
	];
	moundRadii.forEach((r, i) => {
		const moundMat = new THREE.MeshStandardMaterial({
			color: moundColors[i],
			flatShading: true,
			roughness: .55
		});
		const mound = new THREE.Mesh(new THREE.ConeGeometry(r, r * 1.3, 10), moundMat);
		mound.position.y = y + r * 1.3 / 2;
		mound.castShadow = true;
		g.add(mound);
		if (i === 0) g.add(addOutline(mound, 0xb8d8e8, 1.05));
		y += r * 1.05;
	});
	// いちごシロップのしずく(ドレスの表面を薄く覆う半透明の層)
	const syrupMat = new THREE.MeshStandardMaterial({
		color: 0xd6304a,
		flatShading: true,
		transparent: true,
		opacity: .35,
		roughness: .4
	});
	const syrup = new THREE.Mesh(new THREE.ConeGeometry(.7, .85, 10), syrupMat);
	syrup.position.y = .431;
	g.add(syrup);
	// 上半身
	const skinMat = new THREE.MeshStandardMaterial({
		color: 0xffe8d8,
		flatShading: true,
		roughness: .7
	});
	const torso = new THREE.Mesh(new THREE.SphereGeometry(.26, 12, 10), skinMat);
	torso.position.y = y + .15;
	torso.castShadow = true;
	g.add(torso);
	const headY = y + .5;
	// 2026/12/13 修正: 頭・ほっぺ・目・王冠を headGroup にまとめる。別々の部品だと
	// 戦闘モーションで頭だけが振れて目や王冠が取り残され、ずれて見えていた。
	const headGroup = new THREE.Group();
	headGroup.position.y = headY;
	g.add(headGroup);
	const head = new THREE.Mesh(new THREE.SphereGeometry(.22, 12, 10), skinMat);
	head.castShadow = true;
	headGroup.add(head);
	// ほっぺ(冷たさで少し赤らんでいる)
	const cheekMat = new THREE.MeshStandardMaterial({
		color: 0xff9ab0,
		flatShading: true
	});
	[-.13, .13].forEach((ex) => {
		const cheek = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 6), cheekMat);
		cheek.position.set(ex, -.03, .18);
		headGroup.add(cheek);
	});
	// 目(opts.ally: 野生時は鋭い氷色、なかま後は落ち着いた色)
	const eyeMat = new THREE.MeshBasicMaterial({ color: opts.ally ? 3811882 : 2788032 });
	[-.09, .09].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.032, 8, 8), eyeMat);
		eye.position.set(ex, 0, .2);
		headGroup.add(eye);
	});
	// 氷の王冠(小さな氷柱を環状に並べる)
	const crownMat = new THREE.MeshStandardMaterial({
		color: 0xaee0ff,
		flatShading: true,
		roughness: .2,
		metalness: .1
	});
	for (let i = 0; i < 7; i++) {
		const spike = new THREE.Mesh(new THREE.ConeGeometry(.03, .12, 5), crownMat);
		const angle = i / 7 * Math.PI * 2;
		spike.position.set(Math.cos(angle) * .18, .24, Math.sin(angle) * .18);
		spike.castShadow = true;
		headGroup.add(spike);
	}
	g.userData.headGroup = headGroup;
	g.userData.head = head;
	// マント代わりの氷柱(肩から垂れ下がる、崩れる演出の土台として後で使える)
	[-.3, .3].forEach((ex) => {
		const icicle = new THREE.Mesh(new THREE.ConeGeometry(.06, .4, 6), crownMat);
		icicle.position.set(ex, y - .05, -.15);
		icicle.rotation.x = Math.PI;
		icicle.castShadow = true;
		g.add(icicle);
	});
	return g;
}
/* ---------------------------------------------------------
ステージ15専用モンスター (さばくのしま/乾物系)
2026/09/13 追加。曲(砂漠.wav)の音色の明るさ・ノイズ感が全曲中最大という
分析結果から、ギラつく日差し・砂嵐のジリジリした緊張感を意識した配色にした。
--------------------------------------------------------- */
/**
* 干し柿ゴーレム (属性未定/暫定nature)
* 表面に白い粉(柿霜)を吹いた干し柿がゴツゴツ固まった岩石タイプ。
* buildRockClusterPropの「ごろっとした塊」の質感を、生き物として組み直した。
* 豆知識: 表面の白い粉は「柿霜」と呼ばれる糖分の結晶で、カビではなく甘さの証。
*/
/** 静的な装飾メッシュを同じマテリアル同士で結合して描画回数を減らす (2026/12/07 軽量化)。
*  目など個別に動く部品は parts に入れないこと。結合できなければそのまま追加する。 */
function mergeModelDecorations(g, parts) {
	if (typeof mergeStaticPropMeshes !== "function" || parts.length < 2) {
		parts.forEach((p) => g.add(p));
		return;
	}
	const tmp = new THREE.Group();
	parts.forEach((p) => tmp.add(p));
	mergeStaticPropMeshes(tmp);
	[...tmp.children].forEach((c) => g.add(c));
}
function buildDriedPersimmonGolem(opts = {}) {
	const g = new THREE.Group();
	// 干し柿本体(縦長の卵型、低ポリのIcosahedronで干し柿らしいゴツゴツ感を出す)
	const bodyMat = new THREE.MeshStandardMaterial({
		color: 0xb5651d,
		flatShading: true,
		roughness: 1
	});
	const body = new THREE.Mesh(new THREE.IcosahedronGeometry(.42, 0), bodyMat);
	body.scale.set(.95, 1.35, .95);
	body.position.y = .58;
	body.rotation.y = .4;
	body.castShadow = true;
	g.add(body);
	// 柿霜(白い粉の結晶、daifukuおばけのきなこ粉パターンを流用)
	// 2026/12/07 軽量化: 単位球を拡大して使い回し、14個を1メッシュに結合する (見た目不変)
	const shisoMat = new THREE.MeshStandardMaterial({
		color: 0xf0ead8,
		flatShading: true,
		roughness: .9
	});
	const shisoGeo = new THREE.SphereGeometry(1, 5, 5);
	const shisoDots = [];
	for (let i = 0; i < 14; i++) {
		const angle = Math.random() * Math.PI * 2;
		const h = .25 + Math.random() * .6;
		const radius = .3 + Math.random() * .1;
		const dot = new THREE.Mesh(shisoGeo, shisoMat);
		const dotRadius = .025 + Math.random() * .02;
		dot.scale.set(dotRadius, dotRadius, dotRadius);
		dot.position.set(Math.cos(angle) * radius, h, Math.sin(angle) * radius * .8);
		shisoDots.push(dot);
	}
	mergeModelDecorations(g, shisoDots);
	// へたの茎(ねじれた枝)
	const stemMat = new THREE.MeshStandardMaterial({
		color: 5913120,
		flatShading: true,
		roughness: .9
	});
	const stem = new THREE.Mesh(new THREE.CylinderGeometry(.035, .05, .22, 6), stemMat);
	stem.position.y = 1.12;
	stem.castShadow = true;
	g.add(stem);
	// へたの4枚葉(柿のヘタらしい十字配置)
	// 2026/12/07 軽量化: 同じジオメトリを使い回し、4枚を1メッシュに結合する (見た目不変)
	const calyxMat = new THREE.MeshStandardMaterial({
		color: 6965800,
		flatShading: true,
		roughness: .9
	});
	const calyxGeo = new THREE.ConeGeometry(.14, .05, 4);
	const leaves = [];
	for (let i = 0; i < 4; i++) {
		const leaf = new THREE.Mesh(calyxGeo, calyxMat);
		const angle = i / 4 * Math.PI * 2 + Math.PI / 4;
		leaf.position.set(Math.cos(angle) * .14, .98, Math.sin(angle) * .14);
		leaf.rotation.x = Math.PI / 2;
		leaf.rotation.z = angle;
		leaves.push(leaf);
	}
	mergeModelDecorations(g, leaves);
	// 吊るし紐(干し柿らしく茎の上に輪を作る)
	const stringMat = new THREE.MeshStandardMaterial({
		color: 0xe8d8b0,
		roughness: .9
	});
	const stringLoop = new THREE.Mesh(new THREE.TorusGeometry(.06, .014, 6, 10), stringMat);
	stringLoop.position.y = 1.28;
	stringLoop.rotation.x = Math.PI / 2;
	g.add(stringLoop);
	// 目・口(素朴な表情)
	const eyeMat = new THREE.MeshBasicMaterial({ color: opts.ally ? 2759184 : 1706501 });
	[-.13, .13].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.04, 8, 8), eyeMat);
		eye.position.set(ex, .62, .35);
		g.add(eye);
	});
	return g;
}
/**
* するめん (ステージ15雑魚/火属性想定)
* 炙られて丸まったするめ。裂けた足を広げ、砂嵐の中を泳ぐように進む。
*/
function buildSurumen(opts = {}) {
	const g = new THREE.Group();
	const squidMat = new THREE.MeshStandardMaterial({
		color: 0xc98243,
		flatShading: true,
		roughness: .92
	});
	const body = new THREE.Mesh(new THREE.IcosahedronGeometry(.38, 0), squidMat);
	body.scale.set(.78, 1.15, .32);
	body.position.y = .76;
	body.rotation.z = -.14;
	body.castShadow = true;
	g.add(body);
	// 2026/12/07 軽量化: 静的な装飾 (ヒレ・足・吸盤) は同じマテリアル同士で
	// 結合して描画回数を減らす (見た目不変。目はまばたき対象のため結合しない)
	const finMat = new THREE.MeshStandardMaterial({
		color: 0xe0a05c,
		flatShading: true,
		roughness: .9
	});
	const finGeo = new THREE.ConeGeometry(.2, .38, 4);
	const fins = [];
	[-1, 1].forEach((side) => {
		const fin = new THREE.Mesh(finGeo, finMat);
		fin.position.set(side * .29, .92, -.02);
		fin.rotation.z = side * -.9;
		fin.rotation.x = Math.PI / 2;
		fins.push(fin);
	});
	mergeModelDecorations(g, fins);
	const legMat = new THREE.MeshStandardMaterial({
		color: 0xa85d34,
		flatShading: true,
		roughness: .95
	});
	const suckerGeo = new THREE.SphereGeometry(.028, 6, 5);
	const suckerMat = new THREE.MeshBasicMaterial({ color: 0xf0c080 });
	const legs = [];
	const suckers = [];
	for (let i = 0; i < 6; i++) {
		const side = i < 3 ? -1 : 1;
		const row = i % 3;
		const leg = new THREE.Mesh(new THREE.CylinderGeometry(.035, .012, .48 - row * .04, 5), legMat);
		leg.position.set(side * (.12 + row * .06), .27, .12 - row * .09);
		leg.rotation.z = side * (.5 + row * .16);
		leg.rotation.x = -.2;
		leg.castShadow = true;
		legs.push(leg);
		const sucker = new THREE.Mesh(suckerGeo, suckerMat);
		sucker.position.set(leg.position.x + side * .1, .1, leg.position.z + .08);
		suckers.push(sucker);
	}
	mergeModelDecorations(g, legs);
	mergeModelDecorations(g, suckers);
	const eyeMat = new THREE.MeshBasicMaterial({ color: opts.ally ? 2760725 : 6951946 });
	[-.105, .105].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.04, 8, 8), eyeMat);
		eye.position.set(ex, .8, .11);
		g.add(eye);
	});
	return g;
}
/**
* こうやどうふ将軍 (属性未定/暫定nature、ボス/miniboss想定)
* 高野豆腐(凍み豆腐)をミイラのように包帯で巻いた武将。水を吸うと膨らむ特徴を
* 腰の水筒(ひょうたん)で示唆している。既存の羊羹将軍と同系統の「箱型ボディ+兜」
* 構成に合わせて作成。
* 豆知識: 高野豆腐は豆腐を凍結・乾燥させたもので、水で戻すと元の何倍にも膨らむ。
*/
function buildKoyaTofuGeneral(opts = {}) {
	const g = new THREE.Group();
	// 高野豆腐の本体(淡い黄褐色の箱型、表面はスポンジ状の小さな穴が特徴)
	const bodyMat = new THREE.MeshStandardMaterial({
		color: 0xe0c898,
		flatShading: true,
		roughness: .95
	});
	const body = new THREE.Mesh(new THREE.BoxGeometry(1, 1.1, .7), bodyMat);
	body.position.y = .65;
	body.castShadow = true;
	g.add(body);
	// スポンジ状の気泡(高野豆腐特有の小さな穴を暗い点で表現)
	const poreMat = new THREE.MeshBasicMaterial({ color: 9071162 });
	for (let i = 0; i < 16; i++) {
		const pore = new THREE.Mesh(new THREE.SphereGeometry(.02, 5, 5), poreMat);
		pore.position.set((Math.random() - .5) * .9, .15 + Math.random() * 1, .36);
		g.add(pore);
	}
	// 包帯(ミイラ風、体に斜めに巻きつく帯)
	const bandageMat = new THREE.MeshStandardMaterial({
		color: 0xf0e8d8,
		flatShading: true,
		roughness: .85
	});
	const bandageAngles = [
		-.5,
		0,
		.5
	];
	bandageAngles.forEach((rot) => {
		const band = new THREE.Mesh(new THREE.BoxGeometry(1.15, .16, .75), bandageMat);
		band.position.y = .65 + rot * .3;
		band.rotation.z = rot * .35;
		band.castShadow = true;
		g.add(band);
	});
	// 兜(羊羹将軍と同系統、色を乾いた素材感に変更)
	const kabutoMat = new THREE.MeshStandardMaterial({
		color: 9071162,
		flatShading: true,
		roughness: .7
	});
	const dome = new THREE.Mesh(new THREE.SphereGeometry(.42, 12, 8, 0, Math.PI * 2, 0, Math.PI * .55), kabutoMat);
	dome.position.y = 1.28;
	dome.castShadow = true;
	g.add(dome);
	const goldMat = new THREE.MeshStandardMaterial({
		color: 0xc8a838,
		metalness: .3,
		roughness: .5,
		flatShading: true
	});
	const crescent = new THREE.Mesh(new THREE.TorusGeometry(.28, .045, 6, 12, Math.PI), goldMat);
	crescent.position.set(0, 1.55, .05);
	crescent.rotation.x = Math.PI / 2;
	g.add(crescent);
	// 目(2026/12/16 委任判断: 敵ボスは金色、なかま後は落ち着いた色)
	const eyeMat = new THREE.MeshBasicMaterial({ color: opts.ally ? 3811856 : 0xffc94d });
	eyeMat.userData = { preserveBossEyeColor: !opts.ally };
	[-.16, .16].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.055, 8, 8), eyeMat);
		eye.position.set(ex, .98, .37);
		g.add(eye);
	});
	// 腰の水筒(ひょうたん型、「水を吸うと膨らむ」特徴の伏線プロップ)
	const gourdMat = new THREE.MeshStandardMaterial({
		color: 3832496,
		flatShading: true,
		roughness: .4
	});
	const gourdLower = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 8), gourdMat);
	gourdLower.position.set(.44, .33, .28);
	g.add(gourdLower);
	const gourdUpper = new THREE.Mesh(new THREE.SphereGeometry(.08, 8, 6), gourdMat);
	gourdUpper.position.set(.44, .48, .28);
	g.add(gourdUpper);
	// 背中の軍旗(乾いた色調)
	const pole = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 1, 6), new THREE.MeshStandardMaterial({ color: 5914664 }));
	pole.position.set(0, 1.3, -.4);
	g.add(pole);
	const flag = new THREE.Mesh(new THREE.BoxGeometry(.28, .4, .02), new THREE.MeshStandardMaterial({
		color: 0xb5651d,
		flatShading: true
	}));
	flag.position.set(.16, 1.55, -.4);
	g.add(flag);
	return g;
}
/**
* 杏仁どうふスプライト (ステージ16雑魚/水属性想定)
* 杏仁豆腐のひと切れにクコの実とミントを飾った、ぷるぷるした精霊。
*/
function buildAlmondTofuSprite(opts = {}) {
	const g = new THREE.Group();
	const tofuMat = new THREE.MeshStandardMaterial({
		// 2026/12/17 微調整(夜間点検): 体色を白寄りにし、透けで灰色に沈まないようにする
		color: 0xffffff,
		flatShading: true,
		roughness: .24,
		transparent: true,
		opacity: .95
	});
	const tofu = new THREE.Mesh(new THREE.BoxGeometry(.82, .68, .7), tofuMat);
	tofu.position.y = .48;
	tofu.castShadow = true;
	g.add(tofu);
	const almondMat = new THREE.MeshStandardMaterial({
		color: 0xfffaf0,
		flatShading: true,
		roughness: .5
	});
	const almond = new THREE.Mesh(new THREE.SphereGeometry(.13, 8, 6), almondMat);
	almond.scale.set(1.2, .45, .72);
	almond.position.set(-.12, .86, .08);
	g.add(almond);
	const gojiMat = new THREE.MeshStandardMaterial({
		color: 0xd6304a,
		flatShading: true,
		roughness: .55
	});
	const goji = new THREE.Mesh(new THREE.SphereGeometry(.075, 8, 6), gojiMat);
	goji.scale.set(.8, 1.25, .8);
	goji.position.set(.12, .86, .08);
	g.add(goji);
	const mintMat = new THREE.MeshStandardMaterial({
		color: 4889674,
		flatShading: true,
		roughness: .65
	});
	const mint = new THREE.Mesh(new THREE.ConeGeometry(.08, .2, 4), mintMat);
	mint.position.set(.2, .94, -.02);
	mint.rotation.z = -.8;
	g.add(mint);
	const eyeMat = new THREE.MeshBasicMaterial({ color: opts.ally ? 2763306 : 5904432 });
	// 2026/12/17 微調整(夜間点検): 目間隔を少し狭める
	[-.12, .12].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.04, 8, 8), eyeMat);
		eye.position.set(ex, .5, .36);
		g.add(eye);
	});
	return g;
}
/* ---------------------------------------------------------
ステージ16専用モンスター (りゅうのしま/中華料理系)
2026/09/13 追加。曲(龍ステージ.mp3)はテンポが4曲中最も遅いが音圧(エネルギー量)は
最大という分析結果から、「速さより重さ・スケール」で押す方向性にした。
--------------------------------------------------------- */
/**
* 小籠包バクダン (火属性想定)
* 熱々のスープを皮の中に溜め込んだ小籠包。破裂すると熱湯攻撃を仕掛けてくる。
* 豆知識: 小籠包の皮の中身は常温でゼリー状に固まった「煮こごり」で、蒸すことで
* 再び熱いスープに戻る。
*/
function buildXiaolongbaoBomb(opts = {}) {
	const g = new THREE.Group();
	// ふっくらした皮の本体
	const skinMat = new THREE.MeshStandardMaterial({
		color: 0xf0e0c8,
		flatShading: true,
		roughness: .6
	});
	const body = new THREE.Mesh(new THREE.SphereGeometry(.46, 14, 10), skinMat);
	body.scale.set(1, .9, 1);
	body.position.y = .44;
	body.castShadow = true;
	g.add(body);
	// ひだ(小籠包特有の放射状のひだをてっぺんに並べる)
	const pleatMat = new THREE.MeshStandardMaterial({
		color: 0xe8d0a8,
		flatShading: true,
		roughness: .7
	});
	const pleatCount = 10;
	for (let i = 0; i < pleatCount; i++) {
		const pleat = new THREE.Mesh(new THREE.ConeGeometry(.055, .12, 4), pleatMat);
		const angle = i / pleatCount * Math.PI * 2;
		pleat.position.set(Math.cos(angle) * .11, .78, Math.sin(angle) * .11);
		pleat.rotation.z = Math.cos(angle) * .35;
		pleat.rotation.x = Math.sin(angle) * .35;
		g.add(pleat);
	}
	// 中央のねじり結び目
	const knot = new THREE.Mesh(new THREE.ConeGeometry(.05, .1, 6), pleatMat);
	knot.position.y = .88;
	g.add(knot);
	// 縫い目にうっすら光る熱の警告ライン(危険色)
	const seamMat = new THREE.MeshBasicMaterial({
		color: 0xff6a3a,
		transparent: true,
		opacity: .55
	});
	const seam = new THREE.Mesh(new THREE.TorusGeometry(.46, .012, 6, 20), seamMat);
	seam.position.y = .5;
	seam.rotation.x = Math.PI / 2;
	g.add(seam);
	// 湯気(半透明の細い曲線シルエットを重ねて表現)
	const steamMat = new THREE.MeshBasicMaterial({
		color: 0xffffff,
		transparent: true,
		opacity: .35
	});
	[-.1, .1].forEach((ex, idx) => {
		const steam = new THREE.Mesh(new THREE.TorusGeometry(.06, .015, 6, 10, Math.PI * 1.3), steamMat);
		steam.position.set(ex, 1 + idx * .06, 0);
		steam.rotation.z = idx === 0 ? .4 : -.4;
		g.add(steam);
	});
	// 目(opts.ally: 野生時は少し熱そうな赤み、なかま後は落ち着いた色)
	const eyeMat = new THREE.MeshBasicMaterial({ color: opts.ally ? 2760725 : 5902341 });
	[-.14, .14].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 8), eyeMat);
		eye.position.set(ex, .55, .4);
		g.add(eye);
	});
	return g;
}
/**
* 龍鬚糖の化身 (ステージ16ボス/属性未定、captureRarityTier: 'miniboss'想定)
* 中華の伝統菓子「龍鬚糖(ドラゴンズビアードキャンディ)」がモチーフ。麦芽糖を
* 何千本もの極細の糸状に伸ばして作る飴で、その糸が龍のひげのように見えることから
* 名付けられた実在のお菓子。糸状の質感をそのまま「白い糸を無数に纏った龍」の
* ビジュアルに直結させた、このステージの目玉モンスター。
* 豆知識: 職人が飴を伸ばして畳んでを繰り返し、最終的に1万本以上の糸状にする
* 手作業のお菓子。糸の細さが職人の技術の証。
*/
function buildDragonBeardCandySpirit(opts = {}) {
	const g = new THREE.Group();
	// 胴体(龍らしい曲線シルエットをCatmullRomCurve3+TubeGeometryで作る。
	// このプロジェクトで初めてTubeGeometryを使う箇所。既存の箱/球の組み合わせだけでは
	// 「うねる龍」の曲線は表現しづらいための新規手法)
	const bodyCurve = new THREE.CatmullRomCurve3([
		new THREE.Vector3(0, .3, .6),
		new THREE.Vector3(.25, .5, .25),
		new THREE.Vector3(-.2, .65, -.1),
		new THREE.Vector3(.15, .8, -.45),
		new THREE.Vector3(-.05, 1, -.75)
	]);
	const bodyMat = new THREE.MeshStandardMaterial({
		color: 0xfffaf0,
		flatShading: false,
		roughness: .35,
		metalness: .05
	});
	const bodyTube = new THREE.Mesh(new THREE.TubeGeometry(bodyCurve, 32, .16, 8, false), bodyMat);
	bodyTube.castShadow = true;
	g.add(bodyTube);
	g.add(addOutline(bodyTube, 0xd8c8a8, 1.06));
	// 無数の糸(龍鬚糖らしい極細の飴の糸を、胴体に沿って放射状に何本も生やす)
	const threadMat = new THREE.MeshStandardMaterial({
		color: 0xffffff,
		roughness: .5,
		transparent: true,
		opacity: .85
	});
	const threadPoints = bodyCurve.getPoints(24);
	threadPoints.forEach((pt, i) => {
		if (i % 2 !== 0) return;
		for (let j = 0; j < 3; j++) {
			const angle = j / 3 * Math.PI * 2 + i * .4;
			const len = .1 + Math.random() * .12;
			const thread = new THREE.Mesh(new THREE.CylinderGeometry(.005, .008, len, 4), threadMat);
			thread.position.set(pt.x + Math.cos(angle) * .17, pt.y + Math.sin(angle) * .17 * .6, pt.z);
			thread.rotation.z = angle + Math.PI / 2;
			g.add(thread);
		}
	});
	// 頭部(胴体の先端に配置)
	const headMat = new THREE.MeshStandardMaterial({
		color: 0xfffaf0,
		flatShading: true,
		roughness: .35
	});
	const head = new THREE.Mesh(new THREE.SphereGeometry(.24, 12, 10), headMat);
	head.scale.set(1, .85, 1.3);
	head.position.set(0, .3, .85);
	head.castShadow = true;
	g.add(head);
	g.add(addOutline(head, 0xd8c8a8, 1.06));
	// 角(細い円錐、飴細工らしいカーブ感を出すため2段に分けて傾ける)
	const hornMat = new THREE.MeshStandardMaterial({
		color: 0xe8c878,
		flatShading: true,
		roughness: .4
	});
	[-.1, .1].forEach((ex) => {
		const horn = new THREE.Mesh(new THREE.ConeGeometry(.03, .22, 6), hornMat);
		horn.position.set(ex, .52, .78);
		horn.rotation.x = -.4;
		horn.rotation.z = ex > 0 ? .2 : -.2;
		g.add(horn);
	});
	// ひげ(頭部から伸びる長い飴の糸、龍鬚糖=「龍のひげ飴」という名前の由来を直接表現)
	[-.15, .15].forEach((ex) => {
		const whisker = new THREE.Mesh(new THREE.CylinderGeometry(.008, .015, .5, 5), threadMat);
		whisker.position.set(ex, .25, 1.05);
		whisker.rotation.x = Math.PI / 2.3;
		whisker.rotation.z = ex > 0 ? -.3 : .3;
		g.add(whisker);
	});
	// 目(opts.ally: 野生時は鋭い金色、なかま後は落ち着いた色)
	const eyeMat = new THREE.MeshBasicMaterial({ color: opts.ally ? 3811856 : 0xd4a838 });
	[-.1, .1].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 8), eyeMat);
		eye.position.set(ex, .34, 1.13);
		g.add(eye);
	});
	// 中の落花生の粉フィリング(実物の龍鬚糖は落花生粉を中に包んで作る。半透明の胴体の
	// 中心に見え隠れさせることで、実在のお菓子構造をさりげなく再現する豆知識演出)
	const fillingMat = new THREE.MeshStandardMaterial({
		color: 0xc89858,
		flatShading: true,
		roughness: .9
	});
	const filling = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), fillingMat);
	filling.position.set(-.11, .62, .08);
	g.add(filling);
	// ボスとしての存在感を出すため全体を1.4倍に調整
	g.scale.setScalar(1.4);
	return g;
}
function buildKinKingBase(look, opts = {}) {
	const g = new THREE.Group();
	const bodyMat = new THREE.MeshStandardMaterial({
		color: look.body,
		flatShading: true,
		roughness: .45,
		emissive: look.emissive,
		emissiveIntensity: look.emissiveIntensity
	});
	const body = new THREE.Mesh(new THREE.IcosahedronGeometry(.62, 1), bodyMat);
	body.scale.set(1.05, .92, 1);
	body.position.y = .72;
	body.castShadow = true;
	g.add(body);
	// 菌のコロニーのブツブツ
	const bumpMat = new THREE.MeshStandardMaterial({
		color: look.bump,
		flatShading: true,
		roughness: .5
	});
	for (let i = 0; i < 12; i++) {
		const a = i / 12 * Math.PI * 2 + .3;
		const lift = (i % 3 - 1) * .2;
		const bump = new THREE.Mesh(new THREE.SphereGeometry(.09 + i % 2 * .03, 8, 6), bumpMat);
		bump.position.set(Math.cos(a) * .57, .72 + lift, Math.sin(a) * .57);
		g.add(bump);
	}
	// 怒った目(白目+瞳)とまゆ
	const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
	const pupilMat = new THREE.MeshBasicMaterial({ color: opts.ally ? 2763306 : look.eye });
	pupilMat.userData = { preserveBossEyeColor: !opts.ally };
	const browMat = new THREE.MeshStandardMaterial({
		color: 1839128,
		flatShading: true
	});
	[-1, 1].forEach((side) => {
		const white = new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 8), whiteMat);
		white.position.set(side * .22, .86, .5);
		g.add(white);
		const pupil = new THREE.Mesh(new THREE.SphereGeometry(.06, 8, 8), pupilMat);
		pupil.position.set(side * .22, .85, .61);
		g.add(pupil);
		const brow = new THREE.Mesh(new THREE.BoxGeometry(.22, .045, .05), browMat);
		brow.position.set(side * .22, 1.01, .52);
		brow.rotation.z = -side * .5;
		g.add(brow);
	});
	// 大きな口と牙
	const mouthMat = new THREE.MeshStandardMaterial({
		color: 2755864,
		flatShading: true
	});
	const mouth = new THREE.Mesh(new THREE.SphereGeometry(.17, 10, 6), mouthMat);
	mouth.scale.set(1.5, .55, .55);
	mouth.position.set(0, .58, .54);
	g.add(mouth);
	const toothMat = new THREE.MeshStandardMaterial({
		color: 0xfff6e0,
		flatShading: true
	});
	[
		-.13,
		-.045,
		.045,
		.13
	].forEach((tx) => {
		const tooth = new THREE.Mesh(new THREE.ConeGeometry(.03, .09, 6), toothMat);
		tooth.position.set(tx, .62, .62);
		tooth.rotation.x = Math.PI;
		g.add(tooth);
	});
	// 王冠
	const crownMat = new THREE.MeshStandardMaterial({
		color: look.crown,
		flatShading: true,
		roughness: .3,
		metalness: .4
	});
	const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(.27, .3, .1, 10), crownMat);
	crownBase.position.y = 1.32;
	g.add(crownBase);
	for (let i = 0; i < 5; i++) {
		const a = i / 5 * Math.PI * 2;
		const spike = new THREE.Mesh(new THREE.ConeGeometry(.06, .2, 6), crownMat);
		spike.position.set(Math.cos(a) * .22, 1.47, Math.sin(a) * .22);
		g.add(spike);
	}
	// 鞭毛(しっぽ): ビブリオ菌の特徴。うしろへ波うつ小さな玉の列
	const tailMat = new THREE.MeshStandardMaterial({
		color: look.bump,
		flatShading: true,
		roughness: .5
	});
	for (let k = 0; k < 7; k++) {
		const seg = new THREE.Mesh(new THREE.SphereGeometry(.1 - k * .01, 8, 6), tailMat);
		seg.position.set(Math.sin(k * .9) * .2, .5 - k * .03, -.55 - k * .14);
		g.add(seg);
	}
	// ①ベタベタ: 体の下へ垂れるどろどろ
	if (look.drips) {
		const dripMat = new THREE.MeshStandardMaterial({
			color: look.body,
			flatShading: true,
			roughness: .3
		});
		[
			[
				-.35,
				.34,
				.18
			],
			[
				.1,
				.3,
				.42
			],
			[
				.38,
				.36,
				-.05
			],
			[
				-.1,
				.32,
				-.4
			],
			[
				.28,
				.3,
				.3
			]
		].forEach(([x, y, z], i) => {
			const h = .22 + i % 3 * .08;
			const drip = new THREE.Mesh(new THREE.CylinderGeometry(.045, .07, h, 6), dripMat);
			drip.position.set(x, y - h / 2 + .18, z);
			g.add(drip);
		});
	}
	// ②ぷくぷく: ふくらむ泡
	if (look.bubbles) {
		const bubbleMat = new THREE.MeshStandardMaterial({
			color: 0xbff6f0,
			flatShading: true,
			roughness: .15,
			transparent: true,
			opacity: .45
		});
		[
			[
				-.62,
				1,
				.2,
				.17
			],
			[
				.66,
				.9,
				.1,
				.2
			],
			[
				-.5,
				.35,
				.45,
				.14
			],
			[
				.55,
				.4,
				-.3,
				.16
			],
			[
				.05,
				1.5,
				-.3,
				.13
			],
			[
				-.3,
				.2,
				-.55,
				.12
			]
		].forEach(([x, y, z, r]) => {
			const b = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), bubbleMat);
			b.position.set(x, y, z);
			g.add(b);
		});
	}
	// ③のこりび: 王冠の炎と、体を走る光るひび
	if (look.flames) {
		const flameMat = new THREE.MeshStandardMaterial({
			color: 0xff9a2a,
			flatShading: true,
			emissive: 0xff5a10,
			emissiveIntensity: .9
		});
		// 2026/12/04 追加: のこりび菌王の待機・技モーション(炎のゆらめき・明滅)から
		// 炎と光る素材を触れるよう、参照を userData に残す(battle-effects.ts の
		// updateEmberKingFx が毎フレーム大きさと emissiveIntensity を揺らす)。
		// base は作ったときの emissiveIntensity で、揺らぎはこの値への倍率で掛ける。
		const emberFlames = [];
		[
			[
				-.18,
				1.7,
				0,
				.16
			],
			[
				0,
				1.78,
				0,
				.22
			],
			[
				.18,
				1.7,
				0,
				.16
			],
			[
				0,
				1.66,
				.18,
				.14
			]
		].forEach(([x, y, z, h]) => {
			const f = new THREE.Mesh(new THREE.ConeGeometry(.07, h * 1.6, 6), flameMat);
			f.position.set(x, y, z);
			g.add(f);
			emberFlames.push(f);
		});
		const crackMat = new THREE.MeshStandardMaterial({
			color: 0xffc04a,
			emissive: 0xff7a1a,
			emissiveIntensity: 1,
			flatShading: true
		});
		[
			[
				-.3,
				.45,
				.47,
				.5
			],
			[
				.34,
				.95,
				.46,
				-.6
			],
			[
				-.1,
				.3,
				.41,
				.2
			]
		].forEach(([x, y, z, rz]) => {
			const crack = new THREE.Mesh(new THREE.BoxGeometry(.16, .03, .03), crackMat);
			crack.position.set(x, y, z);
			crack.rotation.z = rz;
			g.add(crack);
		});
		g.userData.emberFlames = emberFlames;
		g.userData.emberGlowMats = [
			{
				mat: flameMat,
				base: .9
			},
			{
				mat: crackMat,
				base: 1
			},
			{
				mat: bodyMat,
				base: look.emissiveIntensity
			}
		];
	}
	g.scale.setScalar(look.scale);
	return g;
}
/** ①ベタベタ菌王: 闇属性。紫黒いどろどろ。「つけない」(まず付着させない)の段階 */
function buildKinKingSticky(opts = {}) {
	return buildKinKingBase({
		body: 5910382,
		bump: 9067168,
		eye: 0xffc94d,
		crown: 0xc9a23a,
		emissive: 2755130,
		emissiveIntensity: .15,
		scale: 1,
		drips: true,
		bubbles: false,
		flames: false
	}, opts);
}
/** ②ぷくぷく菌王: 水属性。青緑のふくらむ体。「増やさない」(菌が増える)の段階 */
function buildKinKingPuffy(opts = {}) {
	return buildKinKingBase({
		body: 3116934,
		bump: 7327940,
		eye: 0xffe14a,
		crown: 0xd9b84a,
		emissive: 670264,
		emissiveIntensity: .18,
		scale: 1.12,
		drips: false,
		bubbles: true,
		flames: false
	}, opts);
}
/** ③のこりび菌王: 炎属性。熱でひびわれ、のこりびをまとう。「やっつける」(加熱)の段階 */
function buildKinKingEmber(opts = {}) {
	return buildKinKingBase({
		body: 9054748,
		bump: 0xd0562a,
		eye: 0xfff0a0,
		crown: 0xffc04a,
		emissive: 4853510,
		emissiveIntensity: .5,
		scale: 1.2,
		drips: false,
		bubbles: false,
		flames: true
	}, opts);
}
/**
* 寄生虫ビブリオ (2026/12/04 追加・eb)
* 菌王ビブリオ大王の「仮の姿」。タケオに取りついた黒いしぶきと、カニロードを
* 操っていた寄生虫の正体。黒紫の節のある体に、病んだ緑の斑点と大きな一つ目。
* 目は赤にしない(薄黄の目+黒い瞳)。
*/
function buildParasiteVibrio(opts = {}) {
	const g = new THREE.Group();
	const bodyMat = new THREE.MeshStandardMaterial({
		color: 3023928,
		flatShading: true,
		roughness: .55
	});
	const spotMat = new THREE.MeshStandardMaterial({
		color: 5933626,
		flatShading: true,
		roughness: .7
	});
	// 節のある体: 頭から尾へ細くなる玉の列(S字にうねらせる)
	const SEGMENTS = 9;
	for (let i = 0; i < SEGMENTS; i++) {
		const t = i / (SEGMENTS - 1);
		const r = .34 * (1 - t * .55);
		const seg = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), bodyMat);
		seg.position.set(Math.sin(t * 2.4) * .28, .34 - t * .1, .42 - t * 1.15);
		seg.castShadow = true;
		g.add(seg);
		if (i % 2 === 0) {
			const spot = new THREE.Mesh(new THREE.SphereGeometry(r * .38, 6, 5), spotMat);
			spot.position.set(seg.position.x + r * .55, seg.position.y + r * .55, seg.position.z + r * .4);
			g.add(spot);
		}
	}
	// 大きな一つ目(薄黄+黒い瞳)
	const eyeWhite = new THREE.Mesh(new THREE.SphereGeometry(.17, 10, 8), new THREE.MeshStandardMaterial({
		color: 0xfff6c8,
		flatShading: true,
		roughness: .3
	}));
	eyeWhite.position.set(0, .52, .62);
	g.add(eyeWhite);
	const pupil = new THREE.Mesh(new THREE.SphereGeometry(.075, 8, 6), new THREE.MeshStandardMaterial({
		color: 1314828,
		flatShading: true
	}));
	pupil.position.set(0, .52, .77);
	g.add(pupil);
	// 触角2本
	const feelerMat = new THREE.MeshStandardMaterial({
		color: 1906726,
		flatShading: true
	});
	[-1, 1].forEach((side) => {
		const feeler = new THREE.Mesh(new THREE.CylinderGeometry(.02, .035, .42, 5), feelerMat);
		feeler.position.set(side * .16, .72, .5);
		feeler.rotation.z = side * -.5;
		feeler.rotation.x = -.4;
		g.add(feeler);
		const tip = new THREE.Mesh(new THREE.SphereGeometry(.05, 6, 5), spotMat);
		tip.position.set(side * .27, .9, .42);
		g.add(tip);
	});
	// 小さな牙
	const fangMat = new THREE.MeshStandardMaterial({
		color: 0xe8e4d0,
		flatShading: true
	});
	[-.09, .09].forEach((x) => {
		const fang = new THREE.Mesh(new THREE.ConeGeometry(.035, .11, 5), fangMat);
		fang.position.set(x, .22, .66);
		fang.rotation.x = Math.PI;
		g.add(fang);
	});
	// 足元の黒いしぶき(取りつくときの姿)
	const splashMat = new THREE.MeshStandardMaterial({
		color: 1511967,
		flatShading: true,
		roughness: .4
	});
	[
		[
			0,
			.03,
			.45,
			.3
		],
		[
			.4,
			.025,
			.1,
			.18
		],
		[
			-.38,
			.025,
			.15,
			.15
		],
		[
			.15,
			.02,
			-.4,
			.13
		]
	].forEach(([x, y, z, r]) => {
		const drop = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), splashMat);
		drop.scale.y = .35;
		drop.position.set(x, y, z);
		g.add(drop);
	});
	return g;
}
/**
* くされおにぎり (2026/12/04 追加・eb)
* ステージ17の腐った食べ物。カビに覆われて緑がかったおにぎり。海苔はへたり、
* 目つきもぐったりしている。目は黒。
*/
function buildRottenOnigiri(opts = {}) {
	const g = new THREE.Group();
	const riceMat = new THREE.MeshStandardMaterial({
		color: 0xaebfa0,
		flatShading: true,
		roughness: .95
	});
	const body = new THREE.Mesh(new THREE.CylinderGeometry(.42, .46, .62, 3, 1), riceMat);
	body.position.y = .42;
	body.rotation.y = Math.PI;
	body.castShadow = true;
	g.add(body);
	// へたった海苔
	const noriMat = new THREE.MeshStandardMaterial({
		color: 2240542,
		flatShading: true,
		roughness: .9
	});
	const nori = new THREE.Mesh(new THREE.BoxGeometry(.34, .3, .05), noriMat);
	nori.position.set(.03, .3, .36);
	nori.rotation.z = .18;
	g.add(nori);
	// カビの斑点
	const moldMat = new THREE.MeshStandardMaterial({
		color: 4880942,
		flatShading: true,
		roughness: .8
	});
	const moldMat2 = new THREE.MeshStandardMaterial({
		color: 7838026,
		flatShading: true,
		roughness: .8
	});
	// 斑点は顔のまわりを避けて置く。2026/12/20: カビ玉は3個程度に減らした
	[
		[
			-.28,
			.72,
			.2,
			.055
		],
		[
			.28,
			.42,
			.22,
			.045
		],
		[
			.02,
			.8,
			.16,
			.05
		]
	].forEach(([x, y, z, r], i) => {
		const spot = new THREE.Mesh(new THREE.SphereGeometry(r, 7, 6), i % 2 ? moldMat2 : moldMat);
		spot.position.set(x, y, z);
		g.add(spot);
	});
	// ぐったりした目(黒)と口(2026/12/17 修正・夜間点検: 海苔とカビ斑点に
	// 埋もれて読めなかったため、目を大きくして海苔より上のご飯の面へ移し、
	// 口も海苔の上端より上へ出す。体の向きは変えない)
	const eyeMat = new THREE.MeshStandardMaterial({
		color: 1842204,
		flatShading: true
	});
	[-1, 1].forEach((side) => {
		const eye = new THREE.Mesh(new THREE.BoxGeometry(.15, .04, .03), eyeMat);
		eye.position.set(side * .13, .6, .4);
		eye.rotation.z = side * .3;
		g.add(eye);
	});
	const mouth = new THREE.Mesh(new THREE.SphereGeometry(.055, 7, 5), eyeMat);
	mouth.scale.set(1.4, .55, .4);
	mouth.position.set(0, .5, .42);
	g.add(mouth);
	return g;
}
/**
* くさりたまご (2026/12/04 追加・eb)
* ステージ17の腐った食べ物。ひびの入った卵から、どろどろが漏れている。
* 目は黒(ぐるぐるではなく、とろんと垂れた半目)。
*/
function buildRottenEgg(opts = {}) {
	const g = new THREE.Group();
	const shellMat = new THREE.MeshStandardMaterial({
		color: 0xd3c98f,
		flatShading: true,
		roughness: .85
	});
	const body = new THREE.Mesh(new THREE.SphereGeometry(.42, 12, 10), shellMat);
	body.scale.set(1, 1.22, 1);
	body.position.y = .52;
	body.castShadow = true;
	g.add(body);
	// ひび(暗い細い箱を3つ、表面に沿わせる)
	const crackMat = new THREE.MeshStandardMaterial({
		color: 4866608,
		flatShading: true
	});
	[
		[
			.05,
			.82,
			.36,
			.5
		],
		[
			-.08,
			.72,
			.38,
			-.6
		],
		[
			.12,
			.62,
			.36,
			.9
		]
	].forEach(([x, y, z, rz]) => {
		const crack = new THREE.Mesh(new THREE.BoxGeometry(.16, .028, .03), crackMat);
		crack.position.set(x, y, z);
		crack.rotation.z = rz;
		g.add(crack);
	});
	// カビの斑点
	const moldMat = new THREE.MeshStandardMaterial({
		color: 4880942,
		flatShading: true,
		roughness: .8
	});
	[
		[
			-.3,
			.45,
			.28,
			.1
		],
		[
			.28,
			.3,
			.3,
			.08
		],
		[
			-.12,
			.95,
			.3,
			.07
		]
	].forEach(([x, y, z, r]) => {
		const spot = new THREE.Mesh(new THREE.SphereGeometry(r, 7, 6), moldMat);
		spot.position.set(x, y, z);
		g.add(spot);
	});
	// 漏れ出たどろどろ(足元のたまり+垂れ)
	const gooMat = new THREE.MeshStandardMaterial({
		color: 6982202,
		flatShading: true,
		roughness: .35
	});
	const puddle = new THREE.Mesh(new THREE.CylinderGeometry(.5, .56, .06, 12), gooMat);
	puddle.position.y = .03;
	g.add(puddle);
	const drip = new THREE.Mesh(new THREE.CylinderGeometry(.05, .075, .3, 6), gooMat);
	drip.position.set(.3, .28, .3);
	g.add(drip);
	// とろんとした半目(黒)と小さな口
	const eyeMat = new THREE.MeshStandardMaterial({
		color: 2763306,
		flatShading: true
	});
	[-1, 1].forEach((side) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.05, 7, 6), eyeMat);
		eye.scale.set(1, .55, .5);
		eye.position.set(side * .15, .55, .4);
		g.add(eye);
	});
	const mouth = new THREE.Mesh(new THREE.SphereGeometry(.045, 7, 5), eyeMat);
	mouth.scale.set(1.2, .5, .4);
	mouth.position.set(0, .4, .42);
	g.add(mouth);
	return g;
}
/**
* 麹の精 (いい菌の仲間 / 自然属性想定)
* 米麹の白いふわふわをまとった、ちいさな精。同じ「菌」でも、発酵で味噌・醤油・甘酒を作ってくれる味方。
* 豆知識: 麹は「ニホンコウジカビ」というカビの仲間。食べ物を傷ませる菌とは違い、
* 食べ物のうまみを増やす。日本の発酵食品(味噌・醤油・みりん・日本酒)は、麹がなければ作れない。
*/
function buildKojiSprite(opts = {}) {
	const g = new THREE.Group();
	const furMat = new THREE.MeshStandardMaterial({
		color: 0xfaf6e8,
		flatShading: true,
		roughness: .95
	});
	const body = new THREE.Mesh(new THREE.SphereGeometry(.4, 12, 10), furMat);
	body.position.y = .46;
	body.castShadow = true;
	g.add(body);
	// 白いふわふわの毛玉
	for (let i = 0; i < 16; i++) {
		const t = i / 16;
		const a = t * Math.PI * 2 * 3;
		const h = .12 + t * .7;
		const r = Math.sqrt(Math.max(0, .4 * .4 - (h - .46) * (h - .46))) * 1;
		const tuft = new THREE.Mesh(new THREE.SphereGeometry(.07 + i % 3 * .015, 8, 6), furMat);
		tuft.position.set(Math.cos(a) * r, h, Math.sin(a) * r);
		g.add(tuft);
	}
	// 頭の上の稲穂(米)
	const riceMat = new THREE.MeshStandardMaterial({
		color: 0xe8d28a,
		flatShading: true,
		roughness: .7
	});
	[
		-.1,
		0,
		.1
	].forEach((rx, i) => {
		const grain = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), riceMat);
		grain.scale.set(.8, 1.6, .8);
		grain.position.set(rx, .98 + (i === 1 ? .05 : 0), 0);
		grain.rotation.z = (i - 1) * -.3;
		g.add(grain);
	});
	// ほっぺ・目・口
	const cheekMat = new THREE.MeshStandardMaterial({
		color: 0xffc2c8,
		flatShading: true
	});
	[-.2, .2].forEach((cx) => {
		const cheek = new THREE.Mesh(new THREE.SphereGeometry(.06, 8, 6), cheekMat);
		cheek.scale.set(1, .7, .5);
		cheek.position.set(cx, .4, .36);
		g.add(cheek);
	});
	const eyeMat = new THREE.MeshBasicMaterial({ color: opts.ally ? 2763306 : 3811866 });
	[-.13, .13].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 8), eyeMat);
		eye.position.set(ex, .52, .37);
		g.add(eye);
	});
	const smile = new THREE.Mesh(new THREE.TorusGeometry(.06, .012, 6, 12, Math.PI), eyeMat);
	smile.position.set(0, .42, .39);
	smile.rotation.z = Math.PI;
	g.add(smile);
	// 2026/12/09 変更: 丸い球状のキャラは手足なし(ユーザー指示)。稲穂の手を外した。
	return g;
}
/* ---------------------------------------------------------
ダークモンブラン (ステージ13ボス。2026/12/02 作成、2026/12/03 復元)
kaniが送ってくれた古いzip(cn)の models-stage14-16.ts から2関数だけ復元。
現在のファイルは du の修正などで変わっているため、ファイルごと上書きせず追加のみ。
地雷系のライバル(女の子): フリルのドレス、黒リボン、ハートの髪留め、
頭の上にモンブランクリームの渦巻き、目はピンク 0xff5c8a(敵のときも赤くしない)。
手足は内蔵しない。limbPolicyFor は both なので ensureModelArmNodes が付ける。
--------------------------------------------------------- */
function buildDarkMontBlanc(opts = {}) {
	const g = new THREE.Group();
	const bodyMat = new THREE.MeshStandardMaterial({
		color: 3809070,
		flatShading: false,
		roughness: .55
	});
	const creamMat = new THREE.MeshStandardMaterial({
		color: 0xffd9e8,
		flatShading: false,
		roughness: .6
	});
	const blackMat = new THREE.MeshStandardMaterial({
		color: 2364456,
		flatShading: true,
		roughness: .5
	});
	const pinkMat = new THREE.MeshStandardMaterial({
		color: 0xff5c8a,
		flatShading: false,
		roughness: .45
	});
	const chestnutMat = new THREE.MeshStandardMaterial({
		color: 6961690,
		flatShading: true,
		roughness: .3,
		metalness: .1
	});
	const shadowMat = new THREE.MeshBasicMaterial({
		color: 2232610,
		transparent: true,
		opacity: .22,
		depthWrite: false
	});
	// 足元のソフトシャドウ
	const shadowMesh = new THREE.Mesh(new THREE.CircleGeometry(.34, 20), shadowMat);
	shadowMesh.rotation.x = -Math.PI / 2;
	shadowMesh.position.set(0, .015, .02);
	shadowMesh.userData.skipCharacterPolish = true;
	shadowMesh.name = "ground-shadow";
	shadowMesh.userData.isGroundShadow = true;
	shadowMesh.userData.skipCharacterPolish = true;
	g.add(shadowMesh);
	g.userData.shadow = shadowMesh;
	// 体 (丸くてちびっこい。桜餅と鏡合わせのシルエット)
	const body = new THREE.Mesh(new THREE.SphereGeometry(.42, 24, 18), bodyMat);
	body.scale.set(1, .95, .92);
	body.position.y = .45;
	body.castShadow = true;
	g.add(body);
	// フリルの黒いドレス (すそにピンクのフリル)
	const dress = new THREE.Mesh(new THREE.CylinderGeometry(.3, .44, .28, 20, 1, true), blackMat);
	dress.position.y = .22;
	g.add(dress);
	const frill = new THREE.Mesh(new THREE.TorusGeometry(.44, .03, 8, 24), pinkMat);
	frill.rotation.x = Math.PI / 2;
	frill.position.y = .1;
	g.add(frill);
	// 2026/12/02 可愛く: フリルを3段に。すその下に黒いフリル、ウエストにピンクのフリル、
	// 首元に前の半分だけのフリル(横のおだんごに端が隠れる)。
	const frillUnder = new THREE.Mesh(new THREE.TorusGeometry(.46, .03, 8, 24), blackMat);
	frillUnder.rotation.x = Math.PI / 2;
	frillUnder.position.y = .05;
	g.add(frillUnder);
	const frillWaist = new THREE.Mesh(new THREE.TorusGeometry(.31, .02, 8, 24), pinkMat);
	frillWaist.rotation.x = Math.PI / 2;
	frillWaist.position.y = .35;
	g.add(frillWaist);
	const frillCollar = new THREE.Mesh(new THREE.TorusGeometry(.36, .025, 8, 24, Math.PI), pinkMat);
	frillCollar.rotation.x = Math.PI / 2;
	frillCollar.position.y = .68;
	g.add(frillCollar);
	// モンブランクリームの渦巻きヘア (3段にしぼる)
	const swirlSizes = [
		[.34, .82],
		[.27, .94],
		[.19, 1.05]
	];
	swirlSizes.forEach(([r, y], i) => {
		const swirl = new THREE.Mesh(new THREE.CylinderGeometry(r * .92, r, .12, 20), creamMat);
		swirl.position.y = y;
		swirl.rotation.y = i * .6;
		swirl.castShadow = true;
		g.add(swirl);
	});
	const tip = new THREE.Mesh(new THREE.SphereGeometry(.1, 20, 16), creamMat);
	tip.position.y = 1.14;
	g.add(tip);
	// 2026/12/02 可愛く: 渦巻きの根元にしぼったクリームの玉を5つ(前・斜め前・斜め後ろ)。
	// 横のおだんごの位置は空けてある。
	[
		[.226, .226],
		[0, .32],
		[-.226, .226],
		[-.226, -.226],
		[.226, -.226]
	].forEach(([dx, dz]) => {
		const dollop = new THREE.Mesh(new THREE.SphereGeometry(.035, 12, 10), creamMat);
		dollop.position.set(dx, .76, dz);
		g.add(dollop);
	});
	// てっぺんの栗 (ツヤを上げて、ハイライトを2つに)
	const chestnut = new THREE.Mesh(new THREE.SphereGeometry(.09, 20, 16), chestnutMat);
	chestnut.position.y = 1.24;
	g.add(chestnut);
	const chestnutHi = new THREE.Mesh(new THREE.SphereGeometry(.025, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
	chestnutHi.position.set(-.03, 1.29, .06);
	g.add(chestnutHi);
	const chestnutHi2 = new THREE.Mesh(new THREE.SphereGeometry(.014, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
	chestnutHi2.position.set(.035, 1.27, .055);
	g.add(chestnutHi2);
	// ハートの色 (髪留め・ドレス・リボンのハートで共通)
	const heartMat = new THREE.MeshStandardMaterial({
		color: 0xff5c8a,
		flatShading: false,
		roughness: .4
	});
	// クリームのおだんご (両サイドのツイン)
	[-.4, .4].forEach((ex) => {
		const bun = new THREE.Mesh(new THREE.SphereGeometry(.15, 20, 16), creamMat);
		bun.position.set(ex, .72, 0);
		bun.castShadow = true;
		g.add(bun);
		const miniBow = new THREE.Mesh(new THREE.BoxGeometry(.09, .045, .03), blackMat);
		miniBow.position.set(ex, .86, .1);
		g.add(miniBow);
		// 2026/12/02 可愛く: おだんごのリボンに小さなピンクのハートを付ける。
		const bowHeartL = new THREE.Mesh(new THREE.SphereGeometry(.02, 10, 8), heartMat);
		bowHeartL.position.set(ex - .014, .868, .118);
		g.add(bowHeartL);
		const bowHeartR = new THREE.Mesh(new THREE.SphereGeometry(.02, 10, 8), heartMat);
		bowHeartR.position.set(ex + .014, .868, .118);
		g.add(bowHeartR);
		const bowHeartTip = new THREE.Mesh(new THREE.ConeGeometry(.026, .035, 6), heartMat);
		bowHeartTip.position.set(ex, .852, .118);
		bowHeartTip.rotation.x = Math.PI;
		bowHeartTip.rotation.y = Math.PI / 4;
		g.add(bowHeartTip);
	});
	// ハートの髪留め (渦巻きの右前)
	[[.2, 1], [.28, 1]].forEach(([hx, hy]) => {
		const heartBall = new THREE.Mesh(new THREE.SphereGeometry(.045, 12, 10), heartMat);
		heartBall.position.set(hx, hy, .3);
		g.add(heartBall);
	});
	const heartTip = new THREE.Mesh(new THREE.ConeGeometry(.055, .08, 6), heartMat);
	heartTip.position.set(.24, .94, .3);
	heartTip.rotation.x = Math.PI;
	heartTip.rotation.y = Math.PI / 4;
	g.add(heartTip);
	// 首元の黒リボン (桜餅のチェリーリボンの対抗馬)
	// 2026/12/02 可愛く: 結び目と羽を大きくして、下に垂れを2本足した。
	const knot = new THREE.Mesh(new THREE.SphereGeometry(.07, 16, 12), blackMat);
	knot.position.set(0, .72, .36);
	g.add(knot);
	[-.13, .13].forEach((ex, idx) => {
		const wing = new THREE.Mesh(new THREE.BoxGeometry(.2, .1, .03), blackMat);
		wing.position.set(ex, .7, .36);
		wing.rotation.z = idx === 0 ? .5 : -.5;
		g.add(wing);
	});
	[[-.06, .35], [.06, -.35]].forEach(([tx, rz]) => {
		const tail = new THREE.Mesh(new THREE.BoxGeometry(.05, .12, .02), blackMat);
		tail.position.set(tx, .63, .37);
		tail.rotation.z = rz;
		g.add(tail);
	});
	const knotPink = new THREE.Mesh(new THREE.SphereGeometry(.025, 10, 8), pinkMat);
	knotPink.position.set(0, .72, .41);
	g.add(knotPink);
	// 顔: 大きなピンクの目 (敵のときも赤くしない) + 白いハイライト
	const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff5c8a });
	eyeMat.userData = { preserveBossEyeColor: true };
	[-.15, .15].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.065, 16, 12), eyeMat);
		eye.position.set(ex, .52, .38);
		g.add(eye);
		const hi = new THREE.Mesh(new THREE.SphereGeometry(.022, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
		hi.position.set(ex - .02, .545, .435);
		g.add(hi);
	});
	// ほっぺ
	const blushMat = new THREE.MeshBasicMaterial({
		color: 0xff9ab0,
		transparent: true,
		opacity: .85
	});
	[-.26, .26].forEach((ex) => {
		const blush = new THREE.Mesh(new THREE.SphereGeometry(.055, 16, 12), blushMat);
		blush.scale.set(1, .7, .4);
		blush.position.set(ex, .42, .34);
		g.add(blush);
	});
	// すねた口 (への字)
	const mouth = new THREE.Mesh(new THREE.BoxGeometry(.07, .02, .02), new THREE.MeshStandardMaterial({ color: 9054794 }));
	mouth.position.set(0, .4, .4);
	g.add(mouth);
	// 2026/12/02 高ポリ化: ドレスのピンクの真珠と後ろ頭の黒いリボン、
	// 反対側のハートの髪留め。ボスだけの細かい飾り。
	[
		-.15,
		0,
		.15
	].forEach((px) => {
		const pearl = new THREE.Mesh(new THREE.SphereGeometry(.03, 10, 8), pinkMat);
		pearl.position.set(px, .18, .42);
		g.add(pearl);
	});
	// 2026/12/02 可愛く: 後ろ頭のリボンを結び目と羽のある形にした。
	const backKnot = new THREE.Mesh(new THREE.SphereGeometry(.045, 12, 10), blackMat);
	backKnot.position.set(0, .88, -.33);
	g.add(backKnot);
	[-.08, .08].forEach((ex, idx) => {
		const backWing = new THREE.Mesh(new THREE.BoxGeometry(.13, .07, .03), blackMat);
		backWing.position.set(ex, .88, -.33);
		backWing.rotation.z = idx === 0 ? .4 : -.4;
		g.add(backWing);
	});
	[[-.2, 1], [-.28, 1]].forEach(([hx, hy]) => {
		const heartBall = new THREE.Mesh(new THREE.SphereGeometry(.045, 12, 10), heartMat);
		heartBall.position.set(hx, hy, .3);
		g.add(heartBall);
	});
	// 2026/12/02 可愛く: 左のハートの髪留めにも先っぽを付けて、右と対称にした。
	const heartTipL = new THREE.Mesh(new THREE.ConeGeometry(.055, .08, 6), heartMat);
	heartTipL.position.set(-.24, .94, .3);
	heartTipL.rotation.x = Math.PI;
	heartTipL.rotation.y = Math.PI / 4;
	g.add(heartTipL);
	// 2026/12/02 可愛く: ドレスの前と後ろにハートの飾りを付けた。
	[[.022, .285], [-.022, .285]].forEach(([hx, hy]) => {
		const dressHeartBall = new THREE.Mesh(new THREE.SphereGeometry(.03, 12, 10), heartMat);
		dressHeartBall.position.set(hx, hy, .36);
		g.add(dressHeartBall);
	});
	const dressHeartTip = new THREE.Mesh(new THREE.ConeGeometry(.04, .06, 6), heartMat);
	dressHeartTip.position.set(0, .245, .36);
	dressHeartTip.rotation.x = Math.PI;
	dressHeartTip.rotation.y = Math.PI / 4;
	g.add(dressHeartTip);
	[[.022, .195], [-.022, .195]].forEach(([hx, hy]) => {
		const dressHeartBackBall = new THREE.Mesh(new THREE.SphereGeometry(.03, 12, 10), heartMat);
		dressHeartBackBall.position.set(hx, hy, -.4);
		g.add(dressHeartBackBall);
	});
	const dressHeartBackTip = new THREE.Mesh(new THREE.ConeGeometry(.04, .06, 6), heartMat);
	dressHeartBackTip.position.set(0, .155, -.4);
	dressHeartBackTip.rotation.x = Math.PI;
	dressHeartBackTip.rotation.y = Math.PI / 4;
	g.add(dressHeartBackTip);
	return g;
}
function buildDarkMontBlancEvolved(opts = {}) {
	const g = buildDarkMontBlanc(opts);
	addAuraRing(g, 0xff5c8a, .02, 1);
	// 進化のしるし: てっぺんの栗に小さなティアラの輪
	const tiara = new THREE.Mesh(new THREE.TorusGeometry(.11, .025, 8, 24), new THREE.MeshStandardMaterial({
		color: 0xff5c8a,
		metalness: .4,
		roughness: .35,
		flatShading: true
	}));
	tiara.position.set(0, 1.3, 0);
	tiara.rotation.x = .4;
	g.add(tiara);
	// 2026/12/02 可愛く: ティアラの輪に宝石を3つと、前の真ん中に小さなハートを付けた。
	const tiaraJewelMat = new THREE.MeshStandardMaterial({
		color: 0xff8ab0,
		metalness: .3,
		roughness: .3,
		flatShading: false
	});
	[
		[
			0,
			1.405,
			.045
		],
		[
			-.09,
			1.365,
			.025
		],
		[
			.09,
			1.365,
			.025
		]
	].forEach(([jx, jy, jz]) => {
		const jewel = new THREE.Mesh(new THREE.SphereGeometry(.02, 10, 8), tiaraJewelMat);
		jewel.position.set(jx, jy, jz);
		g.add(jewel);
	});
	const tiaraHeartMat = new THREE.MeshStandardMaterial({
		color: 0xff5c8a,
		flatShading: false,
		roughness: .4
	});
	[[-.014, 1.362], [.014, 1.362]].forEach(([hx, hy]) => {
		const tiaraHeartBall = new THREE.Mesh(new THREE.SphereGeometry(.018, 10, 8), tiaraHeartMat);
		tiaraHeartBall.position.set(hx, hy, .05);
		g.add(tiaraHeartBall);
	});
	const tiaraHeartTip = new THREE.Mesh(new THREE.ConeGeometry(.024, .032, 6), tiaraHeartMat);
	tiaraHeartTip.position.set(0, 1.342, .05);
	tiaraHeartTip.rotation.x = Math.PI;
	tiaraHeartTip.rotation.y = Math.PI / 4;
	g.add(tiaraHeartTip);
	return g;
}
