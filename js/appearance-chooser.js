const APPEARANCE_GENDERS = [{
	id: "boy",
	label: "おとこのこ",
	mark: "♂",
	color: "#4b86d9"
}, {
	id: "girl",
	label: "おんなのこ",
	mark: "♀",
	color: "#d9638f"
}];
const APPEARANCE_STYLES = [
	{
		id: "short",
		title: {
			boy: "すっきりショート",
			girl: "ふんわりボブ"
		},
		desc: {
			boy: "帽子なしで、顔がよく見える",
			girl: "ゆれる髪で、顔がよく見える"
		}
	},
	{
		id: "cap",
		title: {
			boy: "スポーティキャップ",
			girl: "スポーティキャップ"
		},
		desc: {
			boy: "元気いっぱいの赤いキャップ",
			girl: "元気いっぱいの赤いキャップ"
		}
	},
	{
		id: "ribbon",
		title: {
			boy: "パープルリボン",
			girl: "パープルリボン"
		},
		desc: {
			boy: "耳元のリボンで少しおしゃれに",
			girl: "耳元のリボンで少しおしゃれに"
		}
	}
];
/** 保存値・不正値を必ず有効な値に直す(旧セーブ・壊れたセーブは ショート/男の子) */
function sanitizeTrainerGender(v) {
	return v === "girl" ? "girl" : "boy";
}
function sanitizeTrainerAppearance(v) {
	return v === "cap" || v === "ribbon" ? v : "short";
}
function appearanceStyleDef(id) {
	const key = sanitizeTrainerAppearance(id);
	return APPEARANCE_STYLES.find((s) => s.id === key) || APPEARANCE_STYLES[0];
}
function appearanceGenderDef(id) {
	const key = sanitizeTrainerGender(id);
	return APPEARANCE_GENDERS.find((g) => g.id === key) || APPEARANCE_GENDERS[0];
}
/** プレビューの下に出す名前(例: 「おんなのこ / ふんわりボブ」) */
function appearancePreviewName(gender, appearance) {
	const g = appearanceGenderDef(gender);
	return `${g.label} / ${appearanceStyleDef(appearance).title[g.id]}`;
}
/** サムネイル画像のキャッシュキー(見た目の組み合わせごとに1枚) */
function appearanceThumbKey(gender, appearance) {
	return `appearance-${sanitizeTrainerGender(gender)}-${sanitizeTrainerAppearance(appearance)}`;
}
/** 矢印キーで隣の選択肢へ移る(端で止まらずに反対側へ回る) */
function appearanceStepIndex(current, delta, count) {
	if (count <= 0) return 0;
	return ((current + delta) % count + count) % count;
}
let appearancePreview = null;
let appearancePendingDone = null;
let appearanceResizeHandler = null;
/** 3Dモデルの主人公の選択画面(openBlockySkinChooser)のあいだだけ、選んでいる見た目(a〜r)が入る。null なら従来の選択画面 */
let appearancePreviewSkin = null;
/** すがたのプレビュー用 (2026/12/05 追加)。モンスター形態のあいだはそのキャラ本人のモデルをプレビューする */
let appearancePreviewForm = "human";
function appearanceBuildModel(appearance, gender) {
	// 2026/12/06 作り直し: モンスター形態は色ちがいが無いので、本人の姿をそのままプレビューする
	const monsterBuilders = {
		slime: typeof window.buildSlimeHeroModel === "function" ? () => window.buildSlimeHeroModel({}) : undefined,
		golem: typeof window.buildGolemHeroModel === "function" ? () => window.buildGolemHeroModel({}) : undefined,
		ghost: typeof window.buildGhostHeroModel === "function" ? () => window.buildGhostHeroModel({}) : undefined
	};
	const monsterBuilder = monsterBuilders[appearancePreviewForm];
	if (monsterBuilder) {
		const monster = monsterBuilder();
		if (monster) {
			if (typeof window.enhanceCharacterModel === "function") {
				window.enhanceCharacterModel(monster, {
					outlineColor: 2760768,
					accentColor: 8833535,
					accentIntensity: .3
				});
			}
			return monster;
		}
	}
	const blocky = appearancePreviewSkin && typeof window.buildBlockyHeroModel === "function" ? window.buildBlockyHeroModel({ skin: appearancePreviewSkin }) : null;
	const model = blocky ?? buildTrainerModel({
		clothed: true,
		appearance,
		gender
	});
	// ゲーム中の主人公と同じ仕上げ(輪郭線・アクセント光)をかける
	if (typeof window.enhanceCharacterModel === "function") {
		window.enhanceCharacterModel(model, {
			outlineColor: 2760768,
			accentColor: 8833535,
			accentIntensity: .3
		});
	}
	return model;
}
function appearanceDisposeModel(model) {
	if (!model) return;
	model.traverse((o) => {
		if (o.geometry) o.geometry.dispose();
		if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
	});
}
function appearanceFrameCamera(st) {
	const box = new THREE.Box3().setFromObject(st.model);
	const size = new THREE.Vector3();
	box.getSize(size);
	const center = new THREE.Vector3();
	box.getCenter(center);
	const fov = st.camera.fov * Math.PI / 180;
	const aspect = Math.max(.3, st.camera.aspect);
	const distV = size.y / 2 / Math.tan(fov / 2);
	const distH = size.x / 2 / (Math.tan(fov / 2) * aspect);
	const dist = Math.max(distV, distH) * 1.2;
	st.camera.position.set(center.x, center.y + size.y * .04, center.z + dist);
	st.camera.lookAt(center.x, center.y, center.z);
	st.camera.updateProjectionMatrix();
}
function appearanceResizePreview() {
	const st = appearancePreview;
	if (!st) return;
	const host = st.canvas.parentElement;
	const w = Math.max(60, host ? host.clientWidth : 200);
	const h = Math.max(60, host ? host.clientHeight : 240);
	st.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
	st.renderer.setSize(w, h, false);
	st.camera.aspect = w / h;
	appearanceFrameCamera(st);
}
function appearanceSetPreviewModel(appearance, gender) {
	const st = appearancePreview;
	if (!st) return;
	if (st.model) {
		st.scene.remove(st.model);
		appearanceDisposeModel(st.model);
	}
	st.model = appearanceBuildModel(appearance, gender);
	st.baseY = st.model.position.y;
	st.scene.add(st.model);
	appearanceFrameCamera(st);
}
function appearanceTickPreview(now) {
	const st = appearancePreview;
	if (!st) return;
	const t = (now - st.startedAt) / 1e3;
	if (st.reduced) {
		st.model.rotation.y = .3;
	} else {
		st.model.rotation.y = Math.sin(t * .9) * .75;
		st.model.position.y = st.baseY + Math.sin(t * 2.4) * .012;
		if (st.model.userData && st.model.userData.blockyMixer && typeof window.updateBlockyHeroMixer === "function") window.updateBlockyHeroMixer(st.model, now);
		const blinker = st.model.userData && st.model.userData.setBlink;
		if (typeof blinker === "function") {
			if (now >= st.nextBlinkAt) {
				blinker(true);
				st.blinkUntil = now + 130;
				st.nextBlinkAt = now + 2400 + Math.random() * 2200;
			} else if (st.blinkUntil && now >= st.blinkUntil) {
				blinker(false);
				st.blinkUntil = 0;
			}
		}
	}
	st.renderer.render(st.scene, st.camera);
	st.raf = requestAnimationFrame(appearanceTickPreview);
}
/** 3Dプレビューを始める。WebGLが使えないなどで失敗したら false(その場合は静止画で代用する) */
function appearanceStartPreview(canvas, appearance, gender) {
	appearanceStopPreview();
	try {
		const renderer = new THREE.WebGLRenderer({
			canvas,
			antialias: true,
			alpha: true
		});
		renderer.setClearColor(0, 0);
		// 2026/12/03 追加(cu): 生きているコンテキストの台帳へ登録(ロスト時の数表示用)。
		if (typeof window.gameRuntime?.registerWebglContext === "function") window.gameRuntime.registerWebglContext("外見プレビュー", canvas);
		const scene = new THREE.Scene();
		// 振り向いたときに肌が白く飛ばないよう、サムネイル(party.ts のアイコン撮影)より少し弱い光にする
		// (描画は色の変換なしのリニア出力なので、光の合計が1を超えると肌色が白に潰れる)
		scene.add(new THREE.HemisphereLight(0xffffff, 0xffd9ec, .78));
		const sun = new THREE.DirectionalLight(0xffffff, .34);
		sun.position.set(1.5, 3, 4);
		scene.add(sun);
		const camera = new THREE.PerspectiveCamera(32, 1, .1, 30);
		const reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
		const now = performance.now();
		appearancePreview = {
			renderer,
			scene,
			camera,
			model: null,
			canvas,
			raf: 0,
			startedAt: now,
			reduced,
			baseY: 0,
			nextBlinkAt: now + 1800,
			blinkUntil: 0
		};
		appearanceSetPreviewModel(appearance, gender);
		appearanceResizePreview();
		appearancePreview.raf = requestAnimationFrame(appearanceTickPreview);
		appearanceResizeHandler = () => appearanceResizePreview();
		window.addEventListener("resize", appearanceResizeHandler);
		return true;
	} catch (e) {
		appearanceStopPreview();
		return false;
	}
}
function appearanceStopPreview() {
	if (appearanceResizeHandler) {
		window.removeEventListener("resize", appearanceResizeHandler);
		appearanceResizeHandler = null;
	}
	const st = appearancePreview;
	appearancePreview = null;
	if (!st) return;
	if (st.raf) cancelAnimationFrame(st.raf);
	if (st.model) {
		st.scene.remove(st.model);
		appearanceDisposeModel(st.model);
	}
	try {
		if (typeof window.gameRuntime?.unregisterWebglContext === "function") window.gameRuntime.unregisterWebglContext(st.canvas);
		st.renderer.dispose();
		if (st.renderer.forceContextLoss) st.renderer.forceContextLoss();
	} catch (e) {}
	// 2026/12/03 追加(cu): 2回目以降のオープンでプレビューが真っ黒になる問題の修正。
	// forceContextLoss() した canvas に新しいレンダラーを作ると、仕様上ロストしたままの
	// 同じコンテキストが返って描画が復旧しない(three r128 のコンストラクタは
	// getContext() が null のときしか例外を出さない)。そのため、止めるときに canvas
	// そのものを新しいものに取り替えておく。次回のオープンは getElementById で
	// 新しい canvas を取ってくるので、そのまま新しいコンテキストで描画できる。
	// (冷蔵庫・ジオラマも同じ落とし穴があり、同じ方法で直してある)
	try {
		if (st.canvas && st.canvas.parentElement) {
			const fresh = document.createElement("canvas");
			fresh.id = st.canvas.id;
			fresh.className = st.canvas.className;
			fresh.style.cssText = st.canvas.style.cssText;
			const ariaHidden = st.canvas.getAttribute("aria-hidden");
			if (ariaHidden !== null) fresh.setAttribute("aria-hidden", ariaHidden);
			st.canvas.parentElement.replaceChild(fresh, st.canvas);
		}
	} catch (e) {}
}
/* ---------------------------------------------------------
サムネイル(カードの絵)。party.ts のアイコン撮影を流用する
--------------------------------------------------------- */
function appearanceThumbUrl(appearance, gender) {
	if (typeof getPortraitIconUrl !== "function") return "";
	return getPortraitIconUrl(appearanceThumbKey(gender, appearance), () => appearanceBuildModel(appearance, gender)) || "";
}
function appearanceCurrentForm() {
	return typeof window.sanitizeHeroForm === "function" ? window.sanitizeHeroForm(TRAINER.form) : "human";
}
/** すがたボタンの並びを描く。押されたら onPick(形態id) が呼ばれる */
function renderAppearanceFormOptions(formEl, currentForm, onPick) {
	const forms = typeof window !== "undefined" && Array.isArray(window.HERO_FORMS) ? window.HERO_FORMS : [{
		id: "human",
		label: "主人公",
		implemented: true,
		unlockTypeName: null
	}];
	formEl.innerHTML = forms.filter((f) => f && f.implemented).map((f) => {
		const unlocked = typeof window.isHeroFormUnlocked === "function" ? window.isHeroFormUnlocked(f.id) : true;
		const note = unlocked ? "" : `<span class="appearance-form-note">🔒 ${f.unlockTypeName}を なかまにすると……</span>`;
		return `<button class="appearance-gender ${f.id === currentForm ? "selected" : ""} ${unlocked ? "" : "appearance-form-locked"}" data-form="${f.id}" type="button" role="radio" aria-checked="${f.id === currentForm}" ${unlocked ? "" : "disabled aria-disabled=\"true\""}><span>${f.label}</span>${note}</button>`;
	}).join("");
	formEl.onclick = (ev) => {
		const btn = ev.target.closest("[data-form]");
		if (btn && !btn.disabled && btn.dataset.form) onPick(btn.dataset.form);
	};
}
/** モンスター形態の静止画サムネイル(プレビューのフォールバック用。アイコン撮影を流用) */
function monsterFormThumbUrl(form) {
	if (typeof getPortraitIconUrl !== "function") return "";
	const builders = {
		slime: typeof window.buildSlimeHeroModel === "function" ? () => window.buildSlimeHeroModel({}) : undefined,
		golem: typeof window.buildGolemHeroModel === "function" ? () => window.buildGolemHeroModel({}) : undefined,
		ghost: typeof window.buildGhostHeroModel === "function" ? () => window.buildGhostHeroModel({}) : undefined
	};
	const builder = builders[form];
	return getPortraitIconUrl(`heroform-${form}`, () => builder ? builder() : null) || "";
}
/* ---------------------------------------------------------
選択画面
--------------------------------------------------------- */
function openAppearanceChooser(onDone, opts) {
	const modal = document.getElementById("appearance-modal");
	const optionsEl = document.getElementById("appearance-options");
	const genderEl = document.getElementById("appearance-gender-options");
	const startBtn = document.getElementById("btn-appearance-start");
	const canvas = document.getElementById("appearance-preview-canvas");
	const fallback = document.getElementById("appearance-preview-fallback");
	const nameEl = document.getElementById("appearance-preview-name");
	if (!modal || !optionsEl || !genderEl || !startBtn) {
		onDone();
		return;
	}
	// 2026/12/09 追加: 最初のキャラ選択で表示名も決められるようにする。
	// 島からの着せ替えでは出さない(名前の変更は設定側)。
	const nameGroupEl = document.getElementById("appearance-name-group");
	const nameInputEl = document.getElementById("appearance-name-input");
	if (nameGroupEl) nameGroupEl.hidden = !!opts?.fromIsland;
	if (nameInputEl && !opts?.fromIsland) {
		const cs = window.CloudSave;
		const current = cs && typeof cs.displayName === "function" ? cs.displayName() : "";
		nameInputEl.value = current || "";
	}
	// 2026/12/05 追加: 島から開いたときは開始ボタンの文言を「はじめる」ではなく「する」に変える
	startBtn.textContent = opts?.fromIsland ? "この見た目にする" : "この見た目ではじめる";
	const kickerEl = document.getElementById("appearance-kicker");
	if (kickerEl) kickerEl.textContent = opts?.fromIsland ? "MAKEOVER" : "NEW ADVENTURE";
	// 2026/12/05 追加 (2026/12/06 作り直し): すがたの選択行。選んだら TRAINER.form を
	// 確定させて、画面を作り直す(形態ごとに下の選択肢がまるごと変わるため)。
	// ゲーム本体への反映もこの時点でやる。モンスター形態では formColor は
	// 本人の色(0)に寄せる(色ちがいは廃止したため)。
	const formEl = document.getElementById("appearance-form-options");
	const formLabelEl = document.getElementById("appearance-form-label");
	const currentForm = appearanceCurrentForm();
	if (formEl) {
		if (formLabelEl) formLabelEl.hidden = false;
		renderAppearanceFormOptions(formEl, currentForm, (nextForm) => {
			const picked = typeof window.sanitizeHeroForm === "function" ? window.sanitizeHeroForm(nextForm) : "human";
			if (picked === appearanceCurrentForm()) return;
			TRAINER.form = picked;
			TRAINER.formColor = typeof window.sanitizeHeroFormColor === "function" ? window.sanitizeHeroFormColor(TRAINER.formColor, picked) : 0;
			TRAINER._iconUrl = null;
			TRAINER._portraitUrl = null;
			if (typeof SFX !== "undefined") {
				const fn = typeof SFX.cursor === "function" ? SFX.cursor : SFX.menu;
				if (typeof fn === "function") fn();
			}
			if (typeof window.refreshPlayerFieldModel === "function") window.refreshPlayerFieldModel();
			openAppearanceChooser(onDone, opts);
		});
	}
	// 2026/12/06 作り直し: モンスター形態のときは、色の選択を出さず本人の姿を見せる専用フローにする
	if (currentForm === "slime" || currentForm === "golem" || currentForm === "ghost") {
		openMonsterFormChooser({
			modal,
			optionsEl,
			genderEl,
			startBtn,
			canvas,
			fallback,
			nameEl,
			genderLabelEl: document.getElementById("appearance-gender-label"),
			styleLabelEl: document.getElementById("appearance-style-label"),
			currentEl: document.getElementById("appearance-current-selection")
		}, onDone, currentForm);
		return;
	}
	appearancePreviewForm = "human";
	// 2026/11/12 追加: 3Dモデルの主人公が使えるときは、18種類の見た目から選ぶ画面にする(性別・かみがたは、このモデルには無い)
	const genderLabelEl = document.getElementById("appearance-gender-label");
	const styleLabelEl = document.getElementById("appearance-style-label");
	const currentEl = document.getElementById("appearance-current-selection");
	if (typeof window.isBlockyHeroEnabled === "function" && window.isBlockyHeroEnabled() && Array.isArray(window.BLOCKY_SKINS)) {
		openBlockySkinChooser({
			modal,
			optionsEl,
			genderEl,
			startBtn,
			canvas,
			fallback,
			nameEl,
			genderLabelEl,
			styleLabelEl,
			currentEl
		}, onDone);
		return;
	}
	// 従来の選択画面(3Dモデルが読み込めなかったとき): 前回の表示を元に戻す
	appearancePreviewSkin = null;
	genderEl.hidden = false;
	optionsEl.classList.remove("skin-grid");
	if (genderLabelEl) {
		genderLabelEl.hidden = false;
		genderLabelEl.textContent = "① 男の子・女の子";
	}
	if (styleLabelEl) styleLabelEl.textContent = "② かみがた・かざり";
	appearancePendingDone = onDone;
	let gender = sanitizeTrainerGender(TRAINER.gender);
	let appearance = sanitizeTrainerAppearance(TRAINER.appearance);
	TRAINER.gender = gender;
	TRAINER.appearance = appearance;
	const playSelectSound = () => {
		if (typeof SFX === "undefined") return;
		const fn = typeof SFX.cursor === "function" ? SFX.cursor : SFX.menu;
		if (typeof fn === "function") fn();
	};
	const renderGenderButtons = () => {
		genderEl.innerHTML = APPEARANCE_GENDERS.map((g) => `<button class="appearance-gender ${g.id === gender ? "selected" : ""}" data-gender="${g.id}" type="button" role="radio" aria-checked="${g.id === gender}" style="--appearance-color:${g.color};">
      <span class="appearance-gender-mark" aria-hidden="true">${g.mark}</span><span>${g.label}</span>
    </button>`).join("");
	};
	const renderStyleButtons = () => {
		optionsEl.innerHTML = APPEARANCE_STYLES.map((s) => {
			const url = appearanceThumbUrl(s.id, gender);
			const thumb = url ? `<img class="appearance-choice-thumb" src="${url}" alt="" draggable="false">` : `<span class="appearance-choice-thumb appearance-choice-thumb-empty" aria-hidden="true"></span>`;
			return `<button class="appearance-choice ${s.id === appearance ? "selected" : ""}" data-appearance="${s.id}" type="button" role="radio" aria-checked="${s.id === appearance}">
        ${thumb}<span class="appearance-choice-copy"><strong>${s.title[gender]}</strong><small>${s.desc[gender]}</small></span><span class="appearance-check" aria-hidden="true">✓</span>
      </button>`;
		}).join("");
	};
	const updatePreview = () => {
		if (nameEl) nameEl.textContent = appearancePreviewName(gender, appearance);
		if (appearancePreview) appearanceSetPreviewModel(appearance, gender);
		else if (fallback) {
			fallback.src = appearanceThumbUrl(appearance, gender);
		}
	};
	/** 選んだ見た目をゲーム本体(フィールド/島/アイコン)へ反映する */
	const applyToGame = () => {
		TRAINER.gender = gender;
		TRAINER.appearance = appearance;
		TRAINER._iconUrl = null;
		if (typeof window.refreshPlayerFieldModel === "function") window.refreshPlayerFieldModel();
	};
	const selectGender = (next) => {
		if (next === gender) return;
		gender = next;
		playSelectSound();
		renderGenderButtons();
		renderStyleButtons();
		updatePreview();
		applyToGame();
	};
	const selectStyle = (next) => {
		if (next === appearance) return;
		appearance = next;
		playSelectSound();
		optionsEl.querySelectorAll(".appearance-choice").forEach((el) => {
			const on = el.dataset.appearance === appearance;
			el.classList.toggle("selected", on);
			el.setAttribute("aria-checked", String(on));
		});
		updatePreview();
		applyToGame();
	};
	// クリック(ボタンを作り直しても効くよう、親要素でまとめて受ける)
	genderEl.onclick = (ev) => {
		const btn = ev.target.closest(".appearance-gender");
		if (btn) selectGender(sanitizeTrainerGender(btn.dataset.gender));
	};
	optionsEl.onclick = (ev) => {
		const btn = ev.target.closest(".appearance-choice");
		if (btn) selectStyle(sanitizeTrainerAppearance(btn.dataset.appearance));
	};
	// 矢印キーで隣の選択肢へ
	const bindArrows = (groupEl, selector, pick) => {
		groupEl.onkeydown = (ev) => {
			const delta = ev.key === "ArrowRight" || ev.key === "ArrowDown" ? 1 : ev.key === "ArrowLeft" || ev.key === "ArrowUp" ? -1 : 0;
			if (!delta) return;
			const buttons = Array.from(groupEl.querySelectorAll(selector));
			const cur = buttons.findIndex((b) => b.classList.contains("selected"));
			const next = buttons[appearanceStepIndex(cur < 0 ? 0 : cur, delta, buttons.length)];
			if (!next) return;
			ev.preventDefault();
			pick(next);
			const focusTarget = groupEl.querySelector(`${selector}.selected`);
			if (focusTarget) focusTarget.focus();
		};
	};
	bindArrows(genderEl, ".appearance-gender", (b) => selectGender(sanitizeTrainerGender(b.dataset.gender)));
	bindArrows(optionsEl, ".appearance-choice", (b) => selectStyle(sanitizeTrainerAppearance(b.dataset.appearance)));
	renderGenderButtons();
	renderStyleButtons();
	modal.classList.add("show");
	modal.setAttribute("aria-hidden", "false");
	// 表示してから(大きさが決まってから)プレビューを始める
	const startPreview = () => {
		const ok = !!canvas && appearanceStartPreview(canvas, appearance, gender);
		if (canvas) canvas.style.display = ok ? "block" : "none";
		if (fallback) {
			fallback.hidden = ok;
			if (!ok) fallback.src = appearanceThumbUrl(appearance, gender);
		}
		if (nameEl) nameEl.textContent = appearancePreviewName(gender, appearance);
	};
	requestAnimationFrame(startPreview);
	applyToGame();
	startBtn.onclick = () => {
		if (!appearanceCommitDisplayName()) return;
		appearanceStopPreview();
		modal.classList.remove("show");
		modal.setAttribute("aria-hidden", "true");
		const done = appearancePendingDone;
		appearancePendingDone = null;
		// 2026/12/09 追加: 導入開始(カットシーン準備)の重い処理の前に読み込み中を表示する
		if (done) {
			if (typeof window.withLoadingOverlay === "function") void window.withLoadingOverlay("読み込み中……", () => done());
			else done();
		}
	};
}
function openBlockySkinChooser(els, onDone) {
	const { modal, optionsEl, genderEl, startBtn, canvas, fallback, nameEl, genderLabelEl, styleLabelEl, currentEl } = els;
	/* 2026/11/19 変更: 選べるのは BLOCKY_PLAYER_SKINS(6種類)だけ。すでに別の見た目を使っているセーブは、その1つも並べて困らないようにする */ const skins = (() => {
		const base = window.BLOCKY_PLAYER_SKINS || window.BLOCKY_SKINS;
		const cur = window.sanitizeBlockySkin(TRAINER.skin);
		return base.some((s) => s.id === cur) ? base : [...base, ...window.BLOCKY_SKINS.filter((s) => s.id === cur)];
	})();
	appearancePendingDone = onDone;
	let skin = window.sanitizeBlockySkin(TRAINER.skin);
	TRAINER.skin = skin;
	appearancePreviewSkin = skin;
	genderEl.hidden = true;
	if (genderLabelEl) genderLabelEl.hidden = true;
	if (styleLabelEl) styleLabelEl.textContent = `② 見た目をえらぶ（${skins.length}しゅるい）`;
	optionsEl.classList.add("skin-grid");
	const labelOf = (id) => (skins.find((s) => s.id === id) || skins[0]).label;
	const renderButtons = () => {
		optionsEl.innerHTML = skins.map((s, i) => `<button class="appearance-choice appearance-skin ${s.id === skin ? "selected" : ""}" data-skin="${s.id}" type="button" role="radio" aria-checked="${s.id === skin}" aria-label="${i + 1}番 ${s.label}" title="${s.label}">
      <span class="appearance-choice-number" aria-hidden="true">${i + 1}</span><img class="appearance-choice-thumb" src="images/models/blocky/Previews/character-${s.id}.png" alt="${s.label}" draggable="false"><span class="appearance-choice-copy"><strong>${s.label}</strong><small>この見た目を選ぶ</small></span><span class="appearance-check" aria-hidden="true">✓</span>
    </button>`).join("");
	};
	const playSelectSound = () => {
		if (typeof SFX === "undefined") return;
		const fn = typeof SFX.cursor === "function" ? SFX.cursor : SFX.menu;
		if (typeof fn === "function") fn();
	};
	const updatePreview = () => {
		appearancePreviewSkin = skin;
		if (nameEl) nameEl.textContent = `選択中：${labelOf(skin)}`;
		if (currentEl) currentEl.textContent = `選択中：${labelOf(skin)} （${skins.findIndex((s) => s.id === skin) + 1}番）`;
		if (appearancePreview) appearanceSetPreviewModel("short", "boy");
	};
	/** 選んだ見た目をゲーム本体(フィールド/島/アイコン)へ反映する。絵が届いてから作り直す */
	const applyToGame = () => {
		TRAINER.skin = skin;
		TRAINER._iconUrl = null;
		const picked = skin;
		window.loadBlockySkinTexture(picked).then(() => {
			if (picked !== skin) return;
			TRAINER._iconUrl = null;
			if (typeof window.refreshPlayerFieldModel === "function") window.refreshPlayerFieldModel();
		});
	};
	const selectSkin = (next) => {
		next = window.sanitizeBlockySkin(next);
		if (next === skin) return;
		skin = next;
		playSelectSound();
		optionsEl.querySelectorAll(".appearance-choice").forEach((el) => {
			const on = el.dataset.skin === skin;
			el.classList.toggle("selected", on);
			el.setAttribute("aria-checked", String(on));
		});
		updatePreview();
		applyToGame();
	};
	optionsEl.onclick = (ev) => {
		const btn = ev.target.closest(".appearance-choice");
		if (btn && btn.dataset.skin) selectSkin(btn.dataset.skin);
	};
	optionsEl.onkeydown = (ev) => {
		const delta = ev.key === "ArrowRight" || ev.key === "ArrowDown" ? 1 : ev.key === "ArrowLeft" || ev.key === "ArrowUp" ? -1 : 0;
		if (!delta) return;
		const buttons = Array.from(optionsEl.querySelectorAll(".appearance-choice"));
		const cur = buttons.findIndex((b) => b.classList.contains("selected"));
		const next = buttons[appearanceStepIndex(cur < 0 ? 0 : cur, delta, buttons.length)];
		if (!next || !next.dataset.skin) return;
		ev.preventDefault();
		selectSkin(next.dataset.skin);
		const focusTarget = optionsEl.querySelector(".appearance-choice.selected");
		if (focusTarget) focusTarget.focus();
	};
	renderButtons();
	modal.classList.add("show");
	modal.setAttribute("aria-hidden", "false");
	const startPreview = () => {
		const ok = !!canvas && appearanceStartPreview(canvas, "short", "boy");
		if (canvas) canvas.style.display = ok ? "block" : "none";
		if (fallback) {
			fallback.hidden = ok;
			if (!ok) fallback.src = `images/models/blocky/Previews/character-${skin}.png`;
		}
		if (nameEl) nameEl.textContent = `選択中：${labelOf(skin)}`;
	};
	requestAnimationFrame(startPreview);
	applyToGame();
	startBtn.onclick = () => {
		if (!appearanceCommitDisplayName()) return;
		appearanceStopPreview();
		appearancePreviewSkin = null;
		modal.classList.remove("show");
		modal.setAttribute("aria-hidden", "true");
		const done = appearancePendingDone;
		appearancePendingDone = null;
		// 2026/12/09 追加: 導入開始(カットシーン準備)の重い処理の前に読み込み中を表示する
		if (done) {
			if (typeof window.withLoadingOverlay === "function") void window.withLoadingOverlay("読み込み中……", () => done());
			else done();
		}
	};
}
/* ---------------------------------------------------------
モンスター形態の選択画面 (2026/12/06 作り直し)
・色ちがいは廃止したので、選べるのは「そのキャラになる」ことだけ。
右側は色の選択ではなく、本人の姿であることの案内だけを出す。
・保存値は TRAINER.form / TRAINER.formColor=0 (save.ts)。
性別・かみがた・見た目(skin)の選択はモンスター形態には無い
(主人公に戻せば元のまま)
--------------------------------------------------------- */
function openMonsterFormChooser(els, onDone, form) {
	const { modal, optionsEl, genderEl, startBtn, canvas, fallback, nameEl, genderLabelEl, styleLabelEl, currentEl } = els;
	const def = typeof window.heroFormDef === "function" ? window.heroFormDef(form) : { label: form };
	const label = def.label;
	appearancePendingDone = onDone;
	appearancePreviewSkin = null;
	appearancePreviewForm = form;
	TRAINER.form = form;
	TRAINER.formColor = 0;
	genderEl.hidden = true;
	if (genderLabelEl) genderLabelEl.hidden = true;
	if (styleLabelEl) styleLabelEl.textContent = "② すがた";
	optionsEl.classList.remove("skin-grid");
	optionsEl.innerHTML = `<div class="appearance-form-info"><strong>${label}</strong><small>${label} 本人の すがた そのまま。色は かえられないよ</small></div>`;
	optionsEl.onclick = null;
	optionsEl.onkeydown = null;
	/** 選んだ姿をゲーム本体(フィールド/島/アイコン)へ反映する */
	const applyToGame = () => {
		TRAINER.form = form;
		TRAINER.formColor = 0;
		TRAINER._iconUrl = null;
		TRAINER._portraitUrl = null;
		if (typeof window.refreshPlayerFieldModel === "function") window.refreshPlayerFieldModel();
	};
	modal.classList.add("show");
	modal.setAttribute("aria-hidden", "false");
	const startPreview = () => {
		const ok = !!canvas && appearanceStartPreview(canvas, "short", "boy");
		if (canvas) canvas.style.display = ok ? "block" : "none";
		if (fallback) {
			fallback.hidden = ok;
			if (!ok) fallback.src = monsterFormThumbUrl(form);
		}
		const text = `選択中：${label}`;
		if (nameEl) nameEl.textContent = text;
		if (currentEl) currentEl.textContent = text;
	};
	requestAnimationFrame(startPreview);
	applyToGame();
	startBtn.onclick = () => {
		if (!appearanceCommitDisplayName()) return;
		appearanceStopPreview();
		appearancePreviewForm = "human";
		modal.classList.remove("show");
		modal.setAttribute("aria-hidden", "true");
		const done = appearancePendingDone;
		appearancePendingDone = null;
		// 2026/12/09 追加: 導入開始(カットシーン準備)の重い処理の前に読み込み中を表示する
		if (done) {
			if (typeof window.withLoadingOverlay === "function") void window.withLoadingOverlay("読み込み中……", () => done());
			else done();
		}
	};
}
// 2026/12/09 追加: キャラ選択画面の表示名を確定する。
// 空なら何もしない(あとから設定で決められる)。形式が不正なら画面を閉じずに知らせる。
// 禁止語などの最終判定はサーバー側で、弾かれた場合は設定から直せる。
function appearanceCommitDisplayName() {
	const groupEl = document.getElementById("appearance-name-group");
	if (!groupEl || groupEl.hidden) return true;
	const input = document.getElementById("appearance-name-input");
	if (!input) return true;
	const name = input.value.trim();
	if (!name) return true;
	const length = [...name].length;
	const valid = length >= 1 && length <= 12 && /^[\p{L}\p{N} ]+$/u.test(name);
	if (!valid) {
		if (typeof showToast === "function") showToast("その名前は使えません（1〜12文字、文字と数字のみ）");
		input.focus();
		return false;
	}
	const cs = window.CloudSave;
	if (cs && typeof cs.setDisplayName === "function") cs.setDisplayName(name);
	return true;
}
// 2026/12/05 追加: 島メニュー(island-dex.ts)からも開けるよう公開する。
// appearance-chooser.ts は後読みのため、呼び出し側は読み込み完了後に使うこと。
if (typeof window !== "undefined") window.openAppearanceChooser = openAppearanceChooser;
