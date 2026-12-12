/** 名前つき村人の個別デザイン(書き換えるときはこの表だけを編集すればよい) */
const VILLAGER_LOOKS = {
	// 元の「心配顔の老人」(頭巾+白ひげ+杖)はこの人に引き継ぐ
	"村の老人": {
		kind: "elder",
		skin: 0xd8b088,
		robe: 8032106,
		trim: 0xe8d29a,
		hair: 0xe8e8e8,
		hat: "hood",
		hatColor: 8032106,
		beard: "white",
		prop: "cane",
		apron: null,
		worried: true
	},
	"パン屋のおじいさん": {
		kind: "elder",
		skin: 0xe8bc94,
		robe: 0xf4efe4,
		trim: 0xc98b4a,
		hair: 0xf2f2f2,
		hat: "baker",
		hatColor: 0xffffff,
		beard: "mustache",
		prop: "none",
		apron: 0xc98b4a,
		worried: false
	},
	"先代の修行者": {
		kind: "elder",
		skin: 0xc9a07a,
		robe: 0xb5651d,
		trim: 0xf0d9a0,
		hair: null,
		hat: "headband",
		hatColor: 0xd03030,
		beard: "white",
		prop: "cane",
		apron: null,
		worried: false
	},
	"南国のおばあ": {
		kind: "granny",
		skin: 0xc99565,
		robe: 0xe8845a,
		trim: 0xfff0b0,
		hair: 0xf0f0f0,
		hat: "flower",
		hatColor: 0xff6fa0,
		beard: "none",
		prop: "basket",
		apron: null,
		worried: false
	},
	"年老いた漁師": {
		kind: "elder",
		skin: 0xb98558,
		robe: 4157327,
		trim: 0xd8e8f0,
		hair: 0xe0e0e0,
		hat: "straw",
		hatColor: 0xe0c070,
		beard: "white",
		prop: "rod",
		apron: null,
		worried: false
	},
	"港のおかみさん": {
		kind: "woman",
		skin: 1578e4,
		robe: 3836584,
		trim: 0xe8f4f8,
		hair: 6962984,
		hat: "kerchief",
		hatColor: 0xd8505a,
		beard: "none",
		prop: "basket",
		apron: 0xfff6e6,
		worried: false
	},
	"炭焼き職人": {
		kind: "man",
		skin: 0xc89a78,
		robe: 4868690,
		trim: 0x9a9aa4,
		hair: 2761768,
		hat: "headband",
		hatColor: 0xf0f0f0,
		beard: "stubble",
		prop: "none",
		apron: 3026484,
		worried: false,
		soot: true
	},
	"わがし屋の女将": {
		kind: "woman",
		skin: 0xf6d8bc,
		robe: 0xd96a8a,
		trim: 0xfff0f0,
		hair: 2760740,
		hat: "bun",
		hatColor: 0xe8c040,
		beard: "none",
		prop: "none",
		apron: 0xfff6f0,
		worried: false
	}
};
const VILLAGER_SKIN_TONES = [
	0xf6d8bc,
	1578e4,
	0xe6b98f,
	0xd8b088,
	0xc99565,
	0xb98558
];
const VILLAGER_ROBE_COLORS = [
	8032106,
	5997230,
	0xc0675a,
	9071272,
	0xd0a040,
	5216906,
	0xc87a9a,
	9075290
];
const VILLAGER_HAIR_COLORS = [
	2760740,
	5913126,
	8014378,
	3876682,
	9071162
];
function villagerHash(text) {
	let h = 0x811c9dc5;
	for (let i = 0; i < text.length; i++) {
		h ^= text.charCodeAt(i);
		h = Math.imul(h, 16777619);
	}
	return h >>> 0;
}
/** 名前から見た目の設定を決める。表にある名前はそのまま、無い名前は言葉と名前のハッシュで作る */
function resolveVillagerLook(name) {
	const key = name || "";
	const preset = VILLAGER_LOOKS[key];
	if (preset) return preset;
	// 名前なし(従来の呼び出し)は、元の「村の老人」と同じ見た目にして互換を保つ
	if (!key) return VILLAGER_LOOKS["村の老人"];
	const h = villagerHash(key);
	const pick = (arr, shift) => arr[((h >>> shift) % arr.length + arr.length) % arr.length];
	let kind = "man";
	if (/おばあ|おばば|ばあ|おかみ|女将/.test(key)) kind = /おかみ|女将/.test(key) ? "woman" : "granny";
	else if (/じいさん|じい|おじい|老人|長老|網元/.test(key)) kind = "elder";
	else if (/子|こども|キッズ|わらべ/.test(key)) kind = "child";
	else if (/娘|むすめ|姉|おねえ|女/.test(key)) kind = "woman";
	else if (/店主|てんしゅ|主人|おやじ/.test(key)) kind = h & 1 ? "man" : "woman";
	const robe = pick(VILLAGER_ROBE_COLORS, 3);
	const old = kind === "elder" || kind === "granny";
	const hairColor = old ? 0xeeeeee : pick(VILLAGER_HAIR_COLORS, 7);
	let hat = "none";
	if (kind === "granny") hat = h & 4 ? "bun" : "kerchief";
	else if (kind === "elder") hat = h & 4 ? "hood" : "straw";
	else if (kind === "woman") hat = h & 4 ? "kerchief" : "bun";
	else if (kind === "child") hat = h & 4 ? "ribbon" : "none";
	else hat = h & 4 ? "headband" : "none";
	return {
		kind,
		skin: pick(VILLAGER_SKIN_TONES, 11),
		robe,
		trim: 0xf2e6c0,
		hair: hairColor,
		hat,
		hatColor: pick(VILLAGER_ROBE_COLORS, 15),
		beard: kind === "elder" ? h & 8 ? "white" : "mustache" : "none",
		prop: kind === "elder" ? "cane" : kind === "granny" || kind === "woman" ? h & 16 ? "basket" : "none" : "none",
		apron: (kind === "woman" || kind === "granny") && h & 32 ? 0xfff6e6 : null,
		worried: kind === "elder" && (h & 64) !== 0
	};
}
/** 体つき(モデル内の設計寸法。最後に VILLAGER_HEIGHT_BY_KIND の高さへ正規化する) */
const VILLAGER_DIMS = {
	elder: {
		legH: .42,
		torsoH: .75,
		top: .38,
		bot: .55,
		headR: .34,
		lean: .08,
		armLen: .5
	},
	granny: {
		legH: .38,
		torsoH: .68,
		top: .36,
		bot: .56,
		headR: .33,
		lean: .14,
		armLen: .46
	},
	man: {
		legH: .5,
		torsoH: .8,
		top: .36,
		bot: .46,
		headR: .32,
		lean: 0,
		armLen: .54
	},
	woman: {
		legH: .46,
		torsoH: .8,
		top: .3,
		bot: .52,
		headR: .32,
		lean: 0,
		armLen: .5
	},
	child: {
		legH: .3,
		torsoH: .5,
		top: .28,
		bot: .36,
		headR: .4,
		lean: 0,
		armLen: .34
	}
};
/* ---------------------------------------------------------
3Dブロックキャラを使う村人 (2026/11/19 追加)
主人公に選べなくなった見た目(models-blocky-hero.ts の BLOCKY_SKINS のうち BLOCKY_PLAYER_SKINS 以外)を、
男性の村人・男性の店主に再利用する。女性・おばあさん・子どもは従来のモデルのまま。
・ブロックのモデルがまだ読み込めていない/使えないときは、従来の組み立てに戻る(壊れても今までどおり)
・名前なし(従来の呼び出し)は従来の「村の老人」のまま
--------------------------------------------------------- */
const VILLAGER_BLOCKY_SKINS = {
	"村の老人": "i",
	"パン屋のおじいさん": "c",
	"先代の修行者": "r",
	"年老いた漁師": "p",
	"炭焼き職人": "k"
};
/** 店主(男性)に、名前のハッシュで割り当てる見た目: スーツの人 / おまわりさん / 緑シャツの青年 */
const VILLAGER_BLOCKY_KEEPER_SKINS = [
	"q",
	"j",
	"f"
];
window.VILLAGER_BLOCKY_SKIN_IDS = [...Object.values(VILLAGER_BLOCKY_SKINS), ...VILLAGER_BLOCKY_KEEPER_SKINS];
function villagerBlockySkin(name, look) {
	if (!name) return null;
	const preset = VILLAGER_BLOCKY_SKINS[name];
	if (preset) return preset;
	if (/店主|てんしゅ|主人|おやじ/.test(name) && look.kind === "man") {
		return VILLAGER_BLOCKY_KEEPER_SKINS[(villagerHash(name) >>> 3) % VILLAGER_BLOCKY_KEEPER_SKINS.length] ?? null;
	}
	return null;
}
/** ブロックキャラの村人を作る。使えないときは null(従来のモデルを使う) */
function buildBlockyVillager(skin, kind) {
	if (typeof window.buildBlockyHeroModel !== "function") return null;
	const m = window.buildBlockyHeroModel({ skin });
	if (!m) return null;
	// 村人の高さ(config.ts VILLAGER_HEIGHT_BY_KIND)にそろえる
	const heights = typeof VILLAGER_HEIGHT_BY_KIND !== "undefined" ? VILLAGER_HEIGHT_BY_KIND : window.VILLAGER_HEIGHT_BY_KIND ?? {};
	const target = heights[kind] ?? 1;
	const box = new THREE.Box3().setFromObject(m);
	const h = Math.max(.1, box.max.y - Math.min(0, box.min.y));
	m.scale.setScalar(target / h);
	m.traverse((o) => {
		if (o.isMesh) o.castShadow = true;
	});
	m.userData.isBlockyVillager = true;
	if (m.userData.blockyMixer) m.userData.blockyMixer.update(0);
	return m;
}
/**
* 村人NPCを作る。
* @param opts.name 話し手の名前(表にあれば個別デザイン。無ければ言葉とハッシュで決まる)。省略時は従来の「村の老人」
*/
function buildVillagerNPC(opts) {
	const look = resolveVillagerLook(opts && opts.name);
	const blockySkin = villagerBlockySkin(opts && opts.name, look);
	if (blockySkin) {
		const blockyNpc = buildBlockyVillager(blockySkin, look.kind);
		if (blockyNpc) return blockyNpc;
	}
	const d = VILLAGER_DIMS[look.kind];
	const mat = (color) => new THREE.MeshStandardMaterial({
		color,
		flatShading: true
	});
	const skin = mat(look.skin), robe = mat(look.robe), trim = mat(look.trim);
	const legMat = mat(look.kind === "man" || look.kind === "child" ? 5917242 : look.robe);
	const g = new THREE.Group();
	const body = new THREE.Group();
	g.add(body);
	const add = (m) => {
		body.add(m);
		return m;
	};
	const shadowed = (m) => {
		m.castShadow = true;
		return m;
	};
	// 脚
	const legL = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, d.legH, 8), legMat));
	legL.position.set(-.15, d.legH / 2, 0);
	add(legL);
	const legR = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, d.legH, 8), legMat));
	legR.position.set(.15, d.legH / 2, 0);
	add(legR);
	// 胴(裾広がりの衣)
	const torsoY = d.legH + d.torsoH / 2;
	const torso = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(d.top, d.bot, d.torsoH, 10), robe));
	torso.position.y = torsoY;
	torso.rotation.x = d.lean;
	add(torso);
	const midR = (d.top + d.bot) / 2;
	const band = new THREE.Mesh(new THREE.TorusGeometry(d.top + .02, .03, 6, 16), trim);
	band.position.y = d.legH + d.torsoH * .92;
	band.rotation.x = Math.PI / 2;
	add(band);
	// 前掛け
	if (look.apron != null) {
		// 2026/12/03 修正(R3-2): 胴は裾広がりの円すい(上が細い)なので、まっすぐな前掛けは
		// 下半分が胴に埋まっていた(前面が胴の表面より内側)。円すいの傾きに合わせて
		// 前掛けも傾け、胴の表面の少し外側に置く(上下どちらも約0.01だけ浮く)。
		const apronY = d.legH + d.torsoH * .42;
		const torsoRAt = (y) => d.bot + (d.top - d.bot) * ((y - d.legH) / d.torsoH);
		const ap = new THREE.Mesh(new THREE.BoxGeometry(midR * 1.05, d.torsoH * .62, .05), mat(look.apron));
		// 前面(中心+厚み半分0.025)が胴の表面より0.012だけ外に出る位置。中心 = 表面 - 0.025 + 0.012。
		ap.position.set(0, apronY, torsoRAt(apronY) - .025 + .012);
		ap.rotation.x = d.lean - Math.atan2(d.bot - d.top, d.torsoH);
		add(ap);
	}
	// 腕
	const armY = d.legH + d.torsoH * .5;
	[-1, 1].forEach((s) => {
		const arm = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, d.armLen, 8), skin));
		arm.position.set(s * (midR - .02), armY, .05);
		arm.rotation.z = -s * .35;
		add(arm);
	});
	// 頭と顔
	const hr = d.headR, headY = d.legH + d.torsoH + hr * .7, fs = hr / .34;
	const head = shadowed(new THREE.Mesh(new THREE.SphereGeometry(hr, 14, 12), skin));
	head.position.y = headY;
	add(head);
	const eyeMat = new THREE.MeshBasicMaterial({ color: 2763306 });
	const eyeR = look.kind === "child" ? .05 * fs : .035 * fs;
	[-.12, .12].forEach((ex) => {
		const eye = new THREE.Mesh(new THREE.SphereGeometry(eyeR, 8, 8), eyeMat);
		eye.position.set(ex * fs, headY + .02 * fs, hr * .91);
		add(eye);
	});
	// 眉(心配顔はハの字、それ以外は平ら)
	// 2026/12/03 修正(R3-2): z=hr*0.82 だと子どもの眉が頭の球に埋まっていた(前面が表面より内側)。
	// hr*0.86 に出して、どの体つきでも表面から約0.014だけ出るようにする。
	const browMat = new THREE.MeshStandardMaterial({ color: look.hair != null && (look.kind === "elder" || look.kind === "granny") ? 0xd8d8d8 : look.hair ?? 9079434 });
	[-.13, .13].forEach((ex, i) => {
		const brow = new THREE.Mesh(new THREE.BoxGeometry(.14 * fs, .03 * fs, .04), browMat);
		brow.position.set(ex * fs, headY + .1 * fs, hr * .86);
		brow.rotation.z = look.worried ? i === 0 ? -.3 : .3 : i === 0 ? -.05 : .05;
		add(brow);
	});
	// 口(心配=への字 / ほか=にっこり)
	// 2026/12/03 修正(R3-2): z=hr*0.88 だとトーラスの管の前面が頭の球の表面より内側で、
	// 口がほぼ全部埋まっていた(心配顔は下の弧の先だけ、笑顔は全部見えない)。hr*0.98 に出す。
	const mouth = new THREE.Mesh(new THREE.TorusGeometry(.05 * fs, .012, 6, 10, Math.PI), new THREE.MeshBasicMaterial({ color: 9067082 }));
	mouth.position.set(0, headY - (look.worried ? .09 : .06) * fs, hr * .98);
	if (!look.worried) mouth.rotation.z = Math.PI;
	add(mouth);
	if (look.kind === "child" || look.kind === "woman" || look.kind === "granny") {
		const blush = new THREE.MeshBasicMaterial({
			color: 0xff9ab0,
			transparent: true,
			opacity: .55
		});
		[-.2, .2].forEach((bx) => {
			const b = new THREE.Mesh(new THREE.CircleGeometry(.05 * fs, 10), blush);
			b.position.set(bx * fs, headY - .04 * fs, hr * .9);
			add(b);
		});
	}
	if (look.soot) {
		const sootMat = new THREE.MeshBasicMaterial({
			color: 2763306,
			transparent: true,
			opacity: .5
		});
		[-.17, .17].forEach((bx) => {
			const b = new THREE.Mesh(new THREE.CircleGeometry(.07 * fs, 10), sootMat);
			b.position.set(bx * fs, headY - .05 * fs, hr * .91);
			add(b);
		});
	}
	// 髪(後ろ寄りに少しずらした半球。顔は隠さない)
	if (look.hair != null && look.hat !== "hood") {
		const hair = new THREE.Mesh(new THREE.SphereGeometry(hr * 1.06, 12, 10, 0, Math.PI * 2, 0, Math.PI * .55), mat(look.hair));
		hair.position.set(0, headY + .03, -.04);
		hair.rotation.x = -.25;
		add(hair);
	}
	// ひげ
	if (look.beard === "white" || look.beard === "stubble") {
		const beard = new THREE.Mesh(new THREE.ConeGeometry(.16 * fs, .28 * fs, 8), mat(look.beard === "white" ? 0xf0f0f0 : 5917248));
		beard.position.set(0, headY - .2 * fs, hr * .59);
		beard.rotation.x = .3;
		if (look.beard === "stubble") beard.scale.set(.8, .45, .6);
		add(beard);
	} else if (look.beard === "mustache") {
		[-1, 1].forEach((s) => {
			const m = new THREE.Mesh(new THREE.BoxGeometry(.13 * fs, .04 * fs, .05), mat(0xf0f0f0));
			m.position.set(s * .07 * fs, headY - .045 * fs, hr * .93);
			m.rotation.z = s * -.25;
			add(m);
		});
	}
	// 帽子・かぶりもの
	const hatMat = mat(look.hatColor);
	const topY = headY + hr;
	if (look.hat === "hood") {
		const hood = new THREE.Mesh(new THREE.SphereGeometry(hr * 1.09, 12, 10, 0, Math.PI * 2, 0, Math.PI * .5), hatMat);
		hood.position.y = headY + .06;
		add(hood);
	} else if (look.hat === "headband") {
		const hb = new THREE.Mesh(new THREE.TorusGeometry(hr * .98, .04, 6, 18), hatMat);
		hb.position.y = headY + .13 * fs;
		hb.rotation.x = Math.PI / 2;
		add(hb);
		const knot = new THREE.Mesh(new THREE.BoxGeometry(.1, .1, .06), hatMat);
		knot.position.set(.08, headY + .13 * fs, -hr * .98);
		add(knot);
	} else if (look.hat === "baker") {
		const brimBand = new THREE.Mesh(new THREE.CylinderGeometry(hr * .78, hr * .8, .08, 12), hatMat);
		brimBand.position.y = topY - .02;
		add(brimBand);
		const puff = new THREE.Mesh(new THREE.SphereGeometry(hr * .78, 12, 10), hatMat);
		puff.position.y = topY + .16;
		puff.scale.set(1, .85, 1);
		add(puff);
	} else if (look.hat === "kerchief") {
		const cap = new THREE.Mesh(new THREE.SphereGeometry(hr * 1.08, 12, 10, 0, Math.PI * 2, 0, Math.PI * .5), hatMat);
		cap.position.set(0, headY + .04, -.02);
		cap.rotation.x = -.15;
		add(cap);
		const knot = new THREE.Mesh(new THREE.SphereGeometry(.08, 8, 8), hatMat);
		knot.position.set(0, headY + .05, -hr * 1.05);
		add(knot);
	} else if (look.hat === "straw") {
		const brim = new THREE.Mesh(new THREE.CylinderGeometry(hr * 1.7, hr * 1.7, .04, 16), hatMat);
		brim.position.y = topY - .04;
		add(brim);
		const crown = new THREE.Mesh(new THREE.CylinderGeometry(hr * .75, hr * .85, .2, 12), hatMat);
		crown.position.y = topY + .07;
		add(crown);
		const ribbonBand = new THREE.Mesh(new THREE.CylinderGeometry(hr * .86, hr * .86, .05, 12), mat(0xb03030));
		ribbonBand.position.y = topY - .01;
		add(ribbonBand);
	} else if (look.hat === "bun") {
		const bun = new THREE.Mesh(new THREE.SphereGeometry(hr * .42, 10, 8), look.hair != null ? mat(look.hair) : hatMat);
		bun.position.set(0, topY - .02, -hr * .45);
		add(bun);
		const pin = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 8), hatMat);
		pin.position.set(hr * .35, topY - .03, -hr * .4);
		add(pin);
	} else if (look.hat === "flower") {
		// 髪の横に南国の花
		// 2026/12/03 修正(R3-2): 花びらの z=hr*0.35 だと一番下の花びらが頭の球に埋まっていた
		// (頭の横は球が張り出しているため)。hr*0.52 に出して、3枚とも表面から出るようにする。
		// 中心の金色も同じだけ前に出す(花びらの上に乗る位置は変わらない)。
		[
			[0, 0],
			[.09, -.07],
			[-.02, -.11]
		].forEach(([ox, oy]) => {
			const f = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 8), hatMat);
			f.position.set(hr * .78 + ox, headY + hr * .45 + oy, hr * .52);
			add(f);
		});
		const center = new THREE.Mesh(new THREE.SphereGeometry(.035, 6, 6), mat(0xffe060));
		center.position.set(hr * .78, headY + hr * .45, hr * .52 + .06);
		add(center);
		const bun = new THREE.Mesh(new THREE.SphereGeometry(hr * .4, 10, 8), mat(look.hair ?? 0xf0f0f0));
		bun.position.set(0, topY - .03, -hr * .5);
		add(bun);
	} else if (look.hat === "ribbon") {
		[-1, 1].forEach((s) => {
			const wing = new THREE.Mesh(new THREE.ConeGeometry(.1, .18, 6), hatMat);
			wing.position.set(s * .1, topY + .02, .02);
			wing.rotation.z = s * -Math.PI / 2;
			add(wing);
		});
		const knot = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 8), hatMat);
		knot.position.set(0, topY + .02, .02);
		add(knot);
	}
	// ---- ここまでで「持ち物を除く体」が完成。高さを目標にそろえる ----
	const heights = typeof VILLAGER_HEIGHT_BY_KIND !== "undefined" ? VILLAGER_HEIGHT_BY_KIND : window.VILLAGER_HEIGHT_BY_KIND ?? {};
	const targetH = heights[look.kind] ?? 1;
	const box = new THREE.Box3().setFromObject(body);
	const rawH = Math.max(.1, box.max.y - Math.min(0, box.min.y));
	const k = targetH / rawH;
	// 持ち物(体の高さの計算には含めない。縮尺は体と同じ k を掛ける)
	if (look.prop === "cane") {
		const cane = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .85, 6), mat(6965802));
		cane.position.set(midR + .1, .45, .15);
		add(cane);
	} else if (look.prop === "rod") {
		const rod = new THREE.Mesh(new THREE.CylinderGeometry(.012, .025, 1.5, 6), mat(6965802));
		rod.position.set(midR + .35, armY + .45, .35);
		rod.rotation.set(.9, 0, -.35);
		add(rod);
	} else if (look.prop === "basket") {
		const bk = new THREE.Mesh(new THREE.CylinderGeometry(.2, .15, .2, 10), mat(0xb08040));
		bk.position.set(-midR - .15, armY - .2, .25);
		add(bk);
		const handle = new THREE.Mesh(new THREE.TorusGeometry(.17, .02, 6, 12, Math.PI), mat(9068592));
		handle.position.set(-midR - .15, armY - .1, .25);
		add(handle);
	} else if (look.prop === "broom") {
		const stick = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 1.1, 6), mat(6965802));
		stick.position.set(midR + .1, .55, .2);
		add(stick);
		const bristle = new THREE.Mesh(new THREE.ConeGeometry(.14, .3, 8), mat(0xc8a050));
		bristle.position.set(midR + .1, .1, .2);
		bristle.rotation.x = Math.PI;
		add(bristle);
	}
	body.scale.set(k, k, k);
	g.userData.legL = legL;
	g.userData.legR = legR;
	g.userData.villagerKind = look.kind;
	g.userData.villagerName = opts && opts.name || "";
	return g;
}
window.buildVillagerNPC = buildVillagerNPC;
window.resolveVillagerLook = resolveVillagerLook;
window.VILLAGER_LOOKS = VILLAGER_LOOKS;
