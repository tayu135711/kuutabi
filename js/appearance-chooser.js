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
// 開始rAFの世代トークンとID。モーダルを閉じた直後・形態切替で画面を作り直した
// 直後に古い開始予約が発火すると、閉じた画面のプレビューが裏で動き続けていた。
let appearancePreviewStartGeneration = 0;
let appearancePreviewStartRaf = 0;
let appearancePendingDone = null;
// 2026/12/26修正(周DS): 着せ替えを畳むたびに進める世代。非同期の
// テクスチャ読み込み完了が、畳んだ後の冒険へモデル作り直しを
// 持ち込まないようにする(確定して閉じた場合は進めないため、
// 確定直後の反映は従来どおり行われる)。
let appearanceChooserGeneration = 0;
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
	// 2026/12/16 修正(モーション点検ループ40): material.dispose() は
	// テクスチャを解放しない。桜餅の粒感(bumpMap)は作るたび新規生成
	// されるため、見た目を切り替えるたびプレビュー用コンテキストに
	// GPUテクスチャが残っていた。形状・素材・テクスチャを集めてから
	// 破棄する(共有テクスチャは画像が残り次回描画で再アップロードされる)
	const geometries = new Set();
	const materials = new Set();
	const textures = new Set();
	model.traverse((o) => {
		if (o.geometry) geometries.add(o.geometry);
		if (!o.material) return;
		(Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
			if (!m) return;
			materials.add(m);
			Object.values(m).forEach((value) => {
				if (value && value.isTexture) textures.add(value);
			});
		});
	});
	geometries.forEach((geometry) => geometry.dispose?.());
	textures.forEach((texture) => texture.dispose?.());
	materials.forEach((material) => material.dispose?.());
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
	st.startedAt = performance.now();
	st.startedVirtualMs = st.virtualMs;
	st.baseY = st.model.position.y;
	st.scene.add(st.model);
	appearanceFrameCamera(st);
}
function appearanceTickPreview(now) {
	const st = appearancePreview;
	if (!st) return;
	// 縦持ち中は仮想時計を止める(振り向き・呼吸・まばたきが裏で進まない)
	const frameDtMs = window.isPortraitOrientationBlocked?.() ? 0 : Math.min(100, Math.max(0, now - st.lastNowMs));
	st.lastNowMs = now;
	st.virtualMs += frameDtMs;
	const t = (st.virtualMs - st.startedVirtualMs) / 1e3;
	if (st.reduced) {
		st.model.rotation.y = .3;
	} else {
		st.model.rotation.y = Math.sin(t * .9) * .75;
		st.model.position.y = st.baseY + (.5 + .5 * Math.sin(t * 2.4)) * .024;
		if (typeof window.updateCharacterPresentation === "function") window.updateCharacterPresentation(st.model, st.virtualMs);
		else if (st.model.userData && st.model.userData.blockyMixer && typeof window.updateBlockyHeroMixer === "function") window.updateBlockyHeroMixer(st.model, st.virtualMs);
	}
	st.renderer.render(st.scene, st.camera);
	st.raf = requestAnimationFrame(appearanceTickPreview);
}
/** 3Dプレビューを始める。WebGLが使えないなどで失敗したら false(その場合は静止画で代用する) */
function appearanceStartPreview(canvas, appearance, gender) {
	appearanceStopPreview();
	// 2026/12/15 修正(モーション点検): 形態切替では旧プレビューが動いたまま
	// openAppearanceChooser が再入し、呼び出し側は切替前の canvas を捕捉している。
	// appearanceStopPreview() は forceContextLoss した canvas を DOM 上で新しい
	// canvas へ差し替えるため、捕捉済みの旧 canvas に renderer を作ると
	// 画面に出ていない要素へ描画してプレビューが空白になる。停止後に
	// id で取り直し、いま DOM にある canvas へ作る。
	const liveCanvas = canvas.id && document.getElementById(canvas.id) || canvas;
	try {
		const renderer = new THREE.WebGLRenderer({
			canvas: liveCanvas,
			antialias: true,
			alpha: true
		});
		renderer.setClearColor(0, 0);
		// 2026/12/03 追加(cu): 生きているコンテキストの台帳へ登録(ロスト時の数表示用)。
		if (typeof window.gameRuntime?.registerWebglContext === "function") window.gameRuntime.registerWebglContext("外見プレビュー", liveCanvas);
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
			canvas: liveCanvas,
			raf: 0,
			startedAt: now,
			reduced,
			baseY: 0,
			nextBlinkAt: now + 1800,
			blinkUntil: 0,
			virtualMs: 0,
			startedVirtualMs: 0,
			lastNowMs: now
		};
		appearanceSetPreviewModel(appearance, gender);
		appearanceResizePreview();
		appearancePreview.raf = requestAnimationFrame(appearanceTickPreview);
		appearanceResizeHandler = () => appearanceResizePreview();
		window.addEventListener("resize", appearanceResizeHandler);
		// 呼び出し側は捕捉済みの旧 canvas の display を切り替えるため、
		// 実際に描画する liveCanvas 側の表示もここで確定させる。
		liveCanvas.style.display = "block";
		return true;
	} catch (e) {
		appearanceStopPreview();
		const fallbackCanvas = canvas.id && document.getElementById(canvas.id) || null;
		if (fallbackCanvas) fallbackCanvas.style.display = "none";
		return false;
	}
}
/** 表示してから(大きさが決まってから)プレビューを始める予約。
* 世代トークンで古い予約を無効化し、発火時にもモーダル表示中か確認する。 */
function appearanceSchedulePreviewStart(modal, startPreview) {
	const generation = ++appearancePreviewStartGeneration;
	if (appearancePreviewStartRaf) cancelAnimationFrame(appearancePreviewStartRaf);
	appearancePreviewStartRaf = requestAnimationFrame(() => {
		if (generation !== appearancePreviewStartGeneration) return;
		appearancePreviewStartRaf = 0;
		if (!modal.classList.contains("show")) return;
		startPreview();
	});
}
function appearanceStopPreview() {
	// 開始予約が残っていれば取り消す(閉じた後にプレビューが始まらないように)
	appearancePreviewStartGeneration++;
	if (appearancePreviewStartRaf) {
		cancelAnimationFrame(appearancePreviewStartRaf);
		appearancePreviewStartRaf = 0;
	}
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
/**
* 2026/12/29修正(周MA): 着せ替えの手前判定。従来は開いている印
* (show)だけを見ていたため、設定・発表・ログインボーナス・縦持ち
* ゲート・食べる/ダイヤ確認・会話・汎用確認が手前に来た状態でも、
* 残留焦点の決定キーや矢印キーで形態・見た目の切替(即時反映)と
* 確定(島では保存、新規では名前確定と導入開始)が背後で成立し得た。
* 図鑑台(周LY)・編成(周KI)と同じ共通判定へそろえる。内部の畳み
* (セーブ置き換え・場面離脱)はこの判定を通さず従来どおり畳む。
* 即時反映・名前・解放条件・セーブ形式は変えない。
*/
function isAppearanceFrontBlocked() {
	if (window.dialogueOpen || window.confirmDialogOpen) return true;
	for (const panelId of ["eat-confirm-panel", "diamond-confirm-panel"]) {
		const panel = document.getElementById(panelId);
		if (panel && panel.style.display && panel.style.display !== "none") return true;
	}
	return typeof window.isOtherOverlayVisible === "function" && window.isOtherOverlayVisible("appearance-modal");
}
function appearanceCurrentForm() {
	return typeof window.sanitizeHeroForm === "function" ? window.sanitizeHeroForm(TRAINER.form) : "human";
}
/** すがたボタンの並びを描く。押されたら onPick(形態id) が呼ばれる */
function renderAppearanceFormOptions(formEl, currentForm, onPick) {
	// 2026/12/28修正(周HQ): すがたボタンは描き直すたび作り直されるため、
	// キーボードで形態を選ぶと焦点が body へ落ちていた。形態内に焦点が
	// あったときだけ選択中のボタンへ戻す(開くときは奪わない)。
	const hadFormFocus = formEl.contains(document.activeElement);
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
		if (isAppearanceFrontBlocked()) return;
		const btn = ev.target.closest("[data-form]");
		if (btn && !btn.disabled && btn.dataset.form) onPick(btn.dataset.form);
	};
	// 2026/12/28修正(周KA): 性別・かみがた・見た目(skin)は矢印キーで
	// 隣へ移れるのに、すがただけ効かなかった。未解放(disabled)は
	// 飛ばして隣の解放済みへ移り、焦点も選択中へ寄せる。
	formEl.onkeydown = (ev) => {
		const modal = document.getElementById("appearance-modal");
		if (!modal || !modal.classList.contains("show")) return;
		if (isAppearanceFrontBlocked()) return;
		const delta = ev.key === "ArrowRight" || ev.key === "ArrowDown" ? 1 : ev.key === "ArrowLeft" || ev.key === "ArrowUp" ? -1 : 0;
		if (!delta) return;
		const buttons = Array.from(formEl.querySelectorAll("[data-form]")).filter((b) => !b.disabled);
		if (!buttons.length) return;
		const cur = buttons.findIndex((b) => b.classList.contains("selected"));
		const next = buttons[appearanceStepIndex(cur < 0 ? 0 : cur, delta, buttons.length)];
		if (!next || !next.dataset.form) return;
		ev.preventDefault();
		onPick(next.dataset.form);
		const focusTarget = formEl.querySelector("[data-form].selected");
		if (focusTarget && typeof focusTarget.focus === "function") focusTarget.focus();
	};
	if (hadFormFocus) {
		const selected = formEl.querySelector("[data-form].selected");
		if (selected && typeof selected.focus === "function") selected.focus();
	}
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
	// 2026/12/28修正(周KA): すがた切替の作り直し(justSwitchedForm)では
	// 入力済みの名前を初期化しない。名前を入れた後にすがたを切り替えると
	// 入力が消えていた。
	if (nameInputEl && !opts?.fromIsland && !opts?.justSwitchedForm) {
		const cs = window.CloudSave;
		const current = cs && typeof cs.displayName === "function" ? cs.displayName() : "";
		nameInputEl.value = current && current !== "たびびと" ? current : "";
	}
	// 2026/12/29修正(周MM): 名前欄の Enter は開始ボタンと同じ判定を
	// 通す(設定の名前変更と統一)。IME変換中・長押しrepeat・確認が
	// 先に処理した Enter・島着せ替え(名前欄なし)では進めない。
	// 空・不正な名前は従来どおりトーストで止まり画面は閉じない。
	if (nameInputEl) {
		nameInputEl.onkeydown = (ev) => {
			if (ev.key !== "Enter" || ev.isComposing || ev.repeat || ev.defaultPrevented) return;
			if (opts?.fromIsland || !modal.classList.contains("show")) return;
			// 周NC: 名前欄Enterも共通の前面判定を見る(確認・会話だけだと
			// 手前画面の裏でEnterを消費していた。開始ボタン側と統一)
			if (isAppearanceFrontBlocked()) return;
			ev.preventDefault();
			startBtn.click();
		};
	}
	// 2026/12/05 追加: 島から開いたときは開始ボタンの文言を「はじめる」ではなく「する」に変える
	startBtn.textContent = opts?.fromIsland ? "この見た目にする" : "この見た目ではじめる";
	const kickerEl = document.getElementById("appearance-kicker");
	if (kickerEl) kickerEl.textContent = opts?.fromIsland ? "MAKEOVER" : "NEW ADVENTURE";
	// 2026/12/28修正(周KA): 見出しの説明文を導線と合わせる。島からでも
	// 「あとから装備で着せ替えもできるよ」と出ていた(すがた・見た目の
	// 変更先は島メニューの「みため」)。
	const subtitleEl = document.getElementById("appearance-subtitle");
	if (subtitleEl) subtitleEl.textContent = opts?.fromIsland ? "主人公の見た目・すがたを変えるよ" : "あとから島メニューの「みため」で変えられるよ";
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
			// 2026/12/27修正(周GD): 閉じた後の残留ボタンで形態を切り替えない
			// (確定ボタンの周CSガードと同系統。以下選択ボタン共通)
			if (!modal.classList.contains("show")) return;
			if (isAppearanceFrontBlocked()) return;
			const picked = typeof window.sanitizeHeroForm === "function" ? window.sanitizeHeroForm(nextForm) : "human";
			if (picked === appearanceCurrentForm()) return;
			// 2026/12/28修正(周KA): 未解放形態はボタンが disabled だが、
			// 選ぶ処理でも解放判定を見て表示と実判定を一致させる。
			if (typeof window.isHeroFormUnlocked === "function" && !window.isHeroFormUnlocked(picked)) return;
			TRAINER.form = picked;
			TRAINER.formColor = typeof window.sanitizeHeroFormColor === "function" ? window.sanitizeHeroFormColor(TRAINER.formColor, picked) : 0;
			TRAINER._iconUrl = null;
			TRAINER._portraitUrl = null;
			TRAINER._statusPreviewUrl = null;
			if (typeof SFX !== "undefined") {
				const fn = typeof SFX.cursor === "function" ? SFX.cursor : SFX.menu;
				if (typeof fn === "function") fn();
			}
			if (typeof window.refreshPlayerFieldModel === "function") window.refreshPlayerFieldModel();
			openAppearanceChooser(onDone, {
				...opts,
				justSwitchedForm: true
			});
		});
	}
	// loop56島: 形態を替えた直後だけ下段(性別・見た目一覧)を.18秒で入れる(開くときは付けない)
	const markAppearanceSwitched = () => {
		if (!opts?.justSwitchedForm) return;
		[optionsEl, genderEl].forEach((el) => {
			el.classList.remove("just-switched");
			void el.offsetWidth;
			el.classList.add("just-switched");
		});
	};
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
		markAppearanceSwitched();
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
		markAppearanceSwitched();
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
		// 周HQ: 作り直しで焦点が body へ落ちないよう、性別内に焦点が
		// あったときだけ選択中のボタンへ戻す(矢印キー経路はこの後で
		// 同じ選択中へ寄せるため二重にはならない)。
		const hadGenderFocus = genderEl.contains(document.activeElement);
		genderEl.innerHTML = APPEARANCE_GENDERS.map((g) => `<button class="appearance-gender ${g.id === gender ? "selected" : ""}" data-gender="${g.id}" type="button" role="radio" aria-checked="${g.id === gender}" style="--appearance-color:${g.color};">
      <span class="appearance-gender-mark" aria-hidden="true">${g.mark}</span><span>${g.label}</span>
    </button>`).join("");
		if (hadGenderFocus) {
			const selected = genderEl.querySelector(".appearance-gender.selected");
			if (selected && typeof selected.focus === "function") selected.focus();
		}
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
		// 2026/12/25修正(周AT・周AD同系統): 従来画面(3D主人公が使えない場合)だけ
		// 「選択中」の箱が更新されず、空のまま/前の形態の名前が残っていた。
		if (currentEl) currentEl.textContent = `選択中：${appearancePreviewName(gender, appearance)}`;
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
		TRAINER._portraitUrl = null;
		TRAINER._statusPreviewUrl = null;
		if (typeof window.refreshPlayerFieldModel === "function") window.refreshPlayerFieldModel();
	};
	const selectGender = (next) => {
		if (next === gender) return;
		gender = next;
		playSelectSound();
		renderGenderButtons();
		renderStyleButtons();
		// loop56島: 作り直した一覧が二値で替わっていたため.18秒で入れる(同じ性別の再押しは早期returnで付けない)
		[optionsEl, genderEl].forEach((el) => {
			el.classList.remove("just-switched");
			void el.offsetWidth;
			el.classList.add("just-switched");
		});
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
			el.classList.toggle("just-picked", on);
			el.setAttribute("aria-checked", String(on));
		});
		updatePreview();
		applyToGame();
	};
	// クリック(ボタンを作り直しても効くよう、親要素でまとめて受ける)
	genderEl.onclick = (ev) => {
		if (!modal.classList.contains("show")) return;
		if (isAppearanceFrontBlocked()) return;
		const btn = ev.target.closest(".appearance-gender");
		if (btn) selectGender(sanitizeTrainerGender(btn.dataset.gender));
	};
	optionsEl.onclick = (ev) => {
		if (!modal.classList.contains("show")) return;
		if (isAppearanceFrontBlocked()) return;
		const btn = ev.target.closest(".appearance-choice");
		if (btn) selectStyle(sanitizeTrainerAppearance(btn.dataset.appearance));
	};
	// 矢印キーで隣の選択肢へ
	const bindArrows = (groupEl, selector, pick) => {
		groupEl.onkeydown = (ev) => {
			if (!modal.classList.contains("show")) return;
			if (isAppearanceFrontBlocked()) return;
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
	updatePreview();
	markAppearanceSwitched();
	modal.classList.add("show");
	modal.setAttribute("aria-hidden", "false");
	// 表示してから(大きさが決まってから)プレビューを始める
	const startPreview = () => {
		if (!modal.classList.contains("show")) return;
		const ok = !!canvas && appearanceStartPreview(canvas, appearance, gender);
		if (canvas) canvas.style.display = ok ? "block" : "none";
		if (fallback) {
			fallback.hidden = ok;
			if (!ok) fallback.src = appearanceThumbUrl(appearance, gender);
		}
		if (nameEl) nameEl.textContent = appearancePreviewName(gender, appearance);
	};
	appearanceSchedulePreviewStart(modal, startPreview);
	applyToGame();
	startBtn.onclick = () => {
		// 2026/12/26修正(周CS): 閉じた後の残留ボタン(焦点が残ったEnter等)で再確定しない
		if (!modal.classList.contains("show")) return;
		if (isAppearanceFrontBlocked()) return;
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
		TRAINER._portraitUrl = null;
		TRAINER._statusPreviewUrl = null;
		const picked = skin;
		const generation = appearanceChooserGeneration;
		window.loadBlockySkinTexture(picked).then(() => {
			if (picked !== skin) return;
			// 周DS: セーブ置き換え・場面遷移で着せ替えを畳んだ後の完了では、
			// 置き換え後の冒険のモデル・アイコンへ触らない
			if (generation !== appearanceChooserGeneration) return;
			TRAINER._iconUrl = null;
			TRAINER._portraitUrl = null;
			TRAINER._statusPreviewUrl = null;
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
			el.classList.toggle("just-picked", on);
			el.setAttribute("aria-checked", String(on));
		});
		updatePreview();
		applyToGame();
	};
	optionsEl.onclick = (ev) => {
		if (!modal.classList.contains("show")) return;
		if (isAppearanceFrontBlocked()) return;
		const btn = ev.target.closest(".appearance-choice");
		if (btn && btn.dataset.skin) selectSkin(btn.dataset.skin);
	};
	optionsEl.onkeydown = (ev) => {
		if (!modal.classList.contains("show")) return;
		if (isAppearanceFrontBlocked()) return;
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
	updatePreview();
	modal.classList.add("show");
	modal.setAttribute("aria-hidden", "false");
	const startPreview = () => {
		if (!modal.classList.contains("show")) return;
		const ok = !!canvas && appearanceStartPreview(canvas, "short", "boy");
		if (canvas) canvas.style.display = ok ? "block" : "none";
		if (fallback) {
			fallback.hidden = ok;
			if (!ok) fallback.src = `images/models/blocky/Previews/character-${skin}.png`;
		}
		if (nameEl) nameEl.textContent = `選択中：${labelOf(skin)}`;
		// 2026/12/25 修正(周AD): 初期表示でも選択中を出す(従来は選び直すまで空の箱だった)
		if (currentEl) currentEl.textContent = `選択中：${labelOf(skin)} （${skins.findIndex((s) => s.id === skin) + 1}番）`;
	};
	appearanceSchedulePreviewStart(modal, startPreview);
	applyToGame();
	startBtn.onclick = () => {
		// 2026/12/26修正(周CS): 閉じた後の残留ボタン(焦点が残ったEnter等)で再確定しない
		if (!modal.classList.contains("show")) return;
		if (isAppearanceFrontBlocked()) return;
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
		TRAINER._statusPreviewUrl = null;
		if (typeof window.refreshPlayerFieldModel === "function") window.refreshPlayerFieldModel();
	};
	// 周AT: プレビュー開始(rAF)を待たず初期の選択中を出す
	if (nameEl) nameEl.textContent = `選択中：${label}`;
	if (currentEl) currentEl.textContent = `選択中：${label}`;
	modal.classList.add("show");
	modal.setAttribute("aria-hidden", "false");
	const startPreview = () => {
		if (!modal.classList.contains("show")) return;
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
	appearanceSchedulePreviewStart(modal, startPreview);
	applyToGame();
	startBtn.onclick = () => {
		// 2026/12/26修正(周CS): 閉じた後の残留ボタン(焦点が残ったEnter等)で再確定しない
		if (!modal.classList.contains("show")) return;
		if (isAppearanceFrontBlocked()) return;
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
	// 2026/12/13 変更(ユーザー指示): 名前が空のままでは始められない
	if (!name) {
		if (typeof showToast === "function") showToast("名前を入れてね");
		input.focus();
		return false;
	}
	const length = [...name].length;
	const valid = length >= 1 && length <= 12 && /^[\p{L}\p{N} ]+$/u.test(name);
	if (!valid) {
		if (typeof showToast === "function") showToast("その名前は使えません（1〜12文字、文字・数字・空白のみ）");
		input.focus();
		return false;
	}
	const cs = window.CloudSave;
	if (cs && typeof cs.setDisplayName === "function") cs.setDisplayName(name);
	input.blur();
	return true;
}
// 2026/12/05 追加: 島メニュー(island-dex.ts)からも開けるよう公開する。
// appearance-chooser.ts は後読みのため、呼び出し側は読み込み完了後に使うこと。
/**
* 2026/12/26修正(周CS): セーブ競合控え復元・ファイル読み込みで冒険が
* 置き換わったら、開いていた着せ替えを畳む。選択は選んだ時点で主人公へ
* 即時反映される作りのため、置き換え前の画面のまま選び直す・確定すると、
* 置き換え前の見た目・名前・完了処理(島着せ替えの保存/新規開始の導入)が
* 置き換え後の冒険へ混ざっていた。完了処理は呼ばずに閉じ、見た目は
* 置き換え後のセーブのものをそのまま残す(即時反映の仕様自体は変えない)。
*/
function resetAppearanceStateForSaveRestore() {
	const modal = document.getElementById("appearance-modal");
	// 2026/12/26修正(周DS): モーダルが既に隠れている場合も畳む。
	// 場面遷移の掃除(closeAllVisibleOverlays)が表示だけ消すと、
	// プレビューのrAF・WebGLコンテキストと完了処理が残り、後の
	// セーブ置き換えでも早期returnで片付かなかった。表示の有無に
	// かかわらず同じ畳みを通す(何も開いていないときは無害な空振り)。
	appearanceChooserGeneration++;
	appearanceStopPreview();
	appearancePendingDone = null;
	appearancePreviewSkin = null;
	appearancePreviewForm = "human";
	if (!modal) return;
	modal.classList.remove("show");
	modal.setAttribute("aria-hidden", "true");
	const active = document.activeElement;
	if (active && modal.contains(active) && typeof active.blur === "function") active.blur();
}
window.resetAppearanceStateForSaveRestore = resetAppearanceStateForSaveRestore;
if (typeof window !== "undefined") window.openAppearanceChooser = openAppearanceChooser;
