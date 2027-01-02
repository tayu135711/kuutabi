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
/**
* 菌王の共通の体 (2026/12/28 刷新・kani依頼「ラスボスの見た目もっと凝りたい」)。
* 候補A「王の威厳」を採用。王冠・金色の目・ビブリオの鞭毛を共通の印にし、
* 形態ごとに体の素材を変える(①粘液 ②透ける膜と泡 ③焦げた殻と残り火)。
* 手足は付けない(丸い球状キャラの規則)。数値・報酬・解放・セーブは不変で、
* のこりびの炎は既存の userData.emberFlames / emberGlowMats 経由で
* 待機・ため・必殺・覚醒の明滅(battle-effects.ts)をそのまま受ける。
*/
function buildKinKingBase(look, opts = {}) {
	const g = new THREE.Group();
	const std = (color, o = {}) => new THREE.MeshStandardMaterial({
		color,
		roughness: o.rough ?? .55,
		metalness: o.metal ?? 0,
		flatShading: !!o.flat,
		transparent: !!o.transparent,
		opacity: o.opacity ?? 1,
		emissive: o.emissive ?? 0,
		emissiveIntensity: o.ei ?? 0,
		side: o.side ?? THREE.FrontSide
	});
	const add = (geo, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => {
		const o = new THREE.Mesh(geo, m);
		o.position.set(x, y, z);
		o.scale.set(sx, sy, sz);
		o.castShadow = true;
		o.receiveShadow = true;
		g.add(o);
		return o;
	};
	const ell = (m, x, y, z, rx, ry, rz, seg = 24) => add(new THREE.SphereGeometry(1, seg, Math.max(14, Math.floor(seg * .7))), m, x, y, z, rx, ry, rz);
	const tube = (pts, r, m) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(q[0], q[1], q[2]))), 28, r, 8, false), m);
	const teardrop = (m, x, y, z, sc, flip = false) => {
		const pts = [];
		for (let i = 0; i <= 12; i++) {
			const t = i / 12;
			pts.push(new THREE.Vector2(Math.max(.001, Math.sin(t * Math.PI) * .09 * (1 - t * .35)), t * .44));
		}
		const o = add(new THREE.LatheGeometry(pts, 16), m, x, y, z, sc, sc, sc);
		if (flip) o.rotation.x = Math.PI;
		return o;
	};
	// 本体: 球のままにせず、決定的なうねりで菌のコロニーらしい有機的な面にする
	const bodyMat = std(look.body, {
		rough: look.drips ? .28 : look.bubbles ? .35 : .72,
		emissive: look.emissive,
		ei: look.emissiveIntensity,
		transparent: look.bubbles,
		opacity: look.bubbles ? .94 : 1
	});
	const bodyGeo = new THREE.SphereGeometry(1, 36, 26);
	const pos = bodyGeo.attributes.position;
	const v = new THREE.Vector3();
	for (let i = 0; i < pos.count; i++) {
		v.fromBufferAttribute(pos, i);
		const n = 1 + .035 * Math.sin(v.x * 7 + v.y * 4) + .028 * Math.sin(v.y * 9 - v.z * 5) + .02 * Math.sin(v.z * 11 + v.x * 3);
		v.multiplyScalar(n);
		if (v.y < -.72) v.y = -.72 + (v.y + .72) * .28;
		v.x *= 1.02;
		v.z *= .94;
		pos.setXYZ(i, v.x, v.y, v.z);
	}
	bodyGeo.computeVertexNormals();
	add(bodyGeo, bodyMat, 0, .78, 0, .68, .66, .64);
	// コロニーの盛り上がりと胞子(色は体に寄せ、キャンディみたいにしない)
	const bumpMat = std(look.bump, { rough: .6 });
	const accentMat = std(look.accent, {
		rough: .45,
		emissive: look.accent,
		ei: look.flames ? .3 : .06
	});
	[
		[
			-.56,
			1.04,
			.16,
			.1
		],
		[
			.58,
			.96,
			.12,
			.12
		],
		[
			-.62,
			.64,
			-.05,
			.13
		],
		[
			.61,
			.57,
			-.12,
			.1
		],
		[
			-.4,
			1.24,
			-.25,
			.09
		],
		[
			.36,
			1.27,
			-.22,
			.08
		],
		[
			-.3,
			.3,
			.46,
			.08
		],
		[
			.34,
			.32,
			.42,
			.09
		],
		[
			0,
			1.32,
			-.34,
			.08
		]
	].forEach(([x, y, z, r], i) => {
		ell(i % 3 === 2 ? accentMat : bumpMat, x, y, z, r, r * .82, r, 20);
	});
	for (let i = 0; i < 18; i++) {
		const a = i * 2.399, y = .34 + i * 37 % 78 / 100, rr = .58 + i * 13 % 10 / 100;
		const x = Math.cos(a) * rr, z = Math.sin(a) * rr * .9;
		if (z > .35 && Math.abs(x) < .45 && y > .45 && y < 1.15) continue;
		ell(i % 4 === 3 ? accentMat : bumpMat, x, y, z, .025 + i % 3 * .01, .02, .02, 10);
	}
	// 鞭毛: 腕に見せないよう、体の後ろから1本だけ大きくうねらせる(ビブリオの極鞭毛)
	const tailMat = std(look.dark, { rough: .5 });
	tube([
		[
			.18,
			.42,
			-.5
		],
		[
			.78,
			.3,
			-.68
		],
		[
			1.08,
			.52,
			-.62
		],
		[
			1.22,
			.3,
			-.38
		]
	], .05, tailMat);
	ell(accentMat, 1.24, .29, -.36, .055, .055, .055, 14);
	tube([
		[
			-.15,
			.36,
			-.52
		],
		[
			-.62,
			.24,
			-.7
		],
		[
			-.88,
			.4,
			-.66
		]
	], .028, tailMat);
	// 顔: 金色の虹彩を大きく、重い眉と洞のような口。目は再着色で赤へ寄せない
	const browMat = std(look.dark, { rough: .65 });
	[-1, 1].forEach((side) => {
		ell(std(look.dark, { rough: .8 }), side * .25, .96, .52, .17, .19, .08, 24);
		const irisMat = std(opts.ally ? 2763306 : look.eye, {
			rough: .22,
			emissive: opts.ally ? 0 : look.eye,
			ei: .25
		});
		irisMat.userData = { preserveBossEyeColor: !opts.ally };
		ell(irisMat, side * .25, .96, .58, .135, .16, .075, 28);
		ell(std(1445138, { rough: .25 }), side * .235, .95, .645, .055, .085, .035, 20);
		ell(std(0xffffff, {
			rough: .1,
			emissive: 0xffffff,
			ei: .6
		}), side * .2, 1.02, .675, .025, .035, .015, 12);
		const brow = add(new THREE.BoxGeometry(.3, .065, .07), browMat, side * .25, 1.13, .58);
		brow.rotation.z = side * .34;
		brow.rotation.y = -side * .18;
		ell(bodyMat, side * .43, .68, .42, .17, .13, .12, 24);
	});
	ell(std(2164754, { rough: .75 }), 0, .57, .55, .3, .15, .1, 32);
	ell(std(look.flames ? 0xd95f16 : 0x9c3d5c, {
		rough: .45,
		emissive: look.flames ? 0xc23c00 : 3342353,
		ei: look.flames ? .8 : .15
	}), 0, .5, .61, .165, .055, .045, 24);
	const toothMat = std(0xfff3d6, { rough: .35 });
	[
		-.18,
		0,
		.18
	].forEach((x, i) => {
		const t = add(new THREE.ConeGeometry(.035, i === 1 ? .13 : .18, 8), toothMat, x, .63, .64);
		t.rotation.x = Math.PI;
		t.rotation.z = (i - 1) * .06;
	});
	[-.14, .14].forEach((x) => {
		add(new THREE.ConeGeometry(.03, .11, 8), toothMat, x, .47, .64);
	});
	// 王冠: 帯・縁・8つの尖り・中央の菌の核。形態ごとに傾きと浮きが変わる
	const crown = new THREE.Group();
	const crownMat = std(look.crown, {
		metal: .72,
		rough: .28,
		emissive: 2101760,
		ei: .2
	});
	const R = .39, H = .2;
	const band = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 1.04, H, 36, 1, true), std(look.crown, {
		metal: .72,
		rough: .3,
		side: THREE.DoubleSide,
		emissive: 2101760,
		ei: .2
	}));
	crown.add(band);
	[-H / 2, H / 2].forEach((y) => {
		const rim = new THREE.Mesh(new THREE.TorusGeometry(R, .035, 10, 40), crownMat);
		rim.position.y = y;
		rim.rotation.x = Math.PI / 2;
		crown.add(rim);
	});
	for (let i = 0; i < 8; i++) {
		const a = i / 8 * Math.PI * 2;
		const h = .3 * (.78 + .3 * Math.max(0, Math.sin(a)));
		const spike = new THREE.Mesh(new THREE.ConeGeometry(.085, h, 4), crownMat);
		spike.position.set(Math.sin(a) * R, H / 2 + h / 2 - .02, Math.cos(a) * R);
		spike.rotation.y = a;
		spike.scale.z = .55;
		if (look.flames && i === 5) spike.rotation.z = -.28;
		crown.add(spike);
		const gem = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), std(i % 2 ? look.accent : 8003371, {
			rough: .2,
			emissive: i % 2 ? look.accent : 3342346,
			ei: .3
		}));
		gem.position.set(Math.sin(a) * (R + .015), 0, Math.cos(a) * (R + .015));
		gem.scale.set(.045, .06, .03);
		crown.add(gem);
	}
	const core = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16), std(look.accent, {
		rough: .15,
		emissive: look.accent,
		ei: .55
	}));
	core.position.set(0, .02, R + .02);
	core.scale.set(.085, .11, .045);
	crown.add(core);
	crown.position.y = 1.42;
	if (look.drips) {
		crown.rotation.z = .1;
		crown.position.y -= .05;
	}
	if (look.bubbles) {
		crown.rotation.z = -.08;
		crown.position.y += .1;
	}
	if (look.flames) crown.rotation.z = -.06;
	g.add(crown);
	// ①ベタベタ: 粘液だまりと垂れるしずく
	if (look.drips) {
		const puddle = add(new THREE.CircleGeometry(.88, 40), std(2363955, { rough: .18 }), 0, .035, 0);
		puddle.rotation.x = -Math.PI / 2;
		puddle.scale.y = .78;
		[
			[
				-.48,
				.48,
				.38,
				.85
			],
			[
				.5,
				.52,
				.3,
				.75
			],
			[
				-.66,
				.66,
				-.05,
				.65
			],
			[
				.68,
				.7,
				-.12,
				.7
			]
		].forEach(([x, y, z, sc]) => {
			teardrop(bodyMat, x, y, z, sc, true);
		});
		teardrop(bumpMat, .34, 1.42, .38, .6, true);
	}
	// ②ぷくぷく: 内側の核・透ける膜・泡の襟
	if (look.bubbles) {
		ell(std(867642, {
			rough: .4,
			emissive: 666152,
			ei: .35
		}), 0, .76, -.08, .34, .36, .3, 32);
		ell(std(0x9fd8d2, {
			rough: .12,
			transparent: true,
			opacity: .18
		}), 0, .8, 0, .72, .7, .67, 40);
		const bubbleMat = std(0xa8d8d2, {
			rough: .15,
			transparent: true,
			opacity: .38
		});
		[
			[
				-.58,
				1.12,
				.28,
				.17
			],
			[
				.62,
				1.02,
				.22,
				.2
			],
			[
				-.48,
				.42,
				.5,
				.14
			],
			[
				.52,
				.38,
				.42,
				.16
			],
			[
				.08,
				1.48,
				-.28,
				.13
			],
			[
				-.25,
				.24,
				-.52,
				.12
			],
			[
				.3,
				.86,
				.55,
				.09
			],
			[
				-.34,
				.82,
				.54,
				.075
			]
		].forEach(([x, y, z, r]) => {
			ell(bubbleMat, x, y, z, r, r, r, 24);
		});
		for (let i = 0; i < 12; i++) {
			const a = i / 12 * Math.PI * 2;
			ell(bubbleMat, Math.sin(a) * .58, .28 + i % 2 * .05, Math.cos(a) * .5, .09 + i % 3 * .018, .09, .09, 18);
		}
	}
	// ③のこりび: 焦げた殻・光るひび・炎のたてがみ・灰
	if (look.flames) {
		const crustMat = std(2363404, {
			rough: .9,
			flat: true
		});
		[
			[
				-.48,
				1.05,
				.34,
				.22
			],
			[
				.5,
				1,
				.3,
				.25
			],
			[
				-.62,
				.66,
				.18,
				.24
			],
			[
				.64,
				.6,
				.12,
				.22
			],
			[
				-.3,
				.3,
				.5,
				.2
			],
			[
				.34,
				.28,
				.48,
				.18
			],
			[
				0,
				1.28,
				-.28,
				.24
			]
		].forEach(([x, y, z, r], i) => {
			const plate = add(new THREE.DodecahedronGeometry(r, 0), crustMat, x, y, z);
			plate.scale.set(1, .62, .38);
			plate.rotation.set(i * .4, i * .7, i * .25);
		});
		const crackMat = std(0xe8891f, {
			emissive: 0xc23c00,
			ei: 1.2,
			rough: .3
		});
		tube([
			[
				-.42,
				.92,
				.55
			],
			[
				-.28,
				.76,
				.62
			],
			[
				-.36,
				.58,
				.58
			],
			[
				-.2,
				.42,
				.6
			]
		], .012, crackMat);
		tube([
			[
				.44,
				.88,
				.54
			],
			[
				.3,
				.72,
				.62
			],
			[
				.42,
				.54,
				.56
			],
			[
				.26,
				.36,
				.58
			]
		], .012, crackMat);
		tube([
			[
				0,
				1.22,
				.48
			],
			[
				.06,
				1.05,
				.58
			],
			[
				-.03,
				.9,
				.62
			]
		], .01, crackMat);
		const flameMat = std(0xb94a10, {
			emissive: 9055232,
			ei: .9,
			rough: .4,
			transparent: true,
			opacity: .92
		});
		const flameInnerMat = std(0xe8891f, {
			emissive: 0xb95a00,
			ei: 1.1,
			rough: .35,
			transparent: true,
			opacity: .9
		});
		const emberFlames = [];
		[
			[
				-.38,
				1.4,
				-.18,
				.45
			],
			[
				-.18,
				1.5,
				-.24,
				.62
			],
			[
				0,
				1.56,
				-.28,
				.72
			],
			[
				.2,
				1.5,
				-.24,
				.62
			],
			[
				.4,
				1.4,
				-.18,
				.45
			]
		].forEach(([x, y, z, sc]) => {
			const outer = teardrop(flameMat, x, y, z, sc);
			outer.scale.set(sc * .72, sc * 1.55, sc * .72);
			outer.rotation.z = x * .35;
			const inner = teardrop(flameInnerMat, x, y + .03, z + .025, sc * .55);
			inner.scale.set(sc * .4, sc * 1, sc * .4);
			emberFlames.push(outer, inner);
		});
		for (let i = 0; i < 14; i++) {
			const a = i * 2.4;
			ell(std(i % 3 ? 0xd97a2a : 5588036, {
				emissive: i % 3 ? 9059328 : 0,
				ei: .7
			}), Math.cos(a) * (.55 + i % 4 * .12), .25 + i * 29 % 110 / 100, Math.sin(a) * .45, .025, .025, .025, 10);
		}
		g.userData.emberFlames = emberFlames;
		g.userData.emberGlowMats = [
			{
				mat: flameMat,
				base: .9
			},
			{
				mat: flameInnerMat,
				base: 1.1
			},
			{
				mat: crackMat,
				base: 1.2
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
/**
* ラスボス刷新 (2026/12/28 kani決定)。
* 第一形態は微妙で地味な姿、第二形態は菌王ビブリオ大王の真の姿。
* カビのコロニーが体そのもので、傘と王冠、怖い顔、黄緑の胞子袋、菌糸の腕、触手の足。
* 数値・報酬・解放・セーブは不変。
*/
function buildLastBossForm1(opts = {}) {
	const g = new THREE.Group();
	const std = (color, o = {}) => new THREE.MeshStandardMaterial({
		color,
		roughness: o.rough ?? .85,
		metalness: 0,
		flatShading: !!o.flat,
		transparent: !!o.transparent,
		opacity: o.opacity ?? 1
	});
	const add = (geo, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => {
		const o = new THREE.Mesh(geo, m);
		o.position.set(x, y, z);
		o.scale.set(sx, sy, sz);
		o.castShadow = true;
		o.receiveShadow = true;
		g.add(o);
		return o;
	};
	const ell = (m, x, y, z, rx, ry, rz) => add(new THREE.SphereGeometry(1, 28, 20), m, x, y, z, rx, ry, rz);
	const tube = (pts, r, m) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(q[0], q[1], q[2]))), 24, r, 7, false), m);
	const bodyMat = std(9407126), darkMat = std(6117734), paleMat = std(0xb8b2bd);
	// 少ししぼんだ体。うねりで「元気のない」面にする
	const bodyGeo = new THREE.SphereGeometry(1, 32, 22);
	const pos = bodyGeo.attributes.position;
	const v = new THREE.Vector3();
	for (let i = 0; i < pos.count; i++) {
		v.fromBufferAttribute(pos, i);
		const n = 1 + .03 * Math.sin(v.x * 6 + v.y * 3) - .04 * Math.max(0, v.y);
		v.multiplyScalar(n);
		if (v.y < -.7) v.y = -.7 + (v.y + .7) * .3;
		pos.setXYZ(i, v.x, v.y, v.z);
	}
	bodyGeo.computeVertexNormals();
	add(bodyGeo, bodyMat, 0, .62, 0, .54, .5, .5);
	ell(paleMat, -.2, .8, .36, .2, .15, .11);
	ell(darkMat, .36, .44, .32, .14, .1, .09);
	ell(paleMat, .24, .94, -.16, .12, .09, .11);
	ell(darkMat, -.44, .58, -.1, .11, .14, .11);
	// 小さな芽ひとつだけ
	tube([
		[
			0,
			1.08,
			0
		],
		[
			.03,
			1.26,
			0
		],
		[
			.11,
			1.36,
			0
		]
	], .022, darkMat);
	const leaf = ell(std(8227442), .18, 1.38, 0, .12, .045, .06);
	leaf.rotation.z = -.5;
	// 眠そうな小さい目とへの字口
	[-1, 1].forEach((side) => {
		ell(std(opts.ally ? 2762544 : 2367278), side * .18, .72, .47, .038, .055, .028);
		const lid = add(new THREE.BoxGeometry(.14, .028, .03), darkMat, side * .18, .79, .48);
		lid.rotation.z = side * .2;
		ell(std(0xa89aa4), side * .36, .57, .38, .09, .05, .05);
	});
	tube([
		[
			-.09,
			.49,
			.5
		],
		[
			0,
			.45,
			.53
		],
		[
			.09,
			.49,
			.5
		]
	], .015, std(3814720));
	// ほつれた裾と力のない尾
	for (let i = 0; i < 8; i++) {
		const a = i / 8 * Math.PI * 2;
		ell(i % 2 ? darkMat : bodyMat, Math.sin(a) * .47, .15, Math.cos(a) * .43, .13, .09, .11);
	}
	tube([
		[
			-.12,
			.34,
			-.44
		],
		[
			-.58,
			.2,
			-.64
		],
		[
			-.82,
			.3,
			-.56
		]
	], .028, darkMat);
	g.scale.setScalar(.95);
	return g;
}
function buildMoldKing(opts = {}) {
	const g = new THREE.Group();
	const std = (color, o = {}) => new THREE.MeshStandardMaterial({
		color,
		roughness: o.rough ?? .6,
		metalness: o.metal ?? .05,
		flatShading: !!o.flat,
		transparent: !!o.transparent,
		opacity: o.opacity ?? 1,
		emissive: o.emissive ?? 0,
		emissiveIntensity: o.ei ?? 0
	});
	const add = (geo, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => {
		const o = new THREE.Mesh(geo, m);
		o.position.set(x, y, z);
		o.scale.set(sx, sy, sz);
		o.castShadow = true;
		o.receiveShadow = true;
		g.add(o);
		return o;
	};
	const ell = (m, x, y, z, rx, ry, rz) => add(new THREE.SphereGeometry(1, 36, 26), m, x, y, z, rx, ry, rz);
	const tube = (pts, r, m) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(q[0], q[1], q[2]))), 36, r, 10, false), m);
	const cone = (m, r, h, x, y, z) => add(new THREE.ConeGeometry(r, h, 9), m, x, y, z);
	// 球を変形して一枚の面らしくする。プリミティブの継ぎ目を減らす
	const sculpt = (m, x, y, z, rx, ry, rz, amp = .04, freq = 5) => {
		const geo = new THREE.SphereGeometry(1, 48, 34);
		const pos = geo.attributes.position;
		const v = new THREE.Vector3();
		for (let i = 0; i < pos.count; i++) {
			v.fromBufferAttribute(pos, i);
			const n = 1 + amp * Math.sin(v.x * freq + v.y * freq * .7) + amp * .6 * Math.sin(v.z * freq * 1.3 - v.y * 3);
			v.multiplyScalar(n);
			pos.setXYZ(i, v.x, v.y, v.z);
		}
		geo.computeVertexNormals();
		return add(geo, m, x, y, z, rx, ry, rz);
	};
	// 先細りの触手・腕。一定太さのチューブより生き物らしく
	const limb = (pts, r0, r1, m) => {
		const curve = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(q[0], q[1], q[2])));
		const N = 42;
		for (let i = 0; i <= N; i++) {
			const t = i / N;
			const pt = curve.getPoint(t);
			const r = r0 + (r1 - r0) * t;
			ell(m, pt.x, pt.y, pt.z, r, r * .92, r);
		}
	};
	// 菌王ビブリオ大王の真の姿。大きなカビのコロニーが体そのもの。
	// 傘と王冠が一体化した頭、その下の怖い顔、黄緑の胞子袋の腹、
	// 横へ広がる菌糸の腕、イカの触手の足。部品は増やさず一つの菌としてつなぐ。
	const body = std(2364982, {
		rough: .72,
		metal: .04
	});
	const bodyDark = std(1774124, {
		rough: .55,
		metal: .1
	});
	const capMat = std(3811928, {
		rough: .68,
		metal: .05
	});
	const moldWhite = std(0xcfd4bd, {
		rough: .95,
		metal: 0
	});
	const moldGreen = std(3500878, {
		rough: .75,
		metal: .05
	});
	const gold = std(0xd9a83c, {
		rough: .22,
		metal: .85,
		emissive: 2759168,
		ei: .25
	});
	const bone = std(0xe6e0cc, {
		rough: .45,
		metal: .05
	});
	const glowMat = std(6547594, {
		rough: .15,
		metal: 0,
		emissive: 2074703,
		ei: .95
	});
	const glowCoreMat = std(0xd8ffd8, {
		rough: .1,
		metal: 0,
		emissive: 6547594,
		ei: 1.15
	});
	const fluidMat = std(8373288, {
		rough: .38,
		metal: 0,
		transparent: true,
		opacity: .96,
		emissive: 3038728,
		ei: .42
	});
	// 体。横に広く重いコロニー
	const torsoMesh = sculpt(body, -.08, 1.28, -.1, 1.02, 1.08, .86, .05, 4);
	torsoMesh.rotation.z = .14;
	torsoMesh.rotation.x = .18;
	ell(bodyDark, 0, .72, -.16, .92, .62, .72);
	// 頭はエイリアンらしく、横に広く後ろへ長く伸びる
	sculpt(capMat, .18, 2.72, -.34, 1.02, .62, .92, .045, 5);
	sculpt(body, -.42, 2.28, .18, .78, .48, .66, .04, 5);
	ell(bodyDark, 0, 2.34, .08, .88, .34, .68);
	ell(capMat, 0, 2.76, -.52, .72, .34, .62);
	// カビの綿毛は傘と肩に少しだけ
	[
		[
			-.72,
			2.86,
			.3,
			.28
		],
		[
			.64,
			2.92,
			.22,
			.22
		],
		[
			.08,
			3.02,
			.16,
			.18
		]
	].forEach(([x, y, z, r], i) => {
		ell(i % 2 ? moldGreen : moldWhite, x, y, z, r, r * .58, r * .55);
		ell(i % 2 ? moldWhite : moldGreen, x + r * .5, y + r * .28, z + .04, r * .55, r * .38, r * .4);
	});
	// 胞子の柄と玉は3本だけ
	[
		[
			-.44,
			2.78,
			.08
		],
		[
			.4,
			2.84,
			0
		],
		[
			.02,
			2.9,
			-.14
		]
	].forEach(([x, y, z]) => {
		tube([[
			x,
			y - .24,
			z
		], [
			x + .05,
			y,
			z
		]], .022, moldWhite);
		ell(glowMat, x + .06, y + .07, z, .065, .08, .065);
	});
	// 顎と首と肩で頭と体をつなぐ
	ell(bodyDark, 0, 2.02, .34, .72, .36, .52);
	ell(body, -.86, 1.78, .02, .34, .3, .34);
	ell(body, .86, 1.78, .02, .34, .3, .34);
	tube([
		[
			-.62,
			2.34,
			.42
		],
		[
			0,
			2.42,
			.54
		],
		[
			.62,
			2.34,
			.42
		]
	], .045, capMat);
	// 顔は傘の下。集まった目と大きく裂けた口
	const eyeMat = std(opts.ally ? 2762544 : 9109338, {
		rough: .12,
		metal: 0,
		emissive: opts.ally ? 0 : 3851294,
		ei: 1.7
	});
	eyeMat.userData = { preserveBossEyeColor: !opts.ally };
	[
		[
			-.54,
			2.08,
			.68,
			.195
		],
		[
			.54,
			2.08,
			.68,
			.195
		],
		[
			-.2,
			2.16,
			.7,
			.06
		],
		[
			.2,
			2.14,
			.7,
			.06
		],
		[
			0,
			2.24,
			.62,
			.075
		]
	].forEach(([x, y, z, r]) => {
		const eye = ell(eyeMat, x, y, z, r * 1.35, r * .72, r * .55);
		eye.rotation.z = x < 0 ? -.45 : .45;
		ell(std(659978, {
			rough: .4,
			metal: 0
		}), x, y, z + r * .45, r * .38, r * .55, r * .3);
	});
	[-1, 1].forEach((side) => {
		const brow = add(new THREE.BoxGeometry(.38, .08, .08), bodyDark, side * .5, 2.52, .62);
		brow.rotation.z = side * .55;
	});
	ell(std(659978, {
		rough: .6,
		metal: 0
	}), 0, 1.94, .76, .48, .15, .13);
	for (let i = 0; i < 6; i++) {
		const tooth = cone(bone, .072, [
			.28,
			.38,
			.32,
			.32,
			.38,
			.28
		][i], -.375 + i * .15, 1.88, .88);
		tooth.rotation.x = Math.PI;
	}
	// 腹。黄緑の胞子と腐敗液がたまった袋。ひび割れて光る
	ell(std(4880926, {
		rough: .35,
		metal: 0,
		emissive: 1985032,
		ei: .5
	}), 0, .92, .52, .62, .7, .44);
	sculpt(fluidMat, -.08, 1, .58, .42, .52, .34, .04, 7);
	[
		[
			-.2,
			1.1,
			.94,
			.08
		],
		[
			.18,
			.82,
			.96,
			.095
		],
		[
			-.08,
			.58,
			.9,
			.07
		]
	].forEach(([x, y, z, r]) => {
		ell(glowCoreMat, x, y, z, r, r * .82, r * .45);
	});
	for (let i = 0; i < 2; i++) {
		const y = 1.18 - i * .42;
		tube([
			[
				-.48,
				y,
				.86
			],
			[
				-.16,
				y + .06,
				.98
			],
			[
				.2,
				y - .04,
				.98
			],
			[
				.48,
				y + .04,
				.86
			]
		], .018, bodyDark);
	}
	// 腕は左右非対称。右だけ異常に巨大で地面に着き、左は細く垂れる
	limb([
		[
			.58,
			1.96,
			.08
		],
		[
			1.34,
			1.58,
			.3
		],
		[
			1.82,
			.96,
			.52
		],
		[
			1.94,
			.38,
			.66
		]
	], .52, .34, body);
	limb([
		[
			-.72,
			1.78,
			.06
		],
		[
			-1.18,
			1.28,
			.2
		],
		[
			-1.34,
			.72,
			.34
		]
	], .2, .1, body);
	for (let i = 0; i < 4; i++) {
		const claw = cone(bone, .085 - i * .012, .62 - i * .09, 1.62 + i * .22, .24, .78);
		claw.rotation.x = Math.PI * .72;
		claw.rotation.z = -.35 + i * .18;
		const thinClaw = cone(bone, .04, .34, -1.44 + i * .09, .52, .42);
		thinClaw.rotation.x = Math.PI;
	}
	// 脚は太く短く、前かがみの巨体を支える
	[-1, 1].forEach((side) => {
		limb([
			[
				side * .48,
				.82,
				.02
			],
			[
				side * .72,
				.44,
				.2
			],
			[
				side * .78,
				.16,
				.42
			]
		], .34, .24, body);
		for (let i = 0; i < 3; i++) {
			const toe = cone(bone, .06, .36, side * .78 + (i - 1) * .18, .1, .68);
			toe.rotation.x = Math.PI * .62;
		}
	});
	// 背中の菌の塊とキノコ、胞子嚢。王冠状に盛り上がる
	[
		[
			-.78,
			3.02,
			-.28,
			.42
		],
		[
			-.18,
			3.28,
			-.38,
			.52
		],
		[
			.48,
			3.16,
			-.34,
			.44
		],
		[
			.92,
			2.82,
			-.24,
			.34
		],
		[
			-1.02,
			2.66,
			-.18,
			.3
		]
	].forEach(([x, y, z, r]) => {
		tube([[
			x,
			y - .34,
			z
		], [
			x + .04,
			y - .1,
			z
		]], .07, moldWhite);
		const cap = sculpt(capMat, x, y, z, r, r * .34, r * .82, .03, 6);
		cap.rotation.z = x < 0 ? .16 : -.12;
	});
	[
		[
			-.52,
			3.34,
			-.1,
			.13
		],
		[
			.22,
			3.52,
			-.16,
			.17
		],
		[
			.72,
			3.3,
			-.06,
			.11
		],
		[
			1.08,
			2.96,
			.02,
			.09
		]
	].forEach(([x, y, z, r]) => {
		tube([[
			x,
			y - .42,
			z
		], [
			x + .06,
			y - .12,
			z
		]], .028, moldWhite);
		ell(std(0xd8e6a8, {
			rough: .25,
			transparent: true,
			opacity: .9,
			emissive: 4876816,
			ei: .35
		}), x + .07, y, z, r, r * 1.25, r);
	});
	// 胞子の光の粒。覚醒・ため・必殺の明滅は既存の ember 参照で受ける
	const flames = [];
	[
		[
			-1.3,
			2.3,
			.3
		],
		[
			1.3,
			2.3,
			.3
		],
		[
			-1.55,
			1.3,
			.2
		],
		[
			1.55,
			1.3,
			.2
		],
		[
			0,
			3.05,
			-.2
		]
	].forEach(([x, y, z]) => {
		const f = ell(glowMat, x, y, z, .055, .085, .055);
		flames.push(f);
	});
	g.userData.emberFlames = flames;
	g.userData.emberGlowMats = [{
		mat: glowMat,
		base: .95
	}, {
		mat: glowCoreMat,
		base: 1.15
	}];
	g.scale.setScalar(1.02);
	return g;
}
/** ①ベタベタ菌王: 闇属性。紫黒い粘液。「つけない」(まず付着させない)の段階 */
function buildKinKingSticky(opts = {}) {
	// 2026/12/28 kani依頼: 第一形態はGLB(models-final-boss-glb.ts)。
	// 未読み込み・失敗時は手組み(buildLastBossForm1)へフォールバックする。
	const glb = typeof window !== "undefined" ? window.buildFinalBossGlbModel : null;
	return typeof glb === "function" ? glb("form1", buildLastBossForm1, opts) : buildLastBossForm1(opts);
}
/** ②ぷくぷく菌王: 水属性。青緑の透ける膜と泡。「増やさない」(菌が増える)の段階 */
function buildKinKingPuffy(opts = {}) {
	return buildKinKingBase({
		body: 1527627,
		dark: 798508,
		bump: 3109225,
		accent: 0x9fd8d2,
		eye: 0xffe14a,
		crown: 0xe3bd4e,
		emissive: 534052,
		emissiveIntensity: .18,
		scale: 1.12,
		drips: false,
		bubbles: true,
		flames: false
	}, opts);
}
/** ③のこりび菌王: 炎属性。焦げた殻と残り火。「やっつける」(加熱)の段階 */
// 透過画像版ラスボス。false に戻すと元の3D版(buildMoldKing)へ即戻せる。
const KIN_KING_USE_SPRITE = false;
function buildKinKingSprite(opts = {}) {
	const g = new THREE.Group();
	const tex = new THREE.TextureLoader().load("images/models/kin-king/kin-king-sprite.png");
	tex.colorSpace = THREE.SRGBColorSpace;
	const mat = new THREE.MeshBasicMaterial({
		map: tex,
		transparent: true,
		alphaTest: .03,
		side: THREE.DoubleSide
	});
	const plane = new THREE.Mesh(new THREE.PlaneGeometry(2.75, 3.56), mat);
	plane.position.y = 1.78;
	plane.name = "kinKingSpritePlane";
	g.add(plane);
	// 核だけ明滅: 同じ絵の核部分を切り取った面を加算で重ねる(丸は描かない)
	const coreTex = tex.clone();
	coreTex.repeat.set(.24, .18);
	coreTex.offset.set(.25, .42);
	coreTex.needsUpdate = true;
	const coreMat = new THREE.MeshBasicMaterial({
		map: coreTex,
		transparent: true,
		opacity: .25,
		blending: THREE.AdditiveBlending,
		depthWrite: false
	});
	const core = new THREE.Mesh(new THREE.PlaneGeometry(.66, .64), coreMat);
	core.position.set(-.28, 1.72, .03);
	core.name = "kinKingSpriteCore";
	g.add(core);
	// 楕円の柔らかい影
	const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({
		color: 0,
		transparent: true,
		opacity: .34,
		depthWrite: false
	}));
	shadow.rotation.x = -Math.PI / 2;
	shadow.scale.set(1.25, .42, 1);
	shadow.position.y = .02;
	shadow.name = "kinKingSpriteShadow";
	g.add(shadow);
	// 爪の軌跡(攻撃中だけ表示)
	const clawMat = new THREE.LineBasicMaterial({
		color: 0xeaffb0,
		transparent: true,
		opacity: 0
	});
	const clawPts = [];
	[
		[
			.9,
			1.5,
			.05,
			.1,
			1.05,
			.05
		],
		[
			1,
			1.25,
			.05,
			.25,
			.82,
			.05
		],
		[
			1.05,
			1,
			.05,
			.4,
			.62,
			.05
		]
	].forEach((q) => {
		clawPts.push(new THREE.Vector3(q[0], q[1], q[2]), new THREE.Vector3(q[3], q[4], q[5]));
	});
	const claw = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(clawPts), clawMat);
	claw.name = "kinKingSpriteClaw";
	g.add(claw);
	// 胞子の粒子(覚醒で増える)。既存 emberFlames の更新で揺らす
	const flames = [];
	const sporeMat = new THREE.MeshBasicMaterial({
		color: 0xcfff7a,
		transparent: true,
		opacity: .75
	});
	for (let i = 0; i < 18; i++) {
		const f = new THREE.Mesh(new THREE.SphereGeometry(.025, 6, 5), sporeMat.clone());
		f.position.set(Math.sin(i * 2.4) * 1.05, .5 + i % 6 * .45, .12);
		flames.push(f);
		g.add(f);
	}
	g.userData.emberFlames = flames;
	g.userData.emberGlowMats = [{
		mat: coreMat,
		base: .35
	}];
	g.userData.kinKingSprite = {
		plane,
		core,
		shadow,
		claw,
		mat,
		coreMat,
		clawMat
	};
	g.scale.setScalar(.92);
	return g;
}
function buildKinKingEmber(opts = {}) {
	// 2026/12/28 kani依頼: 第二形態はGLB(models-final-boss-glb.ts)。
	// 未読み込み・失敗時は手組み(buildMoldKing)へフォールバックする。
	if (KIN_KING_USE_SPRITE) return buildKinKingSprite(opts);
	const glb = typeof window !== "undefined" ? window.buildFinalBossGlbModel : null;
	return typeof glb === "function" ? glb("form2", buildMoldKing, opts) : buildMoldKing(opts);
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
