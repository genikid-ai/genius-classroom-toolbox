/* ==========================================================================
   analytics.js — 前台靜默使用數據收集模組（不顯示任何管理介面、不影響離線教學）
   追蹤項目：
     1. visit     : 進站使用次數（同分頁工作階段不重複計算）
     2. tool_open : 8 大主工具切換比例
     3. math_tab  : 數概念 6 子教具切換比例
     4. action    : 實際課堂互動次數（轉盤、抽座號、分組、集點、計時、投票、骰子、搖鈴、數概念操作）
   ========================================================================== */
(function () {
  const SESSION_KEY = "genius_toolbox_sid_v1";
  const VISIT_KEY = "genius_toolbox_visited_v1";

  function getEndpoint() {
    const cfg = window.GENIUS_ANALYTICS_CONFIG || {};
    return (cfg.endpoint || "").trim();
  }

  function getSessionId() {
    try {
      let sid = sessionStorage.getItem(SESSION_KEY);
      if (!sid) {
        sid = "s_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
        sessionStorage.setItem(SESSION_KEY, sid);
      }
      return sid;
    } catch (_) {
      return "s_" + Date.now().toString(36);
    }
  }

  function getDeviceLabel() {
    const ua = navigator.userAgent || "";
    const sw = window.screen?.width || window.innerWidth || 0;
    const sh = window.screen?.height || window.innerHeight || 0;
    const dpr = window.devicePixelRatio || 1;
    const maxLogical = Math.max(sw, sh);
    const minLogical = Math.min(sw, sh);
    const maxPhysical = Math.round(maxLogical * dpr);
    const touchPoints = navigator.maxTouchPoints || 0;

    const isIPad = /iPad/i.test(ua) || (navigator.platform === "MacIntel" && touchPoints > 1);
    const isIPhone = /iPhone|iPod/i.test(ua);
    const isAndroid = /Android/i.test(ua);
    // Android 大屏若在瀏覽器開啟「電腦版網站」模式，UA 常顯示為 X11; Linux 且具備多點觸控
    const isLinuxTouchBig =
      /Linux/i.test(ua) && !/Windows|Macintosh/i.test(ua) && touchPoints > 0 && maxPhysical >= 1900;

    if (isIPhone || (isAndroid && /Mobile/i.test(ua) && minLogical < 600)) {
      return "手機";
    }
    if ((isAndroid && (maxLogical >= 1200 || maxPhysical >= 1900)) || isLinuxTouchBig) {
      return "互動大屏 (Android)";
    }
    if (isIPad || isAndroid || /Tablet/i.test(ua)) {
      return "平板";
    }
    return "電腦";
  }

  // 防連點洗版節流（部分高頻動作 1.2 秒內只記一次）
  const lastSentMap = {};
  function shouldThrottle(key, ms) {
    if (!ms) return false;
    const now = Date.now();
    if (lastSentMap[key] && now - lastSentMap[key] < ms) return true;
    lastSentMap[key] = now;
    return false;
  }

  function sendEvent(eventType, tool = "", detail = "", throttleMs = 0) {
    const endpoint = getEndpoint();
    if (!endpoint) return;
    if (throttleMs && shouldThrottle(`${eventType}:${tool}:${detail}`, throttleMs)) return;

    const payload = {
      op: "track",
      siteId: (window.GENIUS_ANALYTICS_CONFIG && window.GENIUS_ANALYTICS_CONFIG.siteId) || "genius-classroom-toolbox",
      eventType,
      tool,
      detail,
      sessionId: getSessionId(),
      device: getDeviceLabel(),
      screen: `${window.screen?.width || 0}x${window.screen?.height || 0}`,
      ts: new Date().toISOString()
    };

    try {
      fetch(endpoint, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
        keepalive: true
      }).catch(() => {});
    } catch (_) {}
  }

  function bindAutoTracking() {
    // 1. 進站紀錄（同一工作階段只記一次，避免誤按 F5 重複灌水）
    try {
      if (!sessionStorage.getItem(VISIT_KEY)) {
        sessionStorage.setItem(VISIT_KEY, "1");
        sendEvent("visit", "home", "enter");
      }
    } catch (_) {
      sendEvent("visit", "home", "enter");
    }

    // 2. 8 大主工具切換
    if (window.Toolbox && typeof window.Toolbox.on === "function") {
      window.Toolbox.on("toolChange", (toolId) => {
        if (toolId && toolId !== "home") {
          sendEvent("tool_open", toolId, "");
        }
      });
    }

    // 3. 數概念 6 子教具切換
    document.querySelectorAll("[data-math-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        sendEvent("math_tab", "math", btn.dataset.mathTab || "");
      });
    });

    // 4. 實際課堂互動動作（透過靜默事件監聽，不干擾原有工具運作）
    const clickBindings = [
      ["btn-spin", "spinner", "spinner_spin", 1500],
      ["btn-spin-center", "spinner", "spinner_spin", 1500],
      ["btn-seat-draw", "seat", "seat_draw", 1000],
      ["btn-group-shuffle", "group", "group_shuffle", 800],
      ["btn-jar-add1", "stars", "stars_add", 600],
      ["btn-jar-add5", "stars", "stars_add", 600],
      ["btn-timer-toggle", "timer", "timer_toggle", 1200],
      ["btn-vote-crown", "vote", "vote_reveal", 1000],
      ["btn-dice-roll", "dice", "dice_roll", 800],
      ["btn-attention", "attention", "attention_bell", 1200],
      ["btn-clock-next-quiz", "math", "math_clock_use", 800],
      ["btn-clock-rand", "math", "math_clock_use", 800],
      ["btn-split-random", "math", "math_split_use", 800],
      ["btn-pattern-next", "math", "math_pattern_use", 800],
      ["btn-coin-check", "math", "math_coins_use", 800],
      ["btn-tf-random", "math", "math_tenframe_use", 800],
      ["btn-cmp-next", "math", "math_compare_use", 800]
    ];

    clickBindings.forEach(([id, tool, action, throttleMs]) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener("click", () => sendEvent("action", tool, action, throttleMs));
      }
    });

    // 動態產生的按鈕使用委派監聽（分組集點加星、投票＋1、骰子直點、數概念互動）
    document.addEventListener("click", (e) => {
      const target = e.target;
      if (!target || !target.closest) return;

      if (target.closest("[data-team-add]")) {
        sendEvent("action", "stars", "stars_add", 600);
      } else if (target.closest("[data-vote-add]")) {
        sendEvent("action", "vote", "vote_cast", 500);
      } else if (target.closest(".big-die")) {
        sendEvent("action", "dice", "dice_roll", 800);
      } else if (target.closest(".math-choice-btn")) {
        sendEvent("action", "math", "math_clock_use", 800);
      } else if (target.closest(".pattern-choice-btn")) {
        sendEvent("action", "math", "math_pattern_use", 800);
      } else if (target.closest("[data-add-coin]")) {
        sendEvent("action", "math", "math_coins_use", 1200);
      } else if (target.closest(".tenframe-cell")) {
        sendEvent("action", "math", "math_tenframe_use", 1200);
      } else if (target.closest("[data-cmp-op]")) {
        sendEvent("action", "math", "math_compare_use", 800);
      } else if (target.closest("#btn-split-l-plus, #btn-split-r-plus")) {
        sendEvent("action", "math", "math_split_use", 1200);
      }
    });
  }

  window.GeniusAnalytics = {
    track: sendEvent
  };

  document.addEventListener("DOMContentLoaded", bindAutoTracking);
})();
