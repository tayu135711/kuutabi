/** 共通の画面・演出ライフサイクル。既存classic scriptから段階的に利用する。 */
(() => {
	const cleanups = new Map();
	const add = (name, fn) => {
		let set = cleanups.get(name);
		if (!set) {
			set = new Set();
			cleanups.set(name, set);
		}
		set.add(fn);
		return () => set?.delete(fn);
	};
	const cancel = (name) => {
		const set = cleanups.get(name);
		if (!set) return;
		[...set].forEach((fn) => {
			try {
				fn();
			} catch (error) {
				console.warn(`[runtime] cleanup failed: ${name}`, error);
			}
		});
		set.clear();
	};
	const scope = (name) => ({
		timeout(fn, ms) {
			let id;
			const remove = add(name, () => clearTimeout(id));
			id = setTimeout(() => {
				remove();
				fn();
			}, ms);
			return id;
		},
		interval(fn, ms) {
			const id = setInterval(fn, ms);
			add(name, () => clearInterval(id));
			return id;
		},
		cancel: () => cancel(name)
	});
	const disposeObject = (root) => {
		if (!root?.traverse) return;
		root.traverse((object) => {
			object.geometry?.dispose?.();
			const materials = Array.isArray(object.material) ? object.material : [object.material];
			materials.filter(Boolean).forEach((material) => {
				material.map?.dispose?.();
				material.alphaMap?.dispose?.();
				material.normalMap?.dispose?.();
				material.roughnessMap?.dispose?.();
				material.metalnessMap?.dispose?.();
				material.dispose?.();
			});
		});
	};
	const diagnostics = {
		errors: [],
		assetFailures: [],
		recordError(message, source) {
			this.errors.push({
				message,
				source,
				time: new Date().toISOString()
			});
			if (this.errors.length > 30) this.errors.shift();
		},
		recordAssetFailure(url) {
			this.assetFailures.push({
				url,
				time: new Date().toISOString()
			});
			if (this.assetFailures.length > 30) this.assetFailures.shift();
		}
	};
	/* ---------------------------------------------------------
	白画面の記録 (2026/12/18 追加)
	長時間遊んだあとに context-lost が起きた時刻と、その前後の
	メモリ・画面遷移・3D画面数・画質(影など)を、セーブとは別の
	端末内記録へ残す。原因を断定するものではなく、影マップ修正の
	前後で同じ形の記録を比べるための材料。記録は上限付きで、
	古いものから捨てる。書き出しは設定「セーブ」タブから行う。
	--------------------------------------------------------- */
	const WHITE_SCREEN_DIAGNOSTICS_KEY = "kuutabi_white_screen_diagnostics_v1";
	const WHITE_SCREEN_DIAGNOSTICS_MAX_EVENTS = 360;
	const whiteScreenSessionStartedAt = Date.now();
	const whiteScreenSessionId = `${new Date(whiteScreenSessionStartedAt).toISOString()}-${Math.random().toString(36).slice(2, 8)}`;
	const whiteScreenMemoryMB = (bytes) => typeof bytes === "number" && Number.isFinite(bytes) ? Math.round(bytes / 1048576 * 10) / 10 : null;
	const whiteScreenGraphicsSnapshot = () => {
		try {
			const raw = localStorage.getItem("capture-rpg-graphics-v1");
			if (!raw) return null;
			const parsed = JSON.parse(raw);
			if (!parsed || typeof parsed !== "object") return null;
			const keys = [
				"renderScale",
				"shadow",
				"bloom",
				"look",
				"fpsLimit"
			];
			const snapshot = {};
			keys.forEach((key) => {
				if (key in parsed) snapshot[key] = parsed[key];
			});
			return snapshot;
		} catch {
			return null;
		}
	};
	const readWhiteScreenEvents = () => {
		try {
			const raw = localStorage.getItem(WHITE_SCREEN_DIAGNOSTICS_KEY);
			const parsed = raw ? JSON.parse(raw) : null;
			return Array.isArray(parsed?.events) ? parsed.events : [];
		} catch {
			return [];
		}
	};
	const writeWhiteScreenEvents = (events) => {
		try {
			localStorage.setItem(WHITE_SCREEN_DIAGNOSTICS_KEY, JSON.stringify({
				schema: 1,
				updatedAt: new Date().toISOString(),
				events: events.slice(-WHITE_SCREEN_DIAGNOSTICS_MAX_EVENTS)
			}));
		} catch {}
	};
	let whiteScreenEvents = readWhiteScreenEvents();
	const recordWhiteScreenEvent = (type, detail, screen) => {
		const memory = typeof performance !== "undefined" ? performance?.memory : undefined;
		const event = {
			type,
			time: new Date().toISOString(),
			elapsedMs: Date.now() - whiteScreenSessionStartedAt,
			sessionId: whiteScreenSessionId,
			screen,
			detail,
			memoryMB: whiteScreenMemoryMB(memory?.usedJSHeapSize),
			memoryTotalMB: whiteScreenMemoryMB(memory?.totalJSHeapSize),
			memoryLimitMB: whiteScreenMemoryMB(memory?.jsHeapSizeLimit),
			contextCount: getWebglContextCount(),
			contextLabels: getWebglContextLabels(),
			graphics: whiteScreenGraphicsSnapshot(),
			viewport: `${window.innerWidth || 0}x${window.innerHeight || 0}`,
			devicePixelRatio: typeof window.devicePixelRatio === "number" ? window.devicePixelRatio : null
		};
		whiteScreenEvents.push(event);
		if (whiteScreenEvents.length > WHITE_SCREEN_DIAGNOSTICS_MAX_EVENTS) {
			whiteScreenEvents = whiteScreenEvents.slice(-WHITE_SCREEN_DIAGNOSTICS_MAX_EVENTS);
		}
		writeWhiteScreenEvents(whiteScreenEvents);
		return event;
	};
	const getWhiteScreenDiagnostics = () => {
		const events = readWhiteScreenEvents();
		const memoryEvents = events.filter((event) => typeof event.memoryMB === "number");
		const firstMemory = memoryEvents[0]?.memoryMB ?? null;
		const lastMemory = memoryEvents[memoryEvents.length - 1]?.memoryMB ?? null;
		return {
			schema: 1,
			exportedAt: new Date().toISOString(),
			note: "白画面の原因を断定する記録ではありません。context-lost の時刻と、その前後のメモリ・画面遷移・画質設定を比べるための記録です。",
			userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "",
			sessionId: whiteScreenSessionId,
			sessionStartedAt: new Date(whiteScreenSessionStartedAt).toISOString(),
			summary: {
				eventCount: events.length,
				sceneTransitionCount: events.filter((event) => event.type === "scene-transition").length,
				contextLostCount: events.filter((event) => event.type === "context-lost").length,
				contextRestoredCount: events.filter((event) => event.type === "context-restored").length,
				firstMemoryMB: firstMemory,
				lastMemoryMB: lastMemory,
				memoryDeltaMB: firstMemory !== null && lastMemory !== null ? Math.round((lastMemory - firstMemory) * 10) / 10 : null,
				maxMemoryMB: memoryEvents.length ? Math.max(...memoryEvents.map((event) => event.memoryMB)) : null
			},
			events
		};
	};
	const downloadWhiteScreenDiagnostics = () => {
		try {
			const text = JSON.stringify(getWhiteScreenDiagnostics(), null, 2);
			const blob = new Blob([text], { type: "application/json" });
			const url = URL.createObjectURL(blob);
			const link = document.createElement("a");
			link.href = url;
			link.download = `kuutabi-white-screen-diagnostics-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
			document.body.appendChild(link);
			link.click();
			link.remove();
			setTimeout(() => URL.revokeObjectURL(url), 1e3);
			return true;
		} catch {
			return false;
		}
	};
	const copyWhiteScreenDiagnostics = async () => {
		try {
			const text = JSON.stringify(getWhiteScreenDiagnostics(), null, 2);
			if (navigator.clipboard?.writeText) {
				await navigator.clipboard.writeText(text);
				return true;
			}
			return false;
		} catch {
			return false;
		}
	};
	const clearWhiteScreenDiagnostics = () => {
		whiteScreenEvents = [];
		try {
			localStorage.removeItem(WHITE_SCREEN_DIAGNOSTICS_KEY);
		} catch {}
		recordWhiteScreenEvent("diagnostics-cleared");
	};
	/* ---------------------------------------------------------
	WebGLコンテキストの台帳とロスト通知 (2026/12/03 追加 cu・白い画面の根本対策F)
	2026/12/03 時点でゲームは WebGL コンテキストを常時10個作っており、Android
	Chrome の上限8を超えるため、一番古いコンテキスト(フィールド)が強制ロストして
	白い画面になる。zip bq で付けたはずの切り分けメッセージは、呼ぶ場所だけあって
	関数そのものが未定義だった( typeof ガードで黙って何も起きない)ため、ここで実装する。
	台帳に登録されているのは「生きている」はずのコンテキストだけで、破棄・
	forceContextLoss() したものは登録から外す。ロスト時の表示は「何の画面で・いつ・
	その時点で何個のコンテキストがあったか」で、減らす作業の効果を確かめる手段にする。
	--------------------------------------------------------- */
	const webglContextRegistry = new Map();
	const registerWebglContext = (label, key) => {
		if (key) webglContextRegistry.set(key, label);
	};
	const unregisterWebglContext = (key) => {
		webglContextRegistry.delete(key);
	};
	const getWebglContextCount = () => webglContextRegistry.size;
	const getWebglContextLabels = () => [...webglContextRegistry.values()];
	let webglContextLostOverlay = null;
	let webglContextLostShown = false;
	function hideWebglContextLostOverlay() {
		if (webglContextLostOverlay) {
			webglContextLostOverlay.remove();
			webglContextLostOverlay = null;
		}
		webglContextLostShown = false;
	}
	function handleWebglContextLost(screenName) {
		const now = new Date();
		const timeText = now.toLocaleString("ja-JP", { hour12: false });
		const count = webglContextRegistry.size;
		const labels = getWebglContextLabels();
		const detail = `画面「${screenName}」の3D表示が止まりました（WebGLコンテキストロスト） ${timeText} 同時コンテキスト数：${count}${labels.length ? ` (${labels.join("・")})` : ""}`;
		console.error("[WebGL] コンテキストロスト", detail);
		diagnostics.recordError(detail, "webglcontextlost");
		recordWhiteScreenEvent("context-lost", detail, screenName);
		// 複数の画面が連鎖してロストしても、ダイアログは1回だけ出す。
		// 復旧が速い場合はダイアログを出さず、3秒待ってから出す(読み込み直後の
		// 一時的なロストでリロードしても残る形にしない)。
		if (webglContextLostShown) return;
		webglContextLostShown = true;
		setTimeout(() => {
			if (!webglContextLostShown || webglContextLostOverlay) return;
			showWebglContextLostOverlay(screenName, timeText, count, labels);
		}, 3e3);
		return;
	}
	function showWebglContextLostOverlay(screenName, timeText, count, labels) {
		// エラーバウンダリ(main.ts)と同じ作りで、HTMLに依存せず動的に作る。
		const overlay = document.createElement("div");
		overlay.id = "webgl-context-lost-overlay";
		overlay.style.cssText = "position:fixed;inset:0;z-index:999999;background:var(--scrim-strong);display:flex;align-items:center;justify-content:center;";
		overlay.innerHTML = `<div style="background:var(--paper);border:3px solid var(--red);border-radius:14px;padding:24px;max-width:min(88vw,420px);color:var(--ink);text-align:center;font-family:sans-serif;">
      <h2 style="margin:0 0 12px;font-size:1.2em;">3Dの画面が表示できなくなりました</h2>
      <p style="margin:0 0 8px;font-size:.85em;">「${screenName}」の画面の描画が止まりました。<br>リロードすると直ることが多いです。</p>
      <p style="margin:0 0 16px;font-size:.75em;opacity:.75;">時刻：${timeText}<br>同時に使っている3D画面：${count}個${labels.length ? `（${labels.join("・")}）` : ""}</p>
      <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
        <button id="wgl-reload" style="background:var(--green);color:var(--paper);border:none;border-radius:8px;padding:10px 20px;font-size:1em;cursor:pointer;">リロードする</button>
        <button id="wgl-dismiss" style="background:transparent;color:var(--ink);border:1px solid var(--ink);border-radius:8px;padding:10px 20px;font-size:.9em;cursor:pointer;">このまま続ける</button>
        <button id="wgl-export-diagnostics" style="background:transparent;color:var(--ink);border:1px solid var(--ink);border-radius:8px;padding:10px 20px;font-size:.9em;cursor:pointer;">診断ログを書き出す</button>
      </div>
    </div>`;
		document.body.appendChild(overlay);
		webglContextLostOverlay = overlay;
		overlay.querySelector("#wgl-reload")?.addEventListener("click", () => {
			try {
				if (typeof window.saveGame === "function") window.saveGame(false);
			} catch {}
			location.reload();
		});
		overlay.querySelector("#wgl-dismiss")?.addEventListener("click", () => {
			hideWebglContextLostOverlay();
		});
		overlay.querySelector("#wgl-export-diagnostics")?.addEventListener("click", () => {
			downloadWhiteScreenDiagnostics();
		});
	}
	function handleWebglContextRestored() {
		console.info("[WebGL] コンテキストが復旧しました");
		recordWhiteScreenEvent("context-restored");
		hideWebglContextLostOverlay();
	}
	window.gameRuntime = {
		scope,
		cancel,
		disposeObject,
		diagnostics,
		handleWebglContextLost,
		handleWebglContextRestored,
		registerWebglContext,
		unregisterWebglContext,
		getWebglContextCount,
		getWebglContextLabels,
		recordWhiteScreenEvent,
		getWhiteScreenDiagnostics,
		downloadWhiteScreenDiagnostics,
		copyWhiteScreenDiagnostics,
		clearWhiteScreenDiagnostics
	};
	window.beginGameRuntimeScope = (name) => {
		cancel(name);
		return scope(name);
	};
	recordWhiteScreenEvent("session-start");
	const whiteScreenSampleTimer = setInterval(() => recordWhiteScreenEvent("memory-sample"), 3e4);
	whiteScreenSampleTimer?.unref?.();
	document.addEventListener?.("visibilitychange", () => {
		recordWhiteScreenEvent(document.hidden ? "page-hidden" : "page-visible");
	});
	const whiteScreenSceneIds = [
		["battle-overlay", "戦闘"],
		["island-overlay", "島"],
		["stage-select-screen", "ステージ選択"],
		["title-screen", "タイトル"]
	];
	const whiteScreenVisibleScene = () => {
		for (const [id, label] of whiteScreenSceneIds) {
			const el = document.getElementById?.(id);
			if (!el) continue;
			const style = typeof getComputedStyle === "function" ? getComputedStyle(el) : null;
			const visible = el.style.display !== "none" && style?.display !== "none" && style?.visibility !== "hidden" && (id !== "title-screen" || el.classList?.contains("show") || el.style.display === "flex" || el.style.display === "block");
			if (visible) return label;
		}
		return "フィールド";
	};
	let whiteScreenLastScene = whiteScreenVisibleScene();
	if (typeof MutationObserver === "function" && document.body) {
		const observer = new MutationObserver(() => {
			const scene = whiteScreenVisibleScene();
			if (scene !== whiteScreenLastScene) {
				const from = whiteScreenLastScene;
				whiteScreenLastScene = scene;
				recordWhiteScreenEvent("scene-transition", `${from} → ${scene}`, scene);
			}
		});
		whiteScreenSceneIds.forEach(([id]) => {
			const el = document.getElementById?.(id);
			if (el) observer.observe(el, {
				attributes: true,
				attributeFilter: ["style", "class"]
			});
		});
	}
	const whiteScreenStatus = document.getElementById?.("white-screen-diagnostics-status");
	const refreshWhiteScreenStatus = () => {
		if (!whiteScreenStatus) return;
		const summary = getWhiteScreenDiagnostics().summary;
		whiteScreenStatus.textContent = `記録：${summary.eventCount}件／画面遷移 ${summary.sceneTransitionCount}回／context-lost ${summary.contextLostCount}回` + (summary.firstMemoryMB !== null && summary.lastMemoryMB !== null ? `／メモリ ${summary.firstMemoryMB}MB → ${summary.lastMemoryMB}MB（差 ${summary.memoryDeltaMB}MB）` : "／メモリはこの端末では取得できません");
	};
	document.getElementById?.("btn-white-screen-diagnostics-download")?.addEventListener("click", () => {
		if (window.nightmareStagingActive) return;
		recordWhiteScreenEvent("diagnostics-export");
		downloadWhiteScreenDiagnostics();
		refreshWhiteScreenStatus();
	});
	document.getElementById?.("btn-white-screen-diagnostics-copy")?.addEventListener("click", async () => {
		if (window.nightmareStagingActive) return;
		recordWhiteScreenEvent("diagnostics-export");
		const ok = await copyWhiteScreenDiagnostics();
		if (whiteScreenStatus) whiteScreenStatus.textContent = ok ? "診断ログをコピーしました。報告するときに貼り付けてください。" : "コピーできませんでした。「ファイルに書き出す」を使ってください。";
	});
	document.getElementById?.("btn-white-screen-diagnostics-clear")?.addEventListener("click", () => {
		if (window.nightmareStagingActive) return;
		clearWhiteScreenDiagnostics();
		refreshWhiteScreenStatus();
	});
	document.getElementById?.("white-screen-diagnostics-details")?.addEventListener("toggle", refreshWhiteScreenStatus);
	refreshWhiteScreenStatus();
	window.addEventListener("error", (event) => {
		const target = event.target;
		if (target && "src" in target && target.src) {
			diagnostics.recordAssetFailure(target.src);
			console.warn("[runtime] asset load failed", target.src);
			return;
		}
		diagnostics.recordError(event.message || "unknown runtime error", event.filename);
		recordWhiteScreenEvent("runtime-error", event.message || "unknown runtime error");
	}, true);
	window.addEventListener("unhandledrejection", (event) => {
		const reason = event.reason instanceof Error ? event.reason.message : String(event.reason);
		diagnostics.recordError(`Unhandled promise rejection: ${reason}`);
		console.warn("[runtime] unhandled rejection", event.reason);
	});
})();
/**
* 共通の HTML エスケープ (2026/12/04 追加 B-1)。
* 以前は battle-ui.ts の中にしか無く、読み込み順の都合で他ファイルからは
* typeof ガード越しにしか使えなかった。読み込み順の早いこのファイルに
* 共通関数として置き、どのファイルからでも素直に使えるようにする。
* プレイヤーが自由入力した文字列(お絵かき相棒の名前など)や、セーブの
* インポート・対戦相手から届いた名前を innerHTML に差し込む箇所では、
* 必ずこれを通すこと(保存データ自体は書き換えない。直すのは表示側だけ)。
*/
function escapeHtml(s) {
	return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
window.escapeHtml = escapeHtml;
