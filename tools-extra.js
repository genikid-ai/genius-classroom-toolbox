/* ==========================================================================
   tools-extra.js — 快樂投票（精簡純文字心情預設）、星星集點板、趣味大骰子
   ========================================================================== */
(function () {
  /* ========================================================================
     工具 5：快樂投票 (移除主題與圖示、預設隱藏票數、預設心情四項)
     ======================================================================== */
  function initVoting() {
    const BAR_COLORS = ["#FF6B6B", "#FFB830", "#2EC4B6", "#4EA8DE", "#8B6FF0", "#FF8C5A"];
    const DEFAULT_MOOD_OPTIONS = [
      { title: "超級開心", votes: 0 },
      { title: "平靜舒服", votes: 0 },
      { title: "有點想睡", votes: 0 },
      { title: "想要抱抱", votes: 0 }
    ];

    const st = window.Toolbox.state;
    if (!Array.isArray(st.voteOptions) || st.voteOptions.length < 2) {
      st.voteOptions = DEFAULT_MOOD_OPTIONS.map((o) => ({ ...o }));
      window.Toolbox.saveState();
    }

    let blindMode = true; // 預設先隱藏票數
    let crowned = false;
    let draftOptions = [];

    const boardEl = document.getElementById("vote-board");
    const totalEl = document.getElementById("vote-total-text");
    const btnBlind = document.getElementById("btn-vote-blind");

    function syncBlindButton() {
      btnBlind.classList.toggle("active-toggle", blindMode);
      btnBlind.textContent = blindMode ? "👁️ 顯示票數" : "👁️ 隱藏票數";
    }

    function renderBoard() {
      const options = st.voteOptions;
      const total = options.reduce((sum, o) => sum + (o.votes || 0), 0);
      const maxVotes = Math.max(0, ...options.map((o) => o.votes || 0));
      totalEl.textContent = blindMode ? `總投票數：${total} 票（票數隱藏中）` : `總投票數：${total} 票`;

      boardEl.innerHTML = "";
      options.forEach((opt, idx) => {
        const color = BAR_COLORS[idx % BAR_COLORS.length];
        const votes = opt.votes || 0;
        const pct = total > 0 ? Math.round((votes / total) * 100) : 0;
        const barHeight = blindMode ? 12 : maxVotes > 0 ? Math.max(10, Math.round((votes / maxVotes) * 100)) : 8;
        const isWinner = crowned && !blindMode && maxVotes > 0 && votes === maxVotes;

        const card = document.createElement("div");
        card.className = `vote-card ${isWinner ? "is-winner" : ""}`;
        card.innerHTML = `
          ${isWinner ? '<div class="vote-crown">👑</div>' : ""}
          <div class="vote-bar-area">
            <div class="vote-num-badge">
              ${blindMode ? "？" : votes}
              ${!blindMode ? `<span class="vote-pct">${pct}%</span>` : ""}
            </div>
            <div class="vote-bar-track">
              <div class="vote-bar-fill" style="height:${barHeight}%;background:${blindMode ? "#D6C9B8" : color}"></div>
            </div>
          </div>
          <div class="vote-label-area">
            <div class="vote-opt-title vote-opt-title-lg">${window.Toolbox.escapeHtml(opt.title)}</div>
          </div>
          <div class="vote-tap-row">
            <button class="vote-plus-btn" style="background:${color}" data-vote-add="${idx}" type="button">＋1 票</button>
            <button class="vote-minus-btn" data-vote-sub="${idx}" type="button" title="減一票">－</button>
          </div>
        `;
        boardEl.appendChild(card);
      });

      boardEl.querySelectorAll("[data-vote-add]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          const i = Number(e.currentTarget.dataset.voteAdd);
          st.voteOptions[i].votes = (st.voteOptions[i].votes || 0) + 1;
          crowned = false;
          window.Toolbox.saveState();
          window.SoundFX.vote();
          renderBoard();
        });
      });

      boardEl.querySelectorAll("[data-vote-sub]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          const i = Number(e.currentTarget.dataset.voteSub);
          if ((st.voteOptions[i].votes || 0) > 0) {
            st.voteOptions[i].votes--;
            crowned = false;
            window.Toolbox.saveState();
            window.SoundFX.click();
            renderBoard();
          }
        });
      });
    }

    btnBlind.addEventListener("click", () => {
      blindMode = !blindMode;
      syncBlindButton();
      window.SoundFX.click();
      renderBoard();
    });

    document.getElementById("btn-vote-crown").addEventListener("click", () => {
      const options = st.voteOptions;
      const total = options.reduce((sum, o) => sum + (o.votes || 0), 0);
      if (total === 0) {
        window.Toolbox.showToast("還沒有小朋友投票喔！");
        return;
      }
      blindMode = false;
      syncBlindButton();
      crowned = true;
      renderBoard();

      const maxVotes = Math.max(...options.map((o) => o.votes || 0));
      const winners = options.filter((o) => (o.votes || 0) === maxVotes);
      const winText = winners.map((w) => w.title).join(" & ");
      window.Toolbox.showCelebrate("👑 最高票揭曉！", winText, `獲得 ${maxVotes} 票！大家拍拍手 👏`);
    });

    document.getElementById("btn-vote-reset").addEventListener("click", () => {
      st.voteOptions.forEach((o) => (o.votes = 0));
      crowned = false;
      window.Toolbox.saveState();
      window.SoundFX.click();
      renderBoard();
      window.Toolbox.showToast("票數已歸零");
    });

    function renderEditModal() {
      const list = document.getElementById("vote-edit-list");
      list.innerHTML = "";
      draftOptions.forEach((opt, idx) => {
        const row = document.createElement("div");
        row.className = "vote-edit-row";
        row.innerHTML = `
          <span class="roster-num-tag">${idx + 1}</span>
          <input class="text-input" type="text" maxlength="16" value="${window.Toolbox.escapeHtml(opt.title)}" data-tidx="${idx}" placeholder="輸入選項文字" />
          <button class="wheel-item-del" type="button" data-didx="${idx}" ${draftOptions.length <= 2 ? "disabled" : ""}>✕</button>
        `;
        list.appendChild(row);
      });

      list.querySelectorAll("[data-tidx]").forEach((inp) => {
        inp.addEventListener("input", (e) => {
          draftOptions[Number(e.target.dataset.tidx)].title = e.target.value;
        });
      });
      list.querySelectorAll("[data-didx]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          if (draftOptions.length <= 2) return;
          draftOptions.splice(Number(e.currentTarget.dataset.didx), 1);
          window.SoundFX.click();
          renderEditModal();
        });
      });
    }

    document.getElementById("btn-vote-edit").addEventListener("click", () => {
      draftOptions = st.voteOptions.map((o) => ({ title: o.title, votes: o.votes || 0 }));
      renderEditModal();
      window.Toolbox.openModal("modal-vote-edit");
    });

    document.getElementById("btn-vote-add-opt").addEventListener("click", () => {
      if (draftOptions.length >= 6) {
        window.Toolbox.showToast("最多可設定 6 個投票選項喔");
        return;
      }
      draftOptions.push({ title: `選項 ${draftOptions.length + 1}`, votes: 0 });
      window.SoundFX.click();
      renderEditModal();
    });

    document.getElementById("btn-vote-save-edit").addEventListener("click", () => {
      st.voteOptions = draftOptions.map((o, idx) => ({
        title: o.title.trim() || `選項 ${idx + 1}`,
        votes: o.votes || 0
      }));
      crowned = false;
      window.Toolbox.saveState();
      window.Toolbox.closeModal("modal-vote-edit");
      window.SoundFX.pop();
      renderBoard();
    });

    syncBlindButton();
    renderBoard();
  }

  /* ========================================================================
     工具 7：星星集點板 (預設先顯示分組集點、放大圖示與醒目王冠)
     ======================================================================== */
  function initStarRewards() {
    const FALLBACK_TEAMS = [
      { name: "小熊組", icon: "🐻", bg: "#FFF2E2", border: "#F4B36C", titleColor: "#A65300", btn: "btn-amber", members: [] },
      { name: "小兔組", icon: "🐰", bg: "#FFF0F4", border: "#F7A1B8", titleColor: "#B3365B", btn: "btn-coral", members: [] },
      { name: "小貓組", icon: "🐱", bg: "#EDFBF2", border: "#7FD89E", titleColor: "#1E8245", btn: "btn-mint", members: [] },
      { name: "小狗組", icon: "🐶", bg: "#EAF8FF", border: "#84C5F4", titleColor: "#1D6DA8", btn: "btn-sky", members: [] }
    ];

    const st = window.Toolbox.state;
    if (typeof st.jarStars !== "number") st.jarStars = 5;
    if (typeof st.jarGoal !== "number") st.jarGoal = 20;
    if (!Array.isArray(st.teamScores) || st.teamScores.length < 8) {
      st.teamScores = [0, 0, 0, 0, 0, 0, 0, 0];
    }

    const jarFill = document.getElementById("jar-fill-level");
    const jarField = document.getElementById("jar-stars-field");
    const jarCurrent = document.getElementById("jar-current-num");
    const jarGoalNum = document.getElementById("jar-goal-num");
    const jarBar = document.getElementById("jar-progress-bar");
    const jarEncourage = document.getElementById("jar-encourage");
    const teamGrid = document.getElementById("team-score-grid");
    const syncBadge = document.getElementById("stars-sync-badge");

    const tabJar = document.getElementById("btn-stars-tab-jar");
    const tabTeams = document.getElementById("btn-stars-tab-teams");
    const subJar = document.getElementById("subview-jar");
    const subTeams = document.getElementById("subview-teams");
    const ctrlJar = document.getElementById("stars-jar-controls");
    const ctrlTeams = document.getElementById("stars-team-controls");

    function showJarTab() {
      tabJar.classList.add("active");
      tabTeams.classList.remove("active");
      subJar.classList.add("active");
      subTeams.classList.remove("active");
      ctrlJar.style.display = "flex";
      ctrlTeams.style.display = "none";
    }

    function showTeamsTab() {
      tabTeams.classList.add("active");
      tabJar.classList.remove("active");
      subTeams.classList.add("active");
      subJar.classList.remove("active");
      ctrlTeams.style.display = "flex";
      ctrlJar.style.display = "none";
      renderTeamScores();
    }

    function renderJar() {
      const pct = Math.min(100, Math.round((st.jarStars / st.jarGoal) * 100));
      jarCurrent.textContent = st.jarStars;
      jarGoalNum.textContent = st.jarGoal;
      jarFill.style.height = `${pct}%`;
      jarBar.style.width = `${pct}%`;

      const visualCount = Math.min(36, st.jarStars);
      jarField.innerHTML = "";
      for (let i = 0; i < visualCount; i++) {
        const sp = document.createElement("span");
        sp.className = "jar-star-item";
        sp.textContent = i % 5 === 4 ? "🌟" : "⭐";
        jarField.appendChild(sp);
      }

      if (st.jarStars >= st.jarGoal) {
        jarEncourage.textContent = "🎉 許願罐集滿囉！全班超厲害！";
      } else if (pct >= 70) {
        jarEncourage.textContent = `只差 ${st.jarGoal - st.jarStars} 顆就集滿囉，加油加油！`;
      } else if (st.jarStars > 0) {
        jarEncourage.textContent = "好棒的表現，繼續收集閃亮星星吧！";
      } else {
        jarEncourage.textContent = "全班一起收集閃亮亮的星星吧！";
      }

      document.querySelectorAll("[data-jar-goal]").forEach((btn) => {
        btn.classList.toggle("active", Number(btn.dataset.jarGoal) === st.jarGoal);
      });
    }

    function addJarStars(delta) {
      const prev = st.jarStars;
      st.jarStars = Math.max(0, Math.min(99, st.jarStars + delta));
      window.Toolbox.saveState();
      renderJar();

      if (delta > 0) {
        window.SoundFX.star();
        if (prev < st.jarGoal && st.jarStars >= st.jarGoal) {
          window.Toolbox.showCelebrate("🌟 星星許願罐集滿啦！", `${st.jarGoal} 顆星星達成！`, "全班小朋友都超棒，可以獲得神秘大獎勵喔！🎉");
        }
      } else {
        window.SoundFX.click();
      }
    }

    function renderTeamScores() {
      const linkedGroups =
        Array.isArray(st.activeGroups) && st.activeGroups.length > 0
          ? st.activeGroups
          : FALLBACK_TEAMS;

      const count = linkedGroups.length;
      const activeScores = linkedGroups.map((_, i) => st.teamScores[i] || 0);
      const maxScore = Math.max(0, ...activeScores);

      if (syncBadge) {
        syncBadge.textContent = `🔗 已連動「快樂分組」共 ${count} 組`;
      }

      const cols = count <= 4 ? count : count <= 6 ? 3 : 4;
      teamGrid.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
      teamGrid.classList.toggle("is-multi-row", count > 4);
      teamGrid.innerHTML = "";

      linkedGroups.forEach((grp, i) => {
        const pts = st.teamScores[i] || 0;
        const isLead = maxScore > 0 && pts === maxScore;
        const starsStr = pts > 0 ? "⭐".repeat(Math.min(12, pts)) + (pts > 12 ? ` +${pts - 12}` : "") : "準備出發！";

        const members = grp.members || [];
        const memberSummary =
          members.length > 0
            ? members
                .slice(0, 4)
                .map((m) => (m.name ? m.name : window.Toolbox.formatSeatNum(m.id) + "號"))
                .join("、") + (members.length > 4 ? ` 等${members.length}人` : ` (${members.length}人)`)
            : "尚未分配成員";

        const card = document.createElement("div");
        card.className = `team-score-card ${isLead ? "is-leading" : ""}`;
        card.style.background = grp.bg || "#FFF8EC";
        card.style.borderColor = isLead ? "#F5B700" : grp.border || "#EBDAC3";
        card.innerHTML = `
          ${isLead ? '<div class="team-crown" aria-label="領先王冠">👑</div>' : ""}
          <div class="team-mascot-big">${grp.icon || "⭐"}</div>
          <div class="team-name-big" style="color:${grp.titleColor || "var(--ink)"}">${window.Toolbox.escapeHtml(grp.name)}</div>
          <div class="team-members-preview" title="${window.Toolbox.escapeHtml(memberSummary)}">${window.Toolbox.escapeHtml(memberSummary)}</div>
          <div class="team-pts-big">${pts}</div>
          <div class="team-stars-visual">${starsStr}</div>
          <div class="team-btn-row">
            <button class="btn-primary ${grp.btn || "btn-amber"}" data-team-add="${i}" type="button">⭐ ＋1</button>
            <button class="btn-soft" data-team-sub="${i}" type="button">－</button>
          </div>
        `;
        teamGrid.appendChild(card);
      });

      teamGrid.querySelectorAll("[data-team-add]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          const i = Number(e.currentTarget.dataset.teamAdd);
          st.teamScores[i] = (st.teamScores[i] || 0) + 1;
          window.Toolbox.saveState();
          window.SoundFX.star();
          renderTeamScores();
        });
      });

      teamGrid.querySelectorAll("[data-team-sub]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          const i = Number(e.currentTarget.dataset.teamSub);
          if ((st.teamScores[i] || 0) > 0) {
            st.teamScores[i]--;
            window.Toolbox.saveState();
            window.SoundFX.click();
            renderTeamScores();
          }
        });
      });
    }

    tabJar.addEventListener("click", () => {
      window.SoundFX.click();
      showJarTab();
    });

    tabTeams.addEventListener("click", () => {
      window.SoundFX.click();
      showTeamsTab();
    });

    document.getElementById("btn-jar-add1").addEventListener("click", () => addJarStars(1));
    document.getElementById("btn-jar-add5").addEventListener("click", () => addJarStars(5));
    document.getElementById("btn-jar-sub1").addEventListener("click", () => addJarStars(-1));

    document.getElementById("btn-jar-reset").addEventListener("click", () => {
      st.jarStars = 0;
      window.Toolbox.saveState();
      window.SoundFX.click();
      renderJar();
      window.Toolbox.showToast("已清空星星罐");
    });

    document.querySelectorAll("[data-jar-goal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        st.jarGoal = Number(btn.dataset.jarGoal);
        window.Toolbox.saveState();
        window.SoundFX.click();
        renderJar();
      });
    });

    document.getElementById("btn-stars-back-group").addEventListener("click", () => {
      window.Toolbox.switchTool("group");
    });

    document.getElementById("btn-teams-reset").addEventListener("click", () => {
      st.teamScores = [0, 0, 0, 0, 0, 0, 0, 0];
      window.Toolbox.saveState();
      window.SoundFX.click();
      renderTeamScores();
      window.Toolbox.showToast("分組星星分數已全部歸零");
    });

    window.Toolbox.on("groupsChanged", renderTeamScores);
    window.Toolbox.on("openStarTeams", showTeamsTab);

    renderJar();
    showTeamsTab();
  }

  /* ========================================================================
     工具 8：趣味大骰子 (單顆大骰子・數字/顏色/注音符號/結合韻/英文大小寫)
     ======================================================================== */
  function initDice() {
    const PIP_MAP = {
      1: [4],
      2: [0, 8],
      3: [0, 4, 8],
      4: [0, 2, 6, 8],
      5: [0, 2, 4, 6, 8],
      6: [0, 2, 3, 5, 6, 8]
    };

    const CARD_PALETTES = [
      { bg: "#FFF1F1", border: "#FF9B9B" },
      { bg: "#FFF5E6", border: "#FFB866" },
      { bg: "#FFFCE6", border: "#F2CF57" },
      { bg: "#EBFAF0", border: "#7AD69B" },
      { bg: "#EAF6FF", border: "#7DC0F5" },
      { bg: "#F4EEFF", border: "#B79EF7" }
    ];

    const ZHUYIN_37 = [
      "ㄅ", "ㄆ", "ㄇ", "ㄈ", "ㄉ", "ㄊ", "ㄋ", "ㄌ",
      "ㄍ", "ㄎ", "ㄏ", "ㄐ", "ㄑ", "ㄒ", "ㄓ", "ㄔ",
      "ㄕ", "ㄖ", "ㄗ", "ㄘ", "ㄙ", "ㄧ", "ㄨ", "ㄩ",
      "ㄚ", "ㄛ", "ㄜ", "ㄝ", "ㄞ", "ㄟ", "ㄠ", "ㄡ",
      "ㄢ", "ㄣ", "ㄤ", "ㄥ", "ㄦ"
    ];

    const COMPOUND_22 = [
      "ㄧㄚ", "ㄧㄛ", "ㄧㄝ", "ㄧㄞ", "ㄧㄠ", "ㄧㄡ", "ㄧㄢ", "ㄧㄣ", "ㄧㄤ", "ㄧㄥ",
      "ㄨㄚ", "ㄨㄛ", "ㄨㄞ", "ㄨㄟ", "ㄨㄢ", "ㄨㄣ", "ㄨㄤ", "ㄨㄥ",
      "ㄩㄝ", "ㄩㄢ", "ㄩㄣ", "ㄩㄥ"
    ];

    const UPPER_26 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
    const LOWER_26 = "abcdefghijklmnopqrstuvwxyz".split("");

    const MODES = {
      number: [1, 2, 3, 4, 5, 6],
      color: [
        { emoji: "❤️", label: "紅色", bg: "#FFE5E5", border: "#FF7A7A" },
        { emoji: "🧡", label: "橘色", bg: "#FFF0E0", border: "#FFA057" },
        { emoji: "💛", label: "黃色", bg: "#FFFBE0", border: "#F7C948" },
        { emoji: "💚", label: "綠色", bg: "#E6FAF0", border: "#52C98A" },
        { emoji: "💙", label: "藍色", bg: "#E5F3FF", border: "#5AA9E6" },
        { emoji: "💜", label: "紫色", bg: "#F2EBFF", border: "#9E7CF5" }
      ],
      zhuyin: ZHUYIN_37,
      compound: COMPOUND_22,
      upper: UPPER_26,
      lower: LOWER_26
    };

    const LITERACY_PROMPTS = {
      number: [
        "🎲 大家一起數一數，上面有幾個點點呢？",
        "👀 眼睛看一看，用手指頭比出點數吧！",
        "👏 數好了嗎？大聲說出答案吧！"
      ],
      zhuyin: [
        "📣 大聲唸出這個注音，想想看可以造什麼詞？",
        "🗣️ 跟著老師一起大聲唸出來吧！",
        "🌟 誰知道哪個字有這個注音呢？舉手說說看！"
      ],
      compound: [
        "📣 大家一起拼拼看，大聲唸出來！",
        "🗣️ 唸唸看這個結合韻，想想有哪些語詞？",
        "👏 聲音響亮最厲害，一起大聲唸一遍！"
      ],
      upper: [
        "📣 大聲唸出這個大寫英文字母吧！",
        "🗣️ 想想看它的發音和小寫好朋友長怎樣？",
        "🌟 誰能說出這個字母開頭的英文單字呢？"
      ],
      lower: [
        "📣 大聲唸出這個小寫英文字母吧！",
        "🗣️ 找找看它的大寫好朋友是誰呢？",
        "👏 一起大聲唸出來，唸對了拍拍手！"
      ]
    };

    let mode = "number";
    let faceValue = 0;
    let rolling = false;
    let hasRolled = false;
    let promptCursor = 0;

    const stageRow = document.getElementById("dice-stage-row");
    const bannerEl = document.getElementById("dice-result-banner");
    const btnRoll = document.getElementById("btn-dice-roll");

    function randomIndexForMode() {
      return Math.floor(Math.random() * MODES[mode].length);
    }

    function buildDieHtml(faceIdx) {
      const list = MODES[mode];
      const safeIdx = faceIdx % list.length;

      if (mode === "number") {
        const num = list[safeIdx];
        const pips = PIP_MAP[num];
        const isRed = num === 1 || num === 4;
        let cells = "";
        for (let i = 0; i < 9; i++) {
          cells += pips.includes(i) ? `<span class="pip ${isRed ? "is-red" : ""}"></span>` : "<span></span>";
        }
        return `<div class="die-pips">${cells}</div>`;
      }

      if (mode === "color") {
        const face = list[safeIdx];
        return `
          <div class="die-face-emoji">${face.emoji}</div>
          <div class="die-face-label">${face.label}</div>
        `;
      }

      if (mode === "compound") {
        const str = list[safeIdx];
        return `
          <div class="die-face-compound">
            <span>${str[0]}</span>
            <span>${str[1]}</span>
          </div>
        `;
      }

      const ch = list[safeIdx];
      return `<div class="die-face-char">${ch}</div>`;
    }

    function renderDice(isRolling = false) {
      const list = MODES[mode];
      const safeIdx = faceValue % list.length;
      stageRow.innerHTML = "";

      const die = document.createElement("div");
      if (!hasRolled && !isRolling) {
        die.className = "big-die is-logo-cover";
        die.innerHTML = `<img class="die-face-logo" src="assets/logo-icon.jpg" alt="GENIUS Logo" />`;
        die.addEventListener("click", rollDice);
        stageRow.appendChild(die);
        return;
      }

      die.className = `big-die ${isRolling ? "rolling" : ""}`;

      if (mode === "color") {
        const face = list[safeIdx];
        die.style.background = face.bg;
        die.style.borderColor = face.border;
      } else if (mode !== "number") {
        const pal = CARD_PALETTES[safeIdx % CARD_PALETTES.length];
        die.style.background = pal.bg;
        die.style.borderColor = pal.border;
      }

      die.innerHTML = buildDieHtml(safeIdx);
      die.addEventListener("click", rollDice);
      stageRow.appendChild(die);
    }

    function updateBanner() {
      const list = MODES[mode];
      if (mode === "color") {
        const f = list[faceValue % list.length];
        bannerEl.textContent = `🎨 找找看，教室裡哪裡有「${f.label}」呢？`;
        return;
      }

      const prompts = LITERACY_PROMPTS[mode];
      bannerEl.textContent = prompts[promptCursor % prompts.length];
      promptCursor++;
    }

    function rollDice() {
      if (rolling) return;
      rolling = true;
      hasRolled = true;
      btnRoll.disabled = true;
      bannerEl.textContent = "🎲 骰子滾動中⋯⋯";
      window.SoundFX.diceRattle();

      let step = 0;
      const timer = setInterval(() => {
        step++;
        faceValue = randomIndexForMode();
        renderDice(true);
        if (step >= 10) {
          clearInterval(timer);
          faceValue = randomIndexForMode();
          renderDice(false);
          updateBanner();
          window.SoundFX.pop();
          rolling = false;
          btnRoll.disabled = false;
        }
      }, 65);
    }

    document.querySelectorAll("#dice-mode-chips .chip-btn").forEach((chip) => {
      chip.addEventListener("click", () => {
        if (rolling) return;
        document.querySelectorAll("#dice-mode-chips .chip-btn").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        mode = chip.dataset.diceMode;
        hasRolled = false;
        faceValue = randomIndexForMode();
        window.SoundFX.click();
        renderDice(false);
        bannerEl.textContent = "點擊骰子或下方按鈕，開始擲大骰子吧！";
      });
    });

    btnRoll.addEventListener("click", rollDice);
    renderDice(false);
  }

  document.addEventListener("DOMContentLoaded", () => {
    initVoting();
    initStarRewards();
    initDice();
  });
})();
