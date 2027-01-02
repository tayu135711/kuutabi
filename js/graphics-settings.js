const GFX_STORAGE_KEY = "capture-rpg-graphics-v1";
const GFX_PRESETS = {
	// 処理がおもい端末向け: 解像度を下げ、影とブルーム(いちばん重い後処理)を切る
	light: {
		renderScale: "0.75",
		shadow: "off",
		bloom: "off",
		look: "off",
		fpsLimit: 60
	},
	// これまでと同じ見た目・負荷
	normal: {
		renderScale: "1",
		shadow: "normal",
		bloom: "normal",
		look: "off",
		fpsLimit: 0
	},
	// 性能の高いPC向け: 1.5倍の解像度で描いて縮小(ギザギザが減る)+影を細かく+四隅を暗くして色味を整える
	high: {
		renderScale: "1.5",
		shadow: "high",
		bloom: "normal",
		look: "normal",
		fpsLimit: 0
	}
};
const GFX_DEFAULTS = {
	...GFX_PRESETS.normal,
	showFps: false,
	shake: "normal",
	flash: "normal",
	hitStop: "normal",
	cinema: "normal",
	textSpeed: "normal",
	textSize: "normal",
	cameraDistance: "normal"
};
const GFX_RENDER_SCALES = [
	"0.75",
	"1",
	"1.5",
	"native"
];
const GFX_SHADOWS = [
	"off",
	"normal",
	"high"
];
const GFX_LEVELS = [
	"off",
	"weak",
	"normal"
];
const GFX_FPS_LIMITS = [
	0,
	30,
	60
];
const GFX_TEXT_SPEEDS = [
	"normal",
	"fast",
	"instant"
];
const GFX_TEXT_SIZES = [
	"normal",
	"large",
	"xlarge"
];
const GFX_CAMERA_DISTANCES = [
	"near",
	"normal",
	"far"
];
/** 保存データや外部入力を、必ず有効な値だけの設定に直す(壊れた値・古い値は既定値に戻す) */
function gfxSanitize(raw) {
	const src = raw && typeof raw === "object" ? raw : {};
	const pick = (list, value, fallback) => list.includes(value) ? value : fallback;
	return {
		renderScale: pick(GFX_RENDER_SCALES, String(src.renderScale), GFX_DEFAULTS.renderScale),
		shadow: pick(GFX_SHADOWS, src.shadow, GFX_DEFAULTS.shadow),
		bloom: pick(GFX_LEVELS, src.bloom, GFX_DEFAULTS.bloom),
		look: pick(GFX_LEVELS, src.look, GFX_DEFAULTS.look),
		fpsLimit: pick(GFX_FPS_LIMITS, Number(src.fpsLimit), GFX_DEFAULTS.fpsLimit),
		showFps: src.showFps === true,
		shake: pick(GFX_LEVELS, src.shake, GFX_DEFAULTS.shake),
		flash: pick(GFX_LEVELS, src.flash, GFX_DEFAULTS.flash),
		hitStop: pick(GFX_LEVELS, src.hitStop, GFX_DEFAULTS.hitStop),
		cinema: pick(GFX_LEVELS, src.cinema, GFX_DEFAULTS.cinema),
		textSpeed: pick(GFX_TEXT_SPEEDS, src.textSpeed, GFX_DEFAULTS.textSpeed),
		textSize: pick(GFX_TEXT_SIZES, src.textSize, GFX_DEFAULTS.textSize),
		cameraDistance: pick(GFX_CAMERA_DISTANCES, src.cameraDistance, GFX_DEFAULTS.cameraDistance)
	};
}
/** 今の4項目がどのプリセットと一致するか。どれとも違えば 'custom' */
function gfxDetectPreset(s) {
	const ids = Object.keys(GFX_PRESETS);
	for (const id of ids) {
		const p = GFX_PRESETS[id];
		if (p.renderScale === s.renderScale && p.shadow === s.shadow && p.bloom === s.bloom && p.look === s.look && p.fpsLimit === s.fpsLimit) return id;
	}
	return "custom";
}
/** 描画の細かさ。'native' は画面の細かさ(devicePixelRatio)に合わせる(重くなりすぎないよう上限2) */
function gfxPixelRatioFor(scale, devicePixelRatio) {
	if (scale === "native") return Math.max(1, Math.min(devicePixelRatio || 1, 2));
	return parseFloat(scale);
}
/** 影の解像度。0なら影を落とさない */
function gfxShadowMapSize(level) {
	return level === "off" ? 0 : level === "high" ? 2048 : 1024;
}
/** ブルームの強さの倍率(off の時は後処理そのものを使わない) */
function gfxBloomScale(level) {
	return level === "weak" ? .5 : level === "normal" ? 1 : 0;
}
/** 戦闘のカメラのゆれの倍率 */
function gfxShakeScale(level) {
	return level === "weak" ? .5 : level === "normal" ? 1 : 0;
}
/**
* 画面全体のフラッシュ(攻撃・必殺技などで画面が一瞬光る演出)の強さの倍率。
* 総攻撃のように連続して光ると、目が疲れる・まぶしいという人がいるので、弱める/切れるようにする。
*/
function gfxFlashScale(level) {
	return level === "weak" ? .5 : level === "normal" ? 1 : 0;
}
/** ヒットストップ(着弾で時間を止める長さ)の倍率 */
function gfxHitStopScale(level) {
	return level === "weak" ? .5 : level === "normal" ? 1 : 0;
}
/** 文字送りの間隔の倍率。0 は「1文字ずつ出さず、すぐ全部表示」 */
function gfxTextSpeedScale(speed) {
	return speed === "fast" ? .45 : speed === "instant" ? 0 : 1;
}
/** 会話ウィンドウの文字の大きさの倍率 */
function gfxTextSizeScale(size) {
	return size === "large" ? 1.2 : size === "xlarge" ? 1.4 : 1;
}
/** 島・フィールドの追従カメラの距離の倍率 */
function gfxCameraDistanceScale(distance) {
	return distance === "near" ? .85 : distance === "far" ? 1.2 : 1;
}
/** 縦画面で広げる画角(FOV)の上限。これ以上広げると魚眼のように歪んで見える */
const GFX_PORTRAIT_FOV_MAX = 78;
/**
* 画面の縦横比に合わせた実効FOV(縦方向の画角)。
* 2026/12/05 追加(実機報告): FOVを固定したまま aspect だけ変えると、縦画面では
* 水平視野が極端に狭くなる(FOV45・aspect 0.46 では水平約22°。横画面では約79°)。
* そのため縦画面では「カメラの距離」を遠いにしても寄って見え、フィールドでは
* キャラが画面外へ出やすく、戦闘では端の敵が半分切れていた。
* aspect >= 1 では基準FOVのまま(横画面の見た目は変えない)。aspect < 1 では
* 「正方形画面(aspect=1)のときの水平視野」と同じになるよう縦FOVを広げ、
* 歪みが出る手前の GFX_PORTRAIT_FOV_MAX で頭打ちにする。
*/
function gfxPortraitFov(baseFov, aspect) {
	if (!isFinite(baseFov) || baseFov <= 0) return baseFov;
	if (!isFinite(aspect) || aspect <= 0 || aspect >= 1) return baseFov;
	const halfTan = Math.tan(baseFov * Math.PI / 180 / 2) / aspect;
	const widened = Math.atan(halfTan) * 2 * 180 / Math.PI;
	return Math.min(GFX_PORTRAIT_FOV_MAX, Math.max(baseFov, widened));
}
/** 雰囲気(ビネット=四隅の暗さ / 色味の整え方)の強さ。off は両方0(後処理を使わない) */
function gfxLookStrength(level) {
	return level === "weak" ? {
		vignette: .16,
		grade: .5
	} : level === "normal" ? {
		vignette: .3,
		grade: 1
	} : {
		vignette: 0,
		grade: 0
	};
}
/**
* FPS上限のための「この描画フレームを飛ばすか」の判定。
* 単純に「前回から一定時間たつまで飛ばす」にすると、144Hzの画面で上限60にした時に
* 画面の更新の倍数にずれて約48fpsまで落ちてしまう。次に描いてよい時刻(nextAt)を一定間隔ずつ
* 進める方式にして、平均がちゃんと上限に近づくようにしている。
*/
function gfxFpsGateStep(state, nowMs, limit) {
	if (!limit || limit <= 0) {
		state.nextAt = nowMs;
		return false;
	}
	const interval = 1e3 / limit;
	if (nowMs < state.nextAt - 1) return true;
	// 描く。次の時刻は一定間隔ぶん進める。遅れが2フレーム分を超えたら追いつこうとせず今に合わせ直す
	state.nextAt = nowMs - state.nextAt > interval * 2 ? nowMs + interval : state.nextAt + interval;
	return false;
}
/* </pure> */
/* ---------------------------------------------------------
現在の設定(端末ごとに localStorage へ保存)
--------------------------------------------------------- */
function gfxLoadSettings() {
	try {
		const raw = localStorage.getItem(GFX_STORAGE_KEY);
		return gfxSanitize(raw ? JSON.parse(raw) : null);
	} catch (err) {
		return gfxSanitize(null);
	}
}
function gfxSaveSettings() {
	try {
		localStorage.setItem(GFX_STORAGE_KEY, JSON.stringify(gfxSettings));
	} catch (err) {}
}
let gfxSettings = gfxLoadSettings();
let gfxApplied = false;
const gfxGateState = { nextAt: 0 };
/** フィールド(main.ts)・島・戦闘の、3つの「レンダラー+ブルーム」の組。呼ぶ時点で3つとも作られていること */
function gfxTargets() {
	return [
		{
			name: "field",
			renderer,
			composer,
			sun,
			bloom: bloomPass,
			resize: () => {
				renderer.setSize(window.innerWidth, window.innerHeight);
				composer.setSize(window.innerWidth, window.innerHeight);
			}
		},
		{
			name: "island",
			renderer: islandRenderer,
			composer: islandComposer,
			sun: islandSun,
			bloom: islandBloomPass,
			resize: () => resizeIslandCanvas()
		},
		{
			name: "battle",
			renderer: battleRenderer,
			composer: battleComposer,
			sun: battleSun,
			bloom: battleBloomPass,
			resize: () => resizeBattleCanvas()
		}
	];
}
/**
* 雰囲気(ビネット+色味)の後処理シェーダー。ブルームの後に1枚だけ足す。
*  ・ビネット: 画面の四隅を少し暗くして、中央(主人公や敵)に目が行くようにする
*  ・色味: 彩度・コントラストをほんの少し上げ、明るい所をわずかに暖色、暗い所をわずかに寒色へ寄せる
* 色を変える処理なので「なし」が標準。無効の時は後処理の列に加えない(最初から作らない)ので、今までと完全に同じ描画になる。
*/
const GFX_LOOK_SHADER = {
	uniforms: {
		tDiffuse: { value: null },
		uVignette: { value: 0 },
		uGrade: { value: 0 }
	},
	vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
	fragmentShader: [
		"uniform sampler2D tDiffuse; uniform float uVignette; uniform float uGrade; varying vec2 vUv;",
		"void main() {",
		"  vec4 c = texture2D(tDiffuse, vUv);",
		"  vec3 col = c.rgb;",
		"  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));",
		"  col = mix(vec3(luma), col, 1.0 + 0.10 * uGrade);",
		"  col = (col - 0.5) * (1.0 + 0.06 * uGrade) + 0.5;",
		"  col += vec3(0.012, 0.004, -0.010) * uGrade * smoothstep(0.4, 1.0, luma);",
		"  col += vec3(-0.008, 0.0, 0.012) * uGrade * (1.0 - smoothstep(0.0, 0.4, luma));",
		"  vec2 d = (vUv - 0.5) * vec2(1.0, 0.9);",
		"  float v = smoothstep(0.35, 0.95, length(d) * 1.25);",
		"  col *= 1.0 - uVignette * v;",
		"  gl_FragColor = vec4(col, c.a);",
		"}"
	].join("\n")
};
/**
* ブルームも雰囲気も「なし」の時は、後処理(ブルームの何枚もの重ねがけ)を丸ごと使わず、
* ブルームを足す前と同じ直接の描画(renderer.render)に切り替える。
* 2026/09/30 にトーンマッピング/出力をリニアに統一済みなので、見た目の色は変わらない。
* composer.render を差し替えるだけなので、呼び出し側(main.ts等)は変更不要。
* (ブルームだけ「なし」で雰囲気を使う場合は、ブルームの段だけを無効にして後処理の列で描く)
*/
function gfxWrapComposerOnce(target) {
	const comp = target.composer;
	if (comp.__gfxWrapped) return;
	comp.__gfxWrapped = true;
	const original = comp.render.bind(comp);
	comp.render = function(deltaTime) {
		if (gfxSettings.bloom === "off" && gfxSettings.look === "off") {
			const renderPass = comp.passes && comp.passes[0];
			if (renderPass && renderPass.scene && renderPass.camera) {
				target.renderer.render(renderPass.scene, renderPass.camera);
				return;
			}
		}
		original(deltaTime);
	};
}
function applyGraphicsSettings() {
	const s = gfxSettings;
	const ratio = gfxPixelRatioFor(s.renderScale, window.devicePixelRatio || 1);
	const shadowSize = gfxShadowMapSize(s.shadow);
	const bloomScale = gfxBloomScale(s.bloom);
	const look = gfxLookStrength(s.look);
	for (const t of gfxTargets()) {
		gfxWrapComposerOnce(t);
		// 解像度: レンダラーとコンポーザー(ブルームの作業用画面)の両方を同じ倍率にして、サイズを張り直す
		if (t.renderer.getPixelRatio() !== ratio) {
			t.renderer.setPixelRatio(ratio);
			t.composer._pixelRatio = ratio;
			t.resize();
		}
		// 影: 光(太陽)が影を落とすかどうか、影の細かさ(解像度)
		if (t.sun) {
			t.sun.castShadow = shadowSize > 0;
			if (shadowSize > 0 && t.sun.shadow.mapSize.x !== shadowSize) {
				t.sun.shadow.mapSize.set(shadowSize, shadowSize);
				if (t.sun.shadow.map) {
					t.sun.shadow.map.dispose();
					t.sun.shadow.map = null;
				}
			}
			// 2026/12/05 追加: 影マップの更新を止めている場面 (フィールドの停止状態・
			// 島のデコモード) で設定が変わると、破棄した影マップが再描画されず影が
			// 消えたままになる。次の描画で1回だけ描き直すよう印を付ける
			// (毎フレーム更新している場面では needsUpdate は無視されるので無害)。
			if (t.renderer && t.renderer.shadowMap && t.renderer.shadowMap.enabled) {
				t.renderer.shadowMap.needsUpdate = true;
			}
		}
		// ブルームの強さ(元の強さは最初に覚えておく)。なしの場合は gfxWrapComposerOnce 側で後処理ごと飛ばす
		if (t.bloom) {
			if (t.bloom.__gfxBaseStrength === undefined) t.bloom.__gfxBaseStrength = t.bloom.strength;
			if (bloomScale > 0) t.bloom.strength = t.bloom.__gfxBaseStrength * bloomScale;
			t.bloom.enabled = bloomScale > 0;
		}
		// 雰囲気(ビネット+色味): 必要になった時に初めて後処理の列へ加える(「なし」のままなら今までと完全に同じ列)
		if (!t.composer.__gfxLookPass && look.vignette > 0) {
			const pass = new THREE.ShaderPass(GFX_LOOK_SHADER);
			t.composer.addPass(pass);
			t.composer.__gfxLookPass = pass;
		}
		const lookPass = t.composer.__gfxLookPass;
		if (lookPass) {
			lookPass.enabled = look.vignette > 0;
			lookPass.uniforms.uVignette.value = look.vignette;
			lookPass.uniforms.uGrade.value = look.grade;
		}
	}
	gfxApplied = true;
	gfxUpdateFpsVisibility();
}
/* ---------------------------------------------------------
FPS上限・FPS表示 (main.ts の animate() の先頭から毎フレーム呼ぶ)
戻り値 true = このフレームは描かずに飛ばす
--------------------------------------------------------- */
let gfxFpsEl = null;
let gfxFpsFrames = 0;
let gfxFpsWindowStart = 0;
function gfxUpdateFpsVisibility() {
	if (!gfxFpsEl) {
		gfxFpsEl = document.createElement("div");
		gfxFpsEl.id = "gfx-fps";
		gfxFpsEl.setAttribute("aria-hidden", "true");
		document.body.appendChild(gfxFpsEl);
	}
	gfxFpsEl.style.display = gfxSettings.showFps ? "block" : "none";
	gfxFpsFrames = 0;
	gfxFpsWindowStart = performance.now();
}
function graphicsFrameGate() {
	const now = performance.now();
	if (gfxFpsGateStep(gfxGateState, now, gfxSettings.fpsLimit)) return true;
	if (gfxSettings.showFps && gfxFpsEl) {
		gfxFpsFrames++;
		const elapsed = now - gfxFpsWindowStart;
		if (elapsed >= 500) {
			gfxFpsEl.textContent = `${Math.round(gfxFpsFrames * 1e3 / elapsed)} FPS`;
			gfxFpsFrames = 0;
			gfxFpsWindowStart = now;
		}
	}
	return false;
}
/* ---------------------------------------------------------
設定画面(#audio-settings-modal。タイトルの「設定」と島のメニューの「設定」で共通)
--------------------------------------------------------- */
const GFX_PRESET_LABELS = {
	light: "かるい",
	normal: "ふつう",
	high: "きれい",
	custom: "カスタム（個別に調整中）"
};
function gfxRefreshSettingsUi() {
	const s = gfxSettings;
	const current = gfxDetectPreset(s);
	document.querySelectorAll("[data-gfx-preset]").forEach((btn) => {
		const on = btn.dataset.gfxPreset === current;
		btn.classList.toggle("selected", on);
		btn.setAttribute("aria-pressed", String(on));
	});
	const note = document.getElementById("gfx-preset-note");
	if (note) note.textContent = `いまの画質： ${GFX_PRESET_LABELS[current]}`;
	document.querySelectorAll(".gfx-seg[data-gfx-key]").forEach((group) => {
		const key = group.dataset.gfxKey;
		const value = String(s[key]);
		group.querySelectorAll("button[data-value]").forEach((btn) => {
			const on = btn.dataset.value === value;
			btn.classList.toggle("selected", on);
			btn.setAttribute("aria-pressed", String(on));
		});
	});
}
/** 描画に関係なく、CSSだけで反映できる設定(会話ウィンドウの文字の大きさ) */
function gfxApplyUiSettings() {
	document.documentElement.style.setProperty("--gfx-text-scale", String(gfxTextSizeScale(gfxSettings.textSize)));
}
function gfxChangeSettings(patch) {
	// 2026/12/29修正(周QJ): 悪夢幕の裏で設定を変えない(周OWの手前判定とは別条件)
	if (window.nightmareStagingActive) {
		gfxRefreshSettingsUi();
		return;
	}
	gfxSettings = gfxSanitize({
		...gfxSettings,
		...patch
	});
	gfxSaveSettings();
	gfxApplyUiSettings();
	if (gfxApplied) {
		try {
			applyGraphicsSettings();
		} catch (err) {
			console.warn("[graphics-settings] 反映に失敗しました", err);
		}
	}
	gfxRefreshSettingsUi();
}
// 2026/12/13 追加: 設定を「あそびかた設定」と「セーブ」の2タブに分ける (一画面一機能)
function gfxSetSettingsTab(tab, justSwitched = false) {
	if (window.nightmareStagingActive) return;
	document.querySelectorAll("#settings-tabs .cooking-tab").forEach((t) => {
		const on = t.dataset.settingsTab === tab;
		t.classList.toggle("active", on);
		t.setAttribute("aria-selected", String(on));
	});
	document.querySelectorAll("[data-settings-panel]").forEach((p) => {
		const show = p.dataset.settingsPanel === tab;
		p.style.display = show ? "" : "none";
		p.classList.remove("just-switched");
		if (show && justSwitched) {
			void p.offsetWidth;
			p.classList.add("just-switched");
		}
	});
	const scroll = document.querySelector("#audio-settings-box .settings-scroll");
	if (scroll) scroll.scrollTop = 0;
}
let gfxSettingsPreviouslyFocused = null;
function gfxOpenSettings() {
	if (window.nightmareStagingActive) return;
	const modal = document.getElementById("audio-settings-modal");
	if (!modal) return;
	// 2026/12/20 夜のバグ点検: Tabで後ろのタイトルボタンへフォーカスが
	// 抜けて押せてしまった。開いたら中へフォーカスを移し、閉じたら戻す。
	const active = document.activeElement;
	if (active && active !== document.body && !modal.contains(active)) {
		gfxSettingsPreviouslyFocused = active;
	}
	gfxSetSettingsTab("play");
	gfxRefreshSettingsUi();
	// 2026/12/15 修正(セーブ夜間点検): 表示名の取得は設定画面を開いたときだけにする
	const cs = window.CloudSave;
	// タイトルの設定アイコンから直接開いた場合も発行・練習ボタンが効くよう配線する(1回だけ)
	if (cs && typeof cs.wireSettings === "function") cs.wireSettings();
	// 2026/12/19 追加(セーブ点検): セーブの状態表示は開くたびに描き直す
	// (別タブや再読み込み後の変化を取りこぼさない)。
	if (cs && typeof cs.renderSettings === "function") cs.renderSettings();
	if (cs && typeof cs.refreshDisplayName === "function") cs.refreshDisplayName();
	// 2026/12/19 追加: 「もうひとつの続きに戻す」入口は開くたびに控えの有無を見直す
	if (typeof window.refreshConflictBackupEntry === "function") window.refreshConflictBackupEntry();
	// 2026/12/20 全体バグ点検: 折りたたみを開いたまま閉じると、次に
	// 開いたときも開いたままでタブがスクロール必須になっていた。
	// 開くたびに折りたたみを閉じて、スクロールなしの状態から始める。
	modal.querySelectorAll("details[open]").forEach((d) => d.removeAttribute("open"));
	modal.classList.add("show");
	modal.setAttribute("aria-hidden", "false");
	document.querySelector("#settings-tabs .cooking-tab.active")?.focus();
}
function gfxCloseSettings() {
	if (window.nightmareStagingActive) return;
	const modal = document.getElementById("audio-settings-modal");
	if (!modal) return;
	// 2026/12/28修正(周JU点検): 読み込み待ちのファイル読み込みは設定を
	// 閉じたら取り消す(完了後に確認が閉じた後の画面へ開いていた)。
	if (typeof window.cancelImportSaveForSettingsClose === "function") {
		window.cancelImportSaveForSettingsClose();
	}
	modal.classList.remove("show");
	modal.setAttribute("aria-hidden", "true");
	// 2026/12/25修正(周AT): 設定の中でセーブが増減しても、閉じボタン以外の
	// 経路(Esc・外側タップ)ではタイトルの「つづきから」表示が古いままだった。
	// 閉じ処理を一本化したここで、どの経路でも出し分けを合わせ直す。
	if (typeof window.refreshTitleSaveButtons === "function") window.refreshTitleSaveButtons();
	const prev = gfxSettingsPreviouslyFocused;
	gfxSettingsPreviouslyFocused = null;
	// 2026/12/26修正(周DN点検): 島メニューから開いた場合、戻り先の
	// 「設定」ボタンは閉じたドロップダウンの中(visibility:hidden)で、
	// focus() が効かず焦点が body へ落ちていた。メニューのトグルへ戻す。
	const closedPanel = prev && typeof prev.closest === "function" ? prev.closest("#island-menu-dropdown-panel") : null;
	if (closedPanel && !closedPanel.classList.contains("open")) {
		document.getElementById("btn-island-menu-toggle")?.focus();
	} else if (prev && typeof prev.focus === "function" && (typeof window.isFocusReturnTargetRendered !== "function" || window.isFocusReturnTargetRendered(prev))) {
		prev.focus();
	}
}
/**
* 2026/12/28修正(周IR): 場面遷移の掃除用の畳み。通常の閉じは開く前の
* ボタン/島メニュートグルへ焦点を戻すため、汎用掃除が「とじる」を
* 押すと遷移先の焦点を奪っていた。焦点は戻さず控えだけ捨てる
* (タイトルの「つづきから」出し分けの合わせ直しは通常の閉じと同じ)。
*/
function gfxFoldSettingsForSceneLeave() {
	const modal = document.getElementById("audio-settings-modal");
	if (!modal) return;
	// 周JU: 場面遷移の掃除でも保留中のファイル読み込みを取り消す
	if (typeof window.cancelImportSaveForSettingsClose === "function") {
		window.cancelImportSaveForSettingsClose();
	}
	const active = document.activeElement;
	if (active && modal.contains(active) && typeof active.blur === "function") active.blur();
	modal.classList.remove("show");
	modal.setAttribute("aria-hidden", "true");
	gfxSettingsPreviouslyFocused = null;
	if (typeof window.refreshTitleSaveButtons === "function") window.refreshTitleSaveButtons();
}
window.gfxFoldSettingsForSceneLeave = gfxFoldSettingsForSceneLeave;
function gfxInitSettingsUi() {
	document.querySelectorAll("[data-gfx-preset]").forEach((btn) => {
		btn.addEventListener("click", () => {
			const preset = GFX_PRESETS[btn.dataset.gfxPreset];
			if (preset) gfxChangeSettings(preset);
		});
	});
	document.querySelectorAll(".gfx-seg[data-gfx-key]").forEach((group) => {
		const key = group.dataset.gfxKey;
		group.querySelectorAll("button[data-value]").forEach((btn) => {
			btn.addEventListener("click", () => {
				const raw = btn.dataset.value;
				const value = key === "showFps" ? raw === "true" : raw;
				gfxChangeSettings({ [key]: value });
			});
		});
	});
	// 島のメニュー(プルダウン)の「設定」
	// (イベントは止めない: プルダウンが「メニュー内のボタンを押したら閉じる」処理を、そのまま働かせる)
	document.getElementById("btn-open-settings")?.addEventListener("click", () => gfxOpenSettings());
	document.querySelectorAll("#settings-tabs .cooking-tab").forEach((t) => {
		t.addEventListener("click", () => gfxSetSettingsTab(t.dataset.settingsTab || "play", !t.classList.contains("active")));
	});
	// 周QJ: 折りたたみも悪夢幕の裏で開閉しない
	document.querySelectorAll("#audio-settings-modal summary").forEach((summary) => {
		summary.addEventListener("click", (event) => {
			if (window.nightmareStagingActive) event.preventDefault();
		});
	});
	// Escで閉じる / 外側(暗い部分)をタップで閉じる
	window.addEventListener("keydown", (event) => {
		// 2026/12/28修正(周JV点検): Enter/Space/Escapeの長押しrepeatでは
		// 実行しない。引き継ぎ系ダイアログをEnterで閉じた直後は焦点が
		// 設定ボタンへ戻るため、押しっぱなしで同じ入口が再押しされていた。
		// Escape長押しでも、ダイアログと設定が二段で閉じないようにする
		// (手前ダイアログ側のrepeat止めと対。Tabのrepeatは従来どおり)。
		const repeatDecision = event.repeat && (event.key === "Enter" || event.key === " " || event.key === "Escape");
		if (!repeatDecision && event.key !== "Escape" && event.key !== "Tab") return;
		const modal = document.getElementById("audio-settings-modal");
		if (!modal?.classList.contains("show")) return;
		// 2026/12/20 全体バグ点検: 引き継ぎ等のダイアログが手前にある
		// ときにEscapeで後ろの設定だけが閉じていた。手前のダイアログが
		// ある間は設定を閉じない(手前側のEscape処理に任せる)。
		// 2026/12/28修正(周ID): 自前走査(body直下の .modal-overlay の
		// 計算済みdisplayだけ)では、会話ボックス・食べる/ダイヤ確認・
		// ロード画面が手前にある間も後ろの設定がEscape/Tabを受けていた。
		// 共通の手前判定(isOtherOverlayVisible)へそろえる。
		const frontPanelOpen = ["eat-confirm-panel", "diamond-confirm-panel"].some((panelId) => {
			const panel = document.getElementById(panelId);
			return !!panel && !!panel.style.display && panel.style.display !== "none";
		});
		const front = typeof window.isOtherOverlayVisible === "function" && window.isOtherOverlayVisible("audio-settings-modal") || !!window.confirmDialogOpen || !!window.dialogueOpen || frontPanelOpen;
		if (front) return;
		if (repeatDecision) {
			// Escapeのrepeatは焦点の場所によらず設定を閉じない。Enter/Spaceは
			// 設定の中に焦点があるときだけ既定動作(ボタンの再押し)を止める。
			const active = document.activeElement;
			if (event.key === "Escape" || active && modal.contains(active)) event.preventDefault();
			return;
		}
		if (event.key === "Escape") {
			gfxCloseSettings();
			return;
		}
		// 2026/12/20 夜のバグ点検: Tabで後ろのタイトルボタンへフォーカスが
		// 抜けて押せてしまった。設定の中だけで循環させる。
		const focusables = [...modal.querySelectorAll("button:not(:disabled), input:not(:disabled), summary, [tabindex]:not([tabindex=\"-1\"])")].filter((el) => el.getClientRects().length > 0 || el === document.activeElement);
		if (!focusables.length) return;
		const idx = focusables.indexOf(document.activeElement);
		event.preventDefault();
		const next = event.shiftKey ? focusables[idx <= 0 ? focusables.length - 1 : idx - 1] : focusables[idx < 0 || idx === focusables.length - 1 ? 0 : idx + 1];
		if (next) next.focus();
	});
	const settingsModalEl = document.getElementById("audio-settings-modal");
	if (typeof trackBackdropPress === "function") trackBackdropPress(settingsModalEl);
	settingsModalEl?.addEventListener("click", (event) => {
		if (typeof isGenuineBackdropClick === "function" ? isGenuineBackdropClick(settingsModalEl, event) : event.target === settingsModalEl) gfxCloseSettings();
	});
	gfxRefreshSettingsUi();
}
gfxApplyUiSettings();
gfxInitSettingsUi();
// 2026/12/18 変更(ユーザー依頼): 動きを減らす設定(prefers-reduced-motion)の
// 線引きをそろえる。止めるのは画面全体のゆれと大きなフラッシュだけで、
// 当たったキャラの反応・倒れる動き・攻撃モーションなど手応えになる動きは残す。
// ゆれ/フラッシュはこの倍率を必ず経由するので、ここで0にすれば戦闘・
// フィールド地鳴り・ゲームオーバー・学びの回廊の星5の光まで一括で止まる。
function gfxPrefersReducedMotion() {
	try {
		return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	} catch (err) {
		return false;
	}
}
window.gfxPrefersReducedMotion = gfxPrefersReducedMotion;
// battle-camera.ts の triggerCameraShake から使う「ゆれの倍率」
window.getScreenShakeScale = () => gfxPrefersReducedMotion() ? 0 : gfxShakeScale(gfxSettings.shake);
// battle-scene.ts の triggerHitStop / story.ts の文字送り / island-stage.ts・main.ts の追従カメラから使う倍率
window.getHitStopScale = () => gfxHitStopScale(gfxSettings.hitStop);
window.getFlashScale = () => gfxPrefersReducedMotion() ? 0 : gfxFlashScale(gfxSettings.flash);
// battle-camera.ts の cineCut から使う「技のカメラ演出」の強さ(off / weak / normal)
window.getCinemaLevel = () => gfxSettings.cinema;
// battle-effects.ts の着弾の土ぼこりなど、細かい演出の量(「かるい」では半分)
window.getEffectDensity = () => gfxDetectPreset(gfxSettings) === "light" ? .5 : 1;
window.getTextSpeedScale = () => gfxTextSpeedScale(gfxSettings.textSpeed);
window.getCameraDistanceScale = () => gfxCameraDistanceScale(gfxSettings.cameraDistance);
// main.ts / island-stage.ts / battle-scene.ts の各カメラから使う「縦画面で水平視野を確保するFOV補正」
window.getPortraitFov = (baseFov, aspect) => gfxPortraitFov(baseFov, aspect);
window.applyGraphicsSettings = applyGraphicsSettings;
// 2026/12/25修正(周AA): タイトルの「設定」も島メニューと同じ開閉処理を
// 通すため公開する(タブ初期化・折りたたみ閉じ・フォーカス戻し・
// セーブ表示の描き直しを入口ごとに食い違わせない)。
window.gfxOpenSettings = gfxOpenSettings;
window.gfxCloseSettings = gfxCloseSettings;
window.graphicsFrameGate = graphicsFrameGate;
