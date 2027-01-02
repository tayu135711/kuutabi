/* =========================================================
models-stage12.js — ステージ12(不気味な森)専用モンスター
2026/08/16 新規追加。
仮ボス「毒きのこ」(idx5、models-enemy-types.js内の共通モンスター)からの
差し替え用。マウント(獣)+ライダー(栗の妖精)の2パーツ構成にし、
参考動画(エンゼルライダーの「光のブレス」)と同じ、しゃがんで溜めてから
頭をもたげて全体攻撃を放つ大技を再現する(モーション自体はbattle-effects.js
のtriggerAttackMotion 'breath'型、ビームFXはspawnBreathSweepFX)。
========================================================= */
/** マロンライダーの毛並み・甲冑パーツで使う共通マテリアル生成ヘルパー */
function _mrMat(color, opts = {}) {
	return new THREE.MeshStandardMaterial({
		color,
		flatShading: true,
		roughness: opts.roughness ?? .6,
		metalness: opts.metalness ?? .05
	});
}
/**
* マロンライダー (ステージ12ボス。闇属性。エンゼルライダー(参考動画)の
* 「しゃがみ→頭をもたげてブレスを放つ」大技モーションに合わせて、獣+ライダーの
* 2パーツ構成にしている。獣は栗のイガをイメージした金茶色のたてがみを持つ
* 白獅子、ライダーは栗の妖精。
*/
function buildChestnutRiderBoss(opts = {}) {
	const g = new THREE.Group();
	const ally = !!opts.ally;
	// 2026/12/10 追加(第2形態「剥けた姿」): 殻が割れて中の栗が見える形。
	// たてがみは長く金色に、ライダーの殻は左右に開き、中の栗(実)が顔を出す。
	const phase2 = !!opts.phase2;
	/* ---------- 獣本体(マウント) ---------- */
	const furMat = _mrMat(0xb87a48, { roughness: .75 });
	const furDkMat = _mrMat(9065764, { roughness: .75 });
	const maneMat = _mrMat(5911576, { roughness: .55 });
	const clawMat = _mrMat(3812382, { roughness: .5 });
	// 胴体
	// 2026/08/17 修正(バグ発見・たくあんたく報告): ここが THREE.CapsuleGeometry を
	// 使っていたが、このプロジェクトが同梱しているThree.js(js/vendor/three.min.js、r128)には
	// CapsuleGeometryが存在しない(three.jsへの追加はr142から)。存在しないコンストラクタを
	// 呼ぶと例外が発生し、そのままボスの間セットアップ処理(setupStage12BossArena)が
	// ここで停止していた。壁や回復スポットなど「これより前に配置し終えていたもの」は
	// 表示されるのに、後続のspawnBoss()呼び出しとその後のトースト表示だけが実行されず、
	// 結果として「部屋には入れるが敵の姿が一切ない」という状態になっていた。
	// 対策として、CapsuleGeometryの代わりに縦方向へ引き伸ばしたSphereGeometryで
	// 同じような胴体シルエットを近似する(このプロジェクトの他パーツと同じ手法)。
	const body = new THREE.Mesh(new THREE.SphereGeometry(.34, 10, 8), furMat);
	body.scale.set(1, 1.9, 1);
	body.rotation.z = Math.PI / 2;
	body.position.set(0, .62, 0);
	body.castShadow = true;
	g.add(body);
	// 脚(4本、爪先はやや暗い色)
	[
		[-.32, .32],
		[.32, .32],
		[-.32, -.28],
		[.32, -.28]
	].forEach(([x, z]) => {
		const leg = new THREE.Mesh(new THREE.CylinderGeometry(.09, .11, .46, 7), furDkMat);
		leg.position.set(x, .28, z);
		g.add(leg);
		const paw = new THREE.Mesh(new THREE.SphereGeometry(.12, 8, 6), furDkMat);
		paw.scale.set(1.15, .7, 1.25);
		paw.position.set(x, .07, z + .05);
		g.add(paw);
		for (let c = 0; c < 3; c++) {
			const claw = new THREE.Mesh(new THREE.ConeGeometry(.025, .09, 4), clawMat);
			claw.position.set(x - .06 + c * .06, .03, z + .16);
			claw.rotation.x = Math.PI / 2 + .3;
			g.add(claw);
		}
	});
	// 頭・マズル
	const head = new THREE.Mesh(new THREE.SphereGeometry(.28, 12, 10), furMat);
	head.position.set(0, .92, .48);
	g.add(head);
	const muzzle = new THREE.Mesh(new THREE.SphereGeometry(.16, 10, 8), furMat);
	muzzle.scale.set(1, .85, 1.2);
	muzzle.position.set(0, .84, .72);
	g.add(muzzle);
	// 口(ブレス発射口。閉じた状態でも分かるよう、少し濃い色で影をつける)
	const mouthMat = _mrMat(9058858, { roughness: .8 });
	const mouth = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), mouthMat);
	mouth.rotation.x = Math.PI;
	mouth.position.set(0, .79, .86);
	g.add(mouth);
	// 目(なかまになったら落ち着いた色に。2026/08/04パターン踏襲)
	const eyeMat = new THREE.MeshBasicMaterial({ color: ally ? 2775712 : 3112920 });
	[-.12, .12].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.055, 8, 8), eyeMat);
		eye.position.set(ex, .98, .68);
		g.add(eye);
		const hl = new THREE.Mesh(new THREE.SphereGeometry(.018, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
		hl.position.set(ex + .02, 1, .725);
		g.add(hl);
	});
	// たてがみ(栗のイガをイメージした、頭〜首まわりに広がる金茶色のトゲ)
	// 第2形態ではトゲが長く伸びて金色に輝く(剥けた栗の勢い)
	const maneSpikeCount = 13;
	for (let i = 0; i < maneSpikeCount; i++) {
		const ang = i / maneSpikeCount * Math.PI * 2;
		const spike = new THREE.Mesh(new THREE.ConeGeometry(.05, (phase2 ? .46 : .32) + Math.random() * .1, 5), phase2 ? _mrMat(0xe8a83a, {
			roughness: .4,
			metalness: .25
		}) : maneMat);
		const rx = Math.cos(ang) * .3, rz = Math.sin(ang) * .24;
		spike.position.set(rx, .94 + Math.sin(ang) * .08, .32 + rz * .4);
		spike.rotation.z = -rx * 1.6;
		spike.rotation.x = Math.PI / 2 - .3 - rz;
		g.add(spike);
	}
	// 翼(2枚、風切り羽根を重ねたイメージ)
	[-1, 1].forEach((side) => {
		const wing = new THREE.Group();
		const wingMat = _mrMat(0xd9a23a, { roughness: .6 });
		for (let f = 0; f < 4; f++) {
			const feather = new THREE.Mesh(new THREE.ConeGeometry(.06 - f * .006, .34 - f * .05, 4), f === 0 ? wingMat : furMat);
			feather.rotation.z = Math.PI / 2 + f * .14;
			feather.position.set(side * (.12 + f * .11), .08 - f * .03, 0);
			wing.add(feather);
		}
		wing.position.set(side * .34, .78, .02);
		wing.rotation.y = side * .3;
		g.add(wing);
	});
	// しっぽ(先端がとげ状にふくらむ)
	const tail = new THREE.Mesh(new THREE.CylinderGeometry(.06, .09, .62, 7), furDkMat);
	tail.position.set(0, .58, -.62);
	tail.rotation.x = .5;
	g.add(tail);
	const tailTip = new THREE.Mesh(new THREE.IcosahedronGeometry(.13, 0), maneMat);
	tailTip.position.set(0, .42, -.92);
	g.add(tailTip);
	for (let i = 0; i < 6; i++) {
		const ang = i / 6 * Math.PI * 2;
		const spike = new THREE.Mesh(new THREE.ConeGeometry(.025, .1, 4), maneMat);
		spike.position.set(Math.cos(ang) * .1, .42 + Math.sin(ang) * .08, -.92);
		spike.rotation.x = Math.PI / 2;
		g.add(spike);
	}
	/* ---------- ライダー(栗の妖精) ---------- */
	const rider = new THREE.Group();
	const shellMat = _mrMat(7027230, {
		roughness: .4,
		metalness: .15
	});
	const bellyMat = _mrMat(0xe8d2a0, { roughness: .6 });
	if (!phase2) {
		const shell = new THREE.Mesh(new THREE.SphereGeometry(.19, 12, 10, 0, Math.PI * 2, 0, Math.PI * .72), shellMat);
		shell.position.y = .16;
		rider.add(shell);
		const belly = new THREE.Mesh(new THREE.SphereGeometry(.15, 10, 8, 0, Math.PI * 2, 0, Math.PI * .42), bellyMat);
		belly.position.set(0, .1, .05);
		belly.rotation.x = -.1;
		rider.add(belly);
	} else {
		// 第2形態: 殻が左右に割れて開き、中の栗(実)が黄金に輝いて顔を出す
		const kernelMat = _mrMat(9065764, {
			roughness: .25,
			metalness: .3
		});
		const kernel = new THREE.Mesh(new THREE.SphereGeometry(.17, 12, 10), kernelMat);
		kernel.scale.set(1, 1.15, 1);
		kernel.position.y = .17;
		rider.add(kernel);
		const kernelTop = new THREE.Mesh(new THREE.SphereGeometry(.1, 10, 6, 0, Math.PI * 2, 0, Math.PI * .45), bellyMat);
		kernelTop.position.y = .3;
		rider.add(kernelTop);
		[-1, 1].forEach((side) => {
			const half = new THREE.Mesh(new THREE.SphereGeometry(.2, 10, 8, side < 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI, 0, Math.PI * .72), shellMat);
			half.position.set(side * .1, .14, 0);
			half.rotation.z = side * .95;
			rider.add(half);
		});
	}
	// 葉っぱの芽(このゲーム内の食べ物モンスターに共通の「頭の芽」モチーフ)
	const leafMat = _mrMat(4885050, { roughness: .7 });
	[[-.05, .15], [.05, .1]].forEach(([rz, ry], i) => {
		const leaf = new THREE.Mesh(new THREE.ConeGeometry(.045, phase2 ? .22 : .16, 4), leafMat);
		leaf.position.set(0, (phase2 ? .4 : .32) + ry, rz);
		leaf.rotation.z = i === 0 ? -.3 : .35;
		rider.add(leaf);
	});
	// 小さな腕(たてがみを掴む)
	const armMat = _mrMat(7027230, { roughness: .5 });
	[-1, 1].forEach((side) => {
		const arm = new THREE.Mesh(new THREE.CylinderGeometry(.025, .03, .16, 6), armMat);
		arm.position.set(side * .15, .14, .06);
		arm.rotation.z = side * .6;
		rider.add(arm);
	});
	// 目
	[-.06, .06].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.022, 6, 6), new THREE.MeshBasicMaterial({ color: 1709072 }));
		eye.position.set(ex, .19, .17);
		rider.add(eye);
	});
	const saddle = new THREE.Mesh(new THREE.SphereGeometry(.3, 12, 8), _mrMat(7027230, { roughness: .45 }));
	saddle.scale.set(1.1, .45, 1.15);
	saddle.position.set(0, .94, -.02);
	g.add(saddle);
	rider.position.set(0, 1.04, -.02);
	rider.scale.setScalar(1.45);
	g.add(rider);
	// 第2形態は黄金のオーラで「剥けた栗」の輝きを出す
	if (phase2 && typeof addAuraRing === "function") addAuraRing(g, 0xffb84d, .02, 1.2);
	return g;
}
/** マロンライダー第2形態(剥けた姿)。BOSS_PHASE2_CONFIGS の phase2BuildName から呼ばれる */
function buildChestnutRiderBossPeeled() {
	return buildChestnutRiderBoss({ phase2: true });
}
window.buildChestnutRiderBossPeeled = buildChestnutRiderBossPeeled;
/** マロンライダー(なかま/evolved扱い)。オーラリングを追加するだけの簡易差分 */
function buildChestnutRiderBossEvolved(opts = {}) {
	const g = buildChestnutRiderBoss(opts);
	addAuraRing(g, 0xcf8a2a, .02, 1.15);
	return g;
}
/** ステージ12の偽宝箱から現れるミミック。宝箱の姿を残しつつ、口と目で正体を分かりやすくする。 */
function buildStage12Mimic() {
	const g = buildChest();
	const mouthMat = new THREE.MeshBasicMaterial({ color: 1510680 });
	const toothMat = new THREE.MeshStandardMaterial({
		color: 0xffe8c4,
		flatShading: true
	});
	const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff3e62 });
	const mouth = new THREE.Mesh(new THREE.BoxGeometry(.92, .28, .08), mouthMat);
	mouth.position.set(0, .52, .5);
	g.add(mouth);
	for (let i = 0; i < 7; i++) {
		const tooth = new THREE.Mesh(new THREE.ConeGeometry(.045, .13, 5), toothMat);
		tooth.position.set(-.36 + i * .12, .66, .54);
		tooth.rotation.x = Math.PI;
		g.add(tooth);
	}
	[-.28, .28].forEach((x) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 8), eyeMat);
		eye.position.set(x, 1.02, .48);
		g.add(eye);
	});
	return g;
}
/**
* 2026/12/03 追加(db): あほなミミック。普通のミミックと同じ宝箱の体だが、
* 目がちぐはぐ(左だけ大きい)で舌をべろっと出していて、頭の横に汗マークがついている。
* 頭上の「？」マーカーと合わせて、普通のミミックと見分けられる。
*/
function buildSillyMimic() {
	const g = buildChest();
	const mouthMat = new THREE.MeshBasicMaterial({ color: 1510680 });
	const toothMat = new THREE.MeshStandardMaterial({
		color: 0xffe8c4,
		flatShading: true
	});
	const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff3e62 });
	const mouth = new THREE.Mesh(new THREE.BoxGeometry(.92, .28, .08), mouthMat);
	mouth.position.set(0, .52, .5);
	g.add(mouth);
	for (let i = 0; i < 7; i++) {
		const tooth = new THREE.Mesh(new THREE.ConeGeometry(.045, .13, 5), toothMat);
		tooth.position.set(-.36 + i * .12, .66, .54);
		tooth.rotation.x = Math.PI;
		g.add(tooth);
	}
	// ちぐはぐな目: 左だけ大きく、右は小さく少し下げる
	const eyeL = new THREE.Mesh(new THREE.SphereGeometry(.11, 8, 8), eyeMat);
	eyeL.position.set(-.28, 1.04, .48);
	g.add(eyeL);
	const eyeR = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 8), eyeMat);
	eyeR.position.set(.28, .98, .48);
	g.add(eyeR);
	// 舌をべろっと出している
	const tongueMat = new THREE.MeshStandardMaterial({
		color: 0xff8fb0,
		flatShading: true
	});
	const tongue = new THREE.Mesh(new THREE.BoxGeometry(.3, .26, .06), tongueMat);
	tongue.position.set(.12, .34, .52);
	tongue.rotation.z = -.15;
	g.add(tongue);
	// 汗マーク(あわてている)
	const sweatMat = new THREE.MeshBasicMaterial({ color: 8247295 });
	const sweat = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 8), sweatMat);
	sweat.position.set(.62, 1.12, .48);
	sweat.scale.set(1, 1.4, 1);
	g.add(sweat);
	return g;
}
/**
* 2026/12/03 追加(dq): 板チョコ。迷宮のチョコの壁に擬態して、近づくと飛び出す敵。
* チョコの板そのものの姿で、前面に2列×3段の区切り(かけら)と目・口がついている。
* 目・口は前面の表面より前に出す(埋もれないように)。手足は付けない(limbPolicyForで'none')。
*/
function buildChocoBar() {
	const g = new THREE.Group();
	const slabMat = new THREE.MeshStandardMaterial({
		color: 6109224,
		flatShading: true,
		roughness: .7
	});
	const segMat = new THREE.MeshStandardMaterial({
		color: 9067058,
		flatShading: true,
		roughness: .6
	});
	// 板本体: 幅1.1・高さ1.4・厚さ0.32。地面に立つよう中心を y=0.7 にする
	const slab = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.4, .32), slabMat);
	slab.position.set(0, .7, 0);
	g.add(slab);
	// 区切り: 前面に2列×3段の盛り上がったかけら(前面 z=0.16 より前に出す)
	for (const sx of [-.26, .26]) {
		for (const sy of [
			.32,
			.7,
			1.08
		]) {
			const seg = new THREE.Mesh(new THREE.BoxGeometry(.44, .34, .06), segMat);
			seg.position.set(sx, sy, .19);
			g.add(seg);
		}
	}
	// 目: 上段のかけらの上。白目＋黒い瞳をかけらの前面(0.22)より前に出す
	const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
	const pupilMat = new THREE.MeshBasicMaterial({ color: 1710618 });
	[-.26, .26].forEach((x) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(.11, 10, 10), eyeWhiteMat);
		eye.position.set(x, 1.08, .26);
		g.add(eye);
		const pupil = new THREE.Mesh(new THREE.SphereGeometry(.055, 8, 8), pupilMat);
		pupil.position.set(x, 1.08, .33);
		g.add(pupil);
	});
	// 口: 下段と中段のあいだのすき間(板の前面)に、少し前に出す
	const mouthMat = new THREE.MeshBasicMaterial({ color: 2757640 });
	const mouth = new THREE.Mesh(new THREE.BoxGeometry(.3, .06, .04), mouthMat);
	mouth.position.set(0, .5, .19);
	g.add(mouth);
	return g;
}
/** ステージ12の沼地。踏むと足が取られて移動速度が落ちる。 */
function buildStage12BogPool() {
	const g = new THREE.Group();
	const mud = new THREE.MeshStandardMaterial({
		color: 2505509,
		roughness: 1,
		flatShading: true
	});
	const water = new THREE.MeshStandardMaterial({
		color: 5079656,
		transparent: true,
		opacity: .78,
		roughness: .3
	});
	const rim = new THREE.Mesh(new THREE.CylinderGeometry(.92, 1.05, .08, 12), mud);
	rim.position.y = .04;
	g.add(rim);
	const surface = new THREE.Mesh(new THREE.CylinderGeometry(.78, .82, .035, 12), water);
	surface.position.y = .105;
	g.add(surface);
	const bubbles = [];
	for (let i = 0; i < 4; i++) {
		const bubble = new THREE.Mesh(new THREE.SphereGeometry(.035 + i % 2 * .018, 6, 6), new THREE.MeshBasicMaterial({
			color: 0xa6e0a5,
			transparent: true,
			opacity: .7
		}));
		bubble.position.set(Math.cos(i * 1.7) * .45, .16, Math.sin(i * 1.7) * .45);
		g.add(bubble);
		bubbles.push(bubble);
	}
	g.userData.bogBubbles = bubbles;
	return g;
}
