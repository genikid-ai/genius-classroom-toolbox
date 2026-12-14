/* ==========================================================================
   admin.js — GENIUS教室工具箱・統計管理後台（後端密碼驗證、視覺化圖表與匯出）
   ========================================================================== */
(function () {
  const TOOL_META = {
    spinner: { label: "🎡 幸運轉盤", color: "#FF6B6B" },
    seat: { label: "🎟️ 抽座號", color: "#FFB830" },
    group: { label: "🧩 快樂分組", color: "#2EC4B6" },
    stars: { label: "⭐ 星星集點", color: "#F5B700" },
    timer: { label: "⏱️ 視覺計時器", color: "#4EA8DE" },
    vote: { label: "📊 快樂投票", color: "#8B6FF0" },
    math: { label: "🔢 數概念教具", color: "#4CC36A" },
    dice: { label: "🎲 趣味大骰子", color: "#FF8C5A" }
  };

  const MATH_META = {
    clock: { label: "🕐 認識時鐘", color: "#FF8C5A" },
    split: { label: "🧺 分合與加減", color: "#2EC4B6" },
    pattern: { label: "🧩 規律排序", color: "#8B6FF0" },
    coins: { label: "🪙 硬幣", color: "#F5B700" },
    tenframe: { label: "🔟 十格陣", color: "#4EA8DE" },
    compare: { label: "⚖️ 比大小", color: "#FF6B6B" }
  };

  const ACTION_META = {
    spinner_spin: "🎡 轉動轉盤",
    seat_draw: "🎟️ 抽出座號",
    group_shuffle: "🧩 隨機分組",
    stars_add: "⭐ 集點加星",
    timer_toggle: "⏱️ 啟動／暫停計時",
    vote_cast: "📊 投票點選",
    vote_reveal: "👑 揭曉投票結果",
    dice_roll: "🎲 擲出大骰子",
    attention_bell: "🔔 搖鈴專注提醒",
    math_clock_use: "🕐 時鐘教學／答題",
    math_split_use: "🧺 分合加減操作",
    math_pattern_use: "🧩 規律排序作答",
    math_coins_use: "🪙 硬幣湊錢／結帳",
    math_tenframe_use: "🔟 十格陣點數",
    math_compare_use: "⚖️ 比大小作答"
  };

  const EVENT_TYPE_LABEL = {
    visit: "進站",
    tool_open: "切換工具",
    math_tab: "數概念教具",
    action: "課堂互動"
  };

  const PWD_SESSION_KEY = "genius_admin_pwd_session_v1";
  let currentPassword = "";
  let isDemoMode = false;
  let lastData = null;

  const loginView = document.getElementById("login-view");
  const dashView = document.getElementById("dashboard-view");
  const configWarn = document.getElementById("config-warning");
  const loginError = document.getElementById("login-error");
  const pwdInput = document.getElementById("input-admin-pwd");
  const btnLogin = document.getElementById("btn-login-submit");
  const startInp = document.getElementById("input-start-date");
  const endInp = document.getElementById("input-end-date");
  const sourceBadge = document.getElementById("data-source-badge");

  function getEndpoint() {
    return ((window.GENIUS_ANALYTICS_CONFIG && window.GENIUS_ANALYTICS_CONFIG.endpoint) || "").trim();
  }

  function formatDateYMD(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const d = String(dateObj.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function escapeHtml(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  /* ==================== 示範資料產生器（未設定 GAS 時預覽用） ==================== */
  function buildDemoData() {
    const today = new Date();
    const daily = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      daily.push({
        date: formatDateYMD(d),
        visits: 18 + ((i * 7) % 15),
        toolOpens: 45 + ((i * 11) % 30),
        actions: 92 + ((i * 19) % 55)
      });
    }
    return {
      ok: true,
      generatedAt: formatDateYMD(today) + " 示範資料",
      summary: { totalVisits: 164, totalToolOpens: 412, totalActions: 836, uniqueSessions: 148 },
      tools: { spinner: 86, seat: 74, group: 58, stars: 64, timer: 52, vote: 26, math: 34, dice: 18 },
      mathTabs: { clock: 22, split: 18, pattern: 14, coins: 16, tenframe: 12, compare: 10 },
      actions: {
        stars_add: 218,
        spinner_spin: 134,
        seat_draw: 118,
        dice_roll: 84,
        timer_toggle: 62,
        vote_cast: 58,
        attention_bell: 49,
        group_shuffle: 36,
        math_coins_use: 28,
        math_clock_use: 25,
        math_split_use: 24
      },
      devices: { "互動大屏/高解析螢幕": 112, "電腦螢幕": 41, "平板": 11 },
      daily,
      recent: [
        { date: formatDateYMD(today), time: "10:25:14", eventType: "action", tool: "stars", detail: "stars_add", device: "互動大屏/高解析螢幕" },
        { date: formatDateYMD(today), time: "10:22:08", eventType: "math_tab", tool: "math", detail: "coins", device: "互動大屏/高解析螢幕" },
        { date: formatDateYMD(today), time: "10:18:45", eventType: "action", tool: "spinner", detail: "spinner_spin", device: "互動大屏/高解析螢幕" },
        { date: formatDateYMD(today), time: "09:50:12", eventType: "tool_open", tool: "group", detail: "", device: "電腦螢幕" },
        { date: formatDateYMD(today), time: "09:30:02", eventType: "visit", tool: "home", detail: "enter", device: "互動大屏/高解析螢幕" }
      ]
    };
  }

  /* ==================== 後端 API 呼叫 ==================== */
  async function callBackend(payload) {
    const endpoint = getEndpoint();
    if (!endpoint) throw new Error("尚未於 analytics-config.js 設定 Google Apps Script 網址");
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
    const json = await res.json();
    if (!json || !json.ok) {
      throw new Error((json && json.error) || "後端回應失敗");
    }
    return json;
  }

  async function loadDashboard() {
    if (isDemoMode) {
      lastData = buildDemoData();
      sourceBadge.textContent = "🧪 示範資料預覽模式（尚未連接試算表）";
      renderDashboard(lastData);
      return;
    }

    const btnRef = document.getElementById("btn-refresh");
    btnRef.disabled = true;
    btnRef.textContent = "⏳ 讀取中...";
    try {
      const data = await callBackend({
        op: "stats",
        password: currentPassword,
        startDate: startInp.value || "",
        endDate: endInp.value || ""
      });
      lastData = data;
      sourceBadge.textContent = "🟢 已連線至 Google 試算表";
      renderDashboard(data);
    } catch (err) {
      alert("讀取統計資料失敗：" + err.message);
    } finally {
      btnRef.disabled = false;
      btnRef.textContent = "🔄 重新整理";
    }
  }

  /* ==================== 圖表渲染 ==================== */
  function renderDonut(container, entries, total) {
    if (total <= 0) {
      container.innerHTML = `<div class="empty-state">尚無資料</div>`;
      return;
    }
    const r = 64;
    const cx = 86;
    const cy = 86;
    const C = 2 * Math.PI * r;
    let offset = 0;
    let circles = "";
    entries.forEach((item) => {
      if (item.count <= 0) return;
      const frac = item.count / total;
      const dash = frac * C;
      circles += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${item.color}" stroke-width="24"
        stroke-dasharray="${dash.toFixed(2)} ${(C - dash).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" />`;
      offset += dash;
    });

    container.innerHTML = `
      <svg width="172" height="172" viewBox="0 0 172 172">
        <g transform="rotate(-90 ${cx} ${cy})">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#F4ECE1" stroke-width="24" />
          ${circles}
        </g>
        <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="24" font-weight="900" fill="#3B2B1E">${total}</text>
        <text x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="12" font-weight="800" fill="#755C48">總切換次數</text>
      </svg>
    `;
  }

  function renderBarList(container, entries, total) {
    if (!entries.length || total <= 0) {
      container.innerHTML = `<div class="empty-state">此區間尚無使用紀錄</div>`;
      return;
    }
    const maxVal = Math.max(1, ...entries.map((e) => e.count));
    container.innerHTML = entries
      .map((e) => {
        const sharePct = Math.round((e.count / total) * 100);
        const widthPct = Math.max(3, Math.round((e.count / maxVal) * 100));
        return `
          <div class="bar-row">
            <div class="bar-row-head">
              <span>${escapeHtml(e.label)}</span>
              <span class="bar-row-val">${e.count} 次（${sharePct}%）</span>
            </div>
            <div class="bar-track">
              <div class="bar-fill" style="width:${widthPct}%;background:${e.color}"></div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function renderDailyTrend(container, daily) {
    if (!daily || daily.length === 0) {
      container.innerHTML = `<div class="empty-state">此區間尚無每日趨勢資料</div>`;
      return;
    }
    const recentDays = daily.slice(-14);
    const W = 540;
    const H = 220;
    const padL = 34;
    const padB = 34;
    const padT = 18;
    const plotW = W - padL - 12;
    const plotH = H - padT - padB;
    const maxVal = Math.max(5, ...recentDays.map((d) => Math.max(d.visits, d.actions)));
    const slotW = plotW / recentDays.length;
    const barW = Math.max(6, Math.min(18, slotW * 0.34));

    let barsSvg = "";
    recentDays.forEach((d, idx) => {
      const cx = padL + idx * slotW + slotW / 2;
      const hV = (d.visits / maxVal) * plotH;
      const hA = (d.actions / maxVal) * plotH;
      const yV = padT + plotH - hV;
      const yA = padT + plotH - hA;
      const shortD = d.date.slice(5);
      barsSvg += `
        <g>
          <rect x="${(cx - barW - 2).toFixed(1)}" y="${yV.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(2, hV).toFixed(1)}" rx="4" fill="#FF6B6B">
            <title>${d.date} 進站：${d.visits} 次</title>
          </rect>
          <rect x="${(cx + 2).toFixed(1)}" y="${yA.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(2, hA).toFixed(1)}" rx="4" fill="#4EA8DE">
            <title>${d.date} 課堂互動：${d.actions} 次</title>
          </rect>
          <text x="${cx.toFixed(1)}" y="${H - 12}" text-anchor="middle" font-size="11" font-weight="700" fill="#755C48">${shortD}</text>
        </g>
      `;
    });

    container.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;max-height:230px;">
        <line x1="${padL}" y1="${padT + plotH}" x2="${W - 8}" y2="${padT + plotH}" stroke="#E5D4BD" stroke-width="2" />
        <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="#E5D4BD" stroke-width="2" />
        <text x="${padL - 6}" y="${padT + 8}" text-anchor="end" font-size="11" font-weight="700" fill="#755C48">${maxVal}</text>
        <text x="${padL - 6}" y="${padT + plotH}" text-anchor="end" font-size="11" font-weight="700" fill="#755C48">0</text>
        ${barsSvg}
      </svg>
    `;
  }

  function renderDashboard(data) {
    document.getElementById("last-updated-text").textContent = `更新時間：${data.generatedAt || "--"}`;

    const s = data.summary || {};
    document.getElementById("kpi-visits").textContent = (s.totalVisits || 0).toLocaleString();
    document.getElementById("kpi-sessions").textContent = `獨立工作階段：${(s.uniqueSessions || 0).toLocaleString()}`;
    document.getElementById("kpi-tool-opens").textContent = (s.totalToolOpens || 0).toLocaleString();
    document.getElementById("kpi-actions").textContent = (s.totalActions || 0).toLocaleString();

    // 8 大主工具
    const toolEntries = Object.keys(TOOL_META)
      .map((k) => ({ key: k, label: TOOL_META[k].label, color: TOOL_META[k].color, count: (data.tools && data.tools[k]) || 0 }))
      .sort((a, b) => b.count - a.count);
    const toolTotal = toolEntries.reduce((sum, e) => sum + e.count, 0);
    document.getElementById("tools-total-pill").textContent = `共 ${toolTotal} 次`;

    if (toolTotal > 0 && toolEntries[0].count > 0) {
      document.getElementById("kpi-top-tool").textContent = toolEntries[0].label;
      document.getElementById("kpi-top-tool-share").textContent = `佔比 ${Math.round((toolEntries[0].count / toolTotal) * 100)}%（${toolEntries[0].count} 次）`;
    } else {
      document.getElementById("kpi-top-tool").textContent = "尚無資料";
      document.getElementById("kpi-top-tool-share").textContent = "佔比 0%";
    }

    renderDonut(document.getElementById("tools-donut-wrap"), toolEntries, toolTotal);
    renderBarList(document.getElementById("tools-bar-list"), toolEntries, toolTotal);

    // 數概念 6 子教具
    const mathEntries = Object.keys(MATH_META)
      .map((k) => ({ key: k, label: MATH_META[k].label, color: MATH_META[k].color, count: (data.mathTabs && data.mathTabs[k]) || 0 }))
      .sort((a, b) => b.count - a.count);
    const mathTotal = mathEntries.reduce((sum, e) => sum + e.count, 0);
    document.getElementById("math-total-pill").textContent = `共 ${mathTotal} 次`;
    renderBarList(document.getElementById("math-bar-list"), mathEntries, mathTotal);

    // 每日趨勢
    renderDailyTrend(document.getElementById("daily-trend-wrap"), data.daily || []);

    // 實際互動排行
    const palette = ["#FF6B6B", "#FFB830", "#2EC4B6", "#4EA8DE", "#8B6FF0", "#FF8C5A", "#4CC36A"];
    const actionEntries = Object.keys(data.actions || {})
      .map((k, idx) => ({
        key: k,
        label: ACTION_META[k] || k,
        color: palette[idx % palette.length],
        count: data.actions[k] || 0
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
    const actionTotal = Object.values(data.actions || {}).reduce((a, b) => a + b, 0);
    document.getElementById("actions-total-pill").textContent = `共 ${actionTotal} 次`;
    renderBarList(document.getElementById("actions-bar-list"), actionEntries, actionTotal);

    // 裝置分佈
    const devWrap = document.getElementById("device-pills");
    const devKeys = Object.keys(data.devices || {});
    devWrap.innerHTML = devKeys.length
      ? devKeys.map((k) => `<span class="dev-pill">${escapeHtml(k)}：${data.devices[k]} 次</span>`).join("")
      : `<span class="dev-pill">尚無裝置資料</span>`;

    // 最近明細
    const tbody = document.getElementById("recent-log-tbody");
    const recent = data.recent || [];
    if (!recent.length) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:#8E755F;">此期間尚無使用紀錄</td></tr>`;
    } else {
      tbody.innerHTML = recent
        .map((r) => {
          const typeLabel = EVENT_TYPE_LABEL[r.eventType] || r.eventType;
          let itemLabel = r.tool;
          if (r.eventType === "visit") itemLabel = "進入首頁";
          else if (r.eventType === "tool_open") itemLabel = (TOOL_META[r.tool] && TOOL_META[r.tool].label) || r.tool;
          else if (r.eventType === "math_tab") itemLabel = (MATH_META[r.detail] && MATH_META[r.detail].label) || r.detail;
          else if (r.eventType === "action") itemLabel = ACTION_META[r.detail] || r.detail || r.tool;
          return `
            <tr>
              <td>${escapeHtml(r.date)}</td>
              <td>${escapeHtml(r.time)}</td>
              <td><span class="evt-badge evt-${escapeHtml(r.eventType)}">${escapeHtml(typeLabel)}</span></td>
              <td>${escapeHtml(itemLabel)}</td>
              <td>${escapeHtml(r.device)}</td>
            </tr>
          `;
        })
        .join("");
    }
  }

  function exportCSV() {
    if (!lastData) return;
    const rows = [["類別", "項目名稱", "次數"]];
    rows.push(["總覽", "總進站次數", lastData.summary?.totalVisits || 0]);
    rows.push(["總覽", "8大工具總開啟次數", lastData.summary?.totalToolOpens || 0]);
    rows.push(["總覽", "課堂總互動次數", lastData.summary?.totalActions || 0]);
    Object.keys(TOOL_META).forEach((k) => rows.push(["8大工具", TOOL_META[k].label, (lastData.tools && lastData.tools[k]) || 0]));
    Object.keys(MATH_META).forEach((k) => rows.push(["數概念教具", MATH_META[k].label, (lastData.mathTabs && lastData.mathTabs[k]) || 0]));
    Object.keys(lastData.actions || {}).forEach((k) => rows.push(["實際互動", ACTION_META[k] || k, lastData.actions[k] || 0]));

    const csv = "\uFEFF" + rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `GENIUS教室工具箱統計_${formatDateYMD(new Date())}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function enterDashboard() {
    loginView.style.display = "none";
    dashView.style.display = "block";
    loadDashboard();
  }

  function initAdmin() {
    if (!getEndpoint()) {
      configWarn.style.display = "block";
    }

    // 嘗試沿用本次工作階段登入狀態
    try {
      const savedPwd = sessionStorage.getItem(PWD_SESSION_KEY);
      if (savedPwd && getEndpoint()) {
        currentPassword = savedPwd;
        enterDashboard();
      }
    } catch (_) {}

    document.getElementById("login-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      loginError.textContent = "";
      const pwd = pwdInput.value.trim();
      if (!pwd) return;
      if (!getEndpoint()) {
        loginError.textContent = "請先於 analytics-config.js 填入 Google Apps Script 網址，或按下方預覽示範模式。";
        return;
      }

      btnLogin.disabled = true;
      btnLogin.textContent = "⏳ 驗證密碼中...";
      try {
        await callBackend({ op: "verify", password: pwd });
        currentPassword = pwd;
        isDemoMode = false;
        try { sessionStorage.setItem(PWD_SESSION_KEY, pwd); } catch (_) {}
        enterDashboard();
      } catch (err) {
        loginError.textContent = err.message || "密碼驗證失敗";
      } finally {
        btnLogin.disabled = false;
        btnLogin.textContent = "🔐 驗證並進入後台";
      }
    });

    document.getElementById("btn-demo-mode").addEventListener("click", () => {
      isDemoMode = true;
      enterDashboard();
    });

    document.getElementById("btn-logout").addEventListener("click", () => {
      currentPassword = "";
      isDemoMode = false;
      try { sessionStorage.removeItem(PWD_SESSION_KEY); } catch (_) {}
      pwdInput.value = "";
      dashView.style.display = "none";
      loginView.style.display = "flex";
    });

    document.getElementById("btn-refresh").addEventListener("click", loadDashboard);
    document.getElementById("btn-export-csv").addEventListener("click", exportCSV);

    document.querySelectorAll("#date-preset-btns .chip-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#date-preset-btns .chip-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const r = btn.dataset.range;
        const now = new Date();
        if (r === "all") {
          startInp.value = "";
          endInp.value = "";
        } else if (r === "today") {
          const t = formatDateYMD(now);
          startInp.value = t;
          endInp.value = t;
        } else if (r === "7d") {
          const s = new Date(now);
          s.setDate(s.getDate() - 6);
          startInp.value = formatDateYMD(s);
          endInp.value = formatDateYMD(now);
        } else if (r === "30d") {
          const s = new Date(now);
          s.setDate(s.getDate() - 29);
          startInp.value = formatDateYMD(s);
          endInp.value = formatDateYMD(now);
        }
        loadDashboard();
      });
    });

    document.getElementById("btn-apply-date").addEventListener("click", () => {
      document.querySelectorAll("#date-preset-btns .chip-btn").forEach((b) => b.classList.remove("active"));
      loadDashboard();
    });
  }

  document.addEventListener("DOMContentLoaded", initAdmin);
})();
