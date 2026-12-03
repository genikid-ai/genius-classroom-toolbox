/* ==========================================================================
   tools-math.js — 幼兒園「🔢 數概念」6 合 1 互動白板教具
   1. 認識時鐘（自由繪製 / 撥針教學 / 認時間挑戰）
   2. 分合與加減（拖曳分類框・分合概念 / 加法 / 減法）
   3. 規律排序（ABAB / AAB / ABC / 1~10 數字順序）
   4. 臺灣硬幣（1元/5元/10元/50元・自由湊錢 / 買東西挑戰）
   5. 十格陣點數（10格 / 20格・雙色點數 / 隨機出題）
   6. 比大小（鱷魚嘴巴 > = <・隨機挑戰 / 老師自訂）
   ========================================================================== */
(function () {
  function initMathTool() {
    /* -------------------- 子分頁切換 -------------------- */
    const tabBtns = document.querySelectorAll("[data-math-tab]");
    const subviews = document.querySelectorAll(".math-subview");

    tabBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.mathTab;
        tabBtns.forEach((b) => b.classList.toggle("active", b.dataset.mathTab === target));
        subviews.forEach((v) => v.classList.toggle("active", v.id === `math-sub-${target}`));
        window.SoundFX.click();
      });
    });

    initMathClock();
    initMathSplit();
    initMathPattern();
    initMathCoins();
    initMathTenFrame();
    initMathCompare();
  }

  /* ========================================================================
     子工具 1：🕐 認識時鐘（自由繪製 / 撥針教學 / 認時間挑戰）
     ======================================================================== */
  function initMathClock() {
    let clockMode = "draw"; // 'draw' | 'hands' | 'quiz'
    let hour = 3;
    let minute = 0;
    let showDigital = false;
    let quizHalfHour = false;
    let quizAnswer = { h: 3, m: 0 };
    let penColor = "#E84545";
    let drawing = false;

    const svgClock = document.getElementById("math-clock-svg");
    const drawCanvas = document.getElementById("math-clock-canvas");
    const dctx = drawCanvas.getContext("2d");
    const hourHand = document.getElementById("clock-hour-hand");
    const minHand = document.getElementById("clock-min-hand");
    const digitalBox = document.getElementById("clock-digital-readout");
    const ctrlDraw = document.getElementById("clock-ctrl-draw");
    const ctrlHands = document.getElementById("clock-ctrl-hands");
    const ctrlQuiz = document.getElementById("clock-ctrl-quiz");
    const quizPrompt = document.getElementById("clock-quiz-prompt");
    const quizOptsWrap = document.getElementById("clock-quiz-options");
    const btnToggleDig = document.getElementById("btn-clock-toggle-digital");

    // 繪製鐘面刻度與 1~12 數字
    const marksGroup = document.getElementById("clock-marks-group");
    for (let i = 0; i < 60; i++) {
      const ang = (i * 6 - 90) * (Math.PI / 180);
      const isMajor = i % 5 === 0;
      const rOuter = 148;
      const rInner = isMajor ? 132 : 140;
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", (170 + Math.cos(ang) * rInner).toFixed(1));
      line.setAttribute("y1", (170 + Math.sin(ang) * rInner).toFixed(1));
      line.setAttribute("x2", (170 + Math.cos(ang) * rOuter).toFixed(1));
      line.setAttribute("y2", (170 + Math.sin(ang) * rOuter).toFixed(1));
      line.setAttribute("stroke", isMajor ? "#5D4532" : "#CBB8A0");
      line.setAttribute("stroke-width", isMajor ? "4" : "2");
      line.setAttribute("stroke-linecap", "round");
      marksGroup.appendChild(line);

      if (isMajor) {
        const num = i === 0 ? 12 : i / 5;
        const rNum = 112;
        const txt = document.createElementNS("http://www.w3.org/2000/svg", "text");
        txt.setAttribute("x", (170 + Math.cos(ang) * rNum).toFixed(1));
        txt.setAttribute("y", (170 + Math.sin(ang) * rNum + 9).toFixed(1));
        txt.setAttribute("text-anchor", "middle");
        txt.setAttribute("font-size", "26");
        txt.setAttribute("font-weight", "900");
        txt.setAttribute("fill", "#3B2B1E");
        txt.textContent = String(num);
        marksGroup.appendChild(txt);
      }
    }

    function formatTime(h, m) {
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    }

    function formatTimeZh(h, m) {
      if (m === 0) return `${h} 點整`;
      if (m === 30) return `${h} 點半`;
      return `${h} 點 ${m} 分`;
    }

    function renderHands() {
      const showHands = clockMode !== "draw";
      hourHand.style.display = showHands ? "block" : "none";
      minHand.style.display = showHands ? "block" : "none";
      drawCanvas.style.pointerEvents = clockMode === "draw" ? "auto" : "none";

      const mAngle = minute * 6;
      const hAngle = (hour % 12) * 30 + minute * 0.5;
      hourHand.setAttribute("transform", `rotate(${hAngle} 170 170)`);
      minHand.setAttribute("transform", `rotate(${mAngle} 170 170)`);

      if (clockMode === "draw") {
        digitalBox.textContent = "✏️ 空白時鐘（直接手繪指針）";
      } else if (clockMode === "quiz") {
        digitalBox.textContent = "🤔 現在是幾點幾分呢？";
      } else {
        digitalBox.textContent = showDigital
          ? `${formatTime(hour, minute)}（${formatTimeZh(hour, minute)}）`
          : "❓ 時間隱藏中";
      }
    }

    function clearDrawing() {
      dctx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
    }

    function getCanvasPos(e) {
      const rect = drawCanvas.getBoundingClientRect();
      const sx = drawCanvas.width / rect.width;
      const sy = drawCanvas.height / rect.height;
      return { x: (e.clientX - rect.left) * sx, y: (e.clientY - rect.top) * sy };
    }

    drawCanvas.addEventListener("pointerdown", (e) => {
      if (clockMode !== "draw") return;
      drawing = true;
      drawCanvas.setPointerCapture(e.pointerId);
      const p = getCanvasPos(e);
      dctx.beginPath();
      dctx.moveTo(p.x, p.y);
      dctx.strokeStyle = penColor;
      dctx.lineWidth = 8;
      dctx.lineCap = "round";
      dctx.lineJoin = "round";
    });

    drawCanvas.addEventListener("pointermove", (e) => {
      if (!drawing || clockMode !== "draw") return;
      const p = getCanvasPos(e);
      dctx.lineTo(p.x, p.y);
      dctx.stroke();
    });

    const endDraw = () => {
      drawing = false;
    };
    drawCanvas.addEventListener("pointerup", endDraw);
    drawCanvas.addEventListener("pointercancel", endDraw);

    function generateClockQuiz() {
      const h = 1 + Math.floor(Math.random() * 12);
      const m = quizHalfHour ? (Math.random() < 0.5 ? 0 : 30) : 0;
      hour = h;
      minute = m;
      quizAnswer = { h, m };
      renderHands();
      quizPrompt.textContent = "👀 看看左邊的時鐘，現在是幾點呢？";

      const choices = [{ h, m }];
      while (choices.length < 3) {
        const ch = 1 + Math.floor(Math.random() * 12);
        const cm = quizHalfHour ? (Math.random() < 0.5 ? 0 : 30) : 0;
        if (!choices.some((c) => c.h === ch && c.m === cm)) {
          choices.push({ h: ch, m: cm });
        }
      }
      choices.sort(() => Math.random() - 0.5);

      quizOptsWrap.innerHTML = "";
      choices.forEach((c) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "math-choice-btn";
        btn.innerHTML = `<strong>${formatTime(c.h, c.m)}</strong><small>${formatTimeZh(c.h, c.m)}</small>`;
        btn.addEventListener("click", () => {
          if (c.h === quizAnswer.h && c.m === quizAnswer.m) {
            btn.classList.add("is-correct");
            quizPrompt.textContent = `🎉 答對了！就是 ${formatTimeZh(c.h, c.m)}！`;
            window.SoundFX.fanfare();
            window.Toolbox.launchConfetti(65);
          } else {
            btn.classList.add("is-wrong");
            window.SoundFX.softAlert();
            quizPrompt.textContent = "💡 再仔細看一次短針和長針喔！";
          }
        });
        quizOptsWrap.appendChild(btn);
      });
    }

    function switchClockMode(nextMode) {
      clockMode = nextMode;
      document.querySelectorAll("[data-clock-mode]").forEach((b) => {
        b.classList.toggle("active", b.dataset.clockMode === nextMode);
      });
      ctrlDraw.style.display = nextMode === "draw" ? "flex" : "none";
      ctrlHands.style.display = nextMode === "hands" ? "flex" : "none";
      ctrlQuiz.style.display = nextMode === "quiz" ? "flex" : "none";
      if (nextMode !== "draw") clearDrawing();
      if (nextMode === "hands") {
        showDigital = false;
        btnToggleDig.classList.add("active-toggle");
        btnToggleDig.textContent = "👁️ 顯示電子時間";
      }
      if (nextMode === "quiz") {
        generateClockQuiz();
      } else {
        renderHands();
      }
    }

    document.querySelectorAll("[data-clock-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.SoundFX.click();
        switchClockMode(btn.dataset.clockMode);
      });
    });

    document.querySelectorAll("[data-pen-color]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-pen-color]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        penColor = btn.dataset.penColor;
        window.SoundFX.click();
      });
    });

    document.getElementById("btn-clock-clear-draw").addEventListener("click", () => {
      clearDrawing();
      window.SoundFX.click();
    });

    document.getElementById("btn-clock-h-plus").addEventListener("click", () => {
      hour = hour >= 12 ? 1 : hour + 1;
      window.SoundFX.click();
      renderHands();
    });
    document.getElementById("btn-clock-h-minus").addEventListener("click", () => {
      hour = hour <= 1 ? 12 : hour - 1;
      window.SoundFX.click();
      renderHands();
    });
    document.getElementById("btn-clock-m-30").addEventListener("click", () => {
      minute += 30;
      if (minute >= 60) {
        minute -= 60;
        hour = hour >= 12 ? 1 : hour + 1;
      }
      window.SoundFX.click();
      renderHands();
    });
    document.getElementById("btn-clock-m-5").addEventListener("click", () => {
      minute += 5;
      if (minute >= 60) {
        minute -= 60;
        hour = hour >= 12 ? 1 : hour + 1;
      }
      window.SoundFX.click();
      renderHands();
    });
    document.getElementById("btn-clock-rand").addEventListener("click", () => {
      hour = 1 + Math.floor(Math.random() * 12);
      minute = Math.random() < 0.5 ? 0 : 30;
      window.SoundFX.pop();
      renderHands();
    });

    btnToggleDig.addEventListener("click", () => {
      showDigital = !showDigital;
      btnToggleDig.classList.toggle("active-toggle", !showDigital);
      btnToggleDig.textContent = showDigital ? "👁️ 隱藏電子時間" : "👁️ 顯示電子時間";
      window.SoundFX.click();
      renderHands();
    });

    document.querySelectorAll("[data-clock-level]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-clock-level]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        quizHalfHour = btn.dataset.clockLevel === "half";
        window.SoundFX.click();
        generateClockQuiz();
      });
    });

    document.getElementById("btn-clock-next-quiz").addEventListener("click", () => {
      window.SoundFX.pop();
      generateClockQuiz();
    });

    switchClockMode("draw");
  }

  /* ========================================================================
     子工具 2：🧺 分合與加減（拖曳分類框 ＋ 分合 / 加法 / 減法模式）
     ======================================================================== */
  function initMathSplit() {
    let splitMode = "bond"; // 'bond' | 'add' | 'sub'
    let itemEmoji = "🍎";
    let leftCount = 0;
    let rightCount = 0;
    let hideResult = true;
    let dragFromSide = null;
    let ghostEl = null;

    const leftZone = document.getElementById("split-box-left");
    const rightZone = document.getElementById("split-box-right");
    const leftGrid = document.getElementById("split-items-left");
    const rightGrid = document.getElementById("split-items-right");
    const leftTitle = document.getElementById("split-left-title");
    const rightTitle = document.getElementById("split-right-title");
    const leftBadge = document.getElementById("split-left-count");
    const rightBadge = document.getElementById("split-right-count");
    const formulaBox = document.getElementById("split-formula-display");
    const btnHideNum = document.getElementById("btn-split-hide-num");

    function startDrag(e, fromSide) {
      e.preventDefault();
      dragFromSide = fromSide;
      ghostEl = document.createElement("div");
      ghostEl.className = "drag-ghost-emoji";
      ghostEl.textContent = itemEmoji;
      document.body.appendChild(ghostEl);
      moveGhost(e.clientX, e.clientY);
      window.SoundFX.click();
    }

    function moveGhost(x, y) {
      if (!ghostEl) return;
      ghostEl.style.left = `${x}px`;
      ghostEl.style.top = `${y}px`;
    }

    window.addEventListener("pointermove", (e) => {
      if (!dragFromSide) return;
      moveGhost(e.clientX, e.clientY);
      const lRect = leftZone.getBoundingClientRect();
      const rRect = rightZone.getBoundingClientRect();
      const overLeft = e.clientX >= lRect.left && e.clientX <= lRect.right && e.clientY >= lRect.top && e.clientY <= lRect.bottom;
      const overRight = e.clientX >= rRect.left && e.clientX <= rRect.right && e.clientY >= rRect.top && e.clientY <= rRect.bottom;
      leftZone.classList.toggle("is-drop-target", overLeft && dragFromSide === "right");
      rightZone.classList.toggle("is-drop-target", overRight && dragFromSide === "left");
    });

    window.addEventListener("pointerup", (e) => {
      if (!dragFromSide) return;
      const lRect = leftZone.getBoundingClientRect();
      const rRect = rightZone.getBoundingClientRect();
      const overLeft = e.clientX >= lRect.left && e.clientX <= lRect.right && e.clientY >= lRect.top && e.clientY <= lRect.bottom;
      const overRight = e.clientX >= rRect.left && e.clientX <= rRect.right && e.clientY >= rRect.top && e.clientY <= rRect.bottom;

      if (dragFromSide === "left" && overRight && leftCount > 0 && rightCount < 15) {
        leftCount--;
        rightCount++;
        window.SoundFX.pop();
        renderSplit();
      } else if (dragFromSide === "right" && overLeft && rightCount > 0 && leftCount < 15) {
        rightCount--;
        leftCount++;
        window.SoundFX.pop();
        renderSplit();
      }

      leftZone.classList.remove("is-drop-target");
      rightZone.classList.remove("is-drop-target");
      if (ghostEl) {
        ghostEl.remove();
        ghostEl = null;
      }
      dragFromSide = null;
    });

    function renderBoxItems(container, count, side) {
      container.innerHTML = "";
      for (let i = 0; i < count; i++) {
        const sp = document.createElement("button");
        sp.type = "button";
        sp.className = `split-token ${splitMode === "sub" && side === "right" ? "is-taken" : ""}`;
        sp.textContent = itemEmoji;
        sp.title = "拖曳到另一個框框";
        sp.addEventListener("pointerdown", (e) => startDrag(e, side));
        container.appendChild(sp);
      }
    }

    function renderSplit() {
      const total = leftCount + rightCount;
      renderBoxItems(leftGrid, leftCount, "left");
      renderBoxItems(rightGrid, rightCount, "right");

      if (splitMode === "sub") {
        leftTitle.textContent = "🧺 剩下的數量";
        rightTitle.textContent = "👋 拿走的數量";
      } else {
        leftTitle.textContent = "🧺 左邊分類框";
        rightTitle.textContent = "🧺 右邊分類框";
      }

      leftBadge.textContent = hideResult ? "？" : `${leftCount} 個`;
      rightBadge.textContent = hideResult ? "？" : `${rightCount} 個`;

      if (splitMode === "bond") {
        const lStr = hideResult ? "？" : leftCount;
        const rStr = hideResult ? "？" : rightCount;
        formulaBox.innerHTML = `
          <span class="bond-pill bond-total">${total}</span>
          <span class="bond-op">可以分成</span>
          <span class="bond-pill bond-part">${lStr}</span>
          <span class="bond-op">和</span>
          <span class="bond-pill bond-part">${rStr}</span>
        `;
      } else if (splitMode === "add") {
        const ans = hideResult ? "？" : total;
        formulaBox.innerHTML = `
          <span class="bond-pill bond-part">${leftCount}</span>
          <span class="bond-op">＋</span>
          <span class="bond-pill bond-part">${rightCount}</span>
          <span class="bond-op">＝</span>
          <span class="bond-pill bond-total">${ans}</span>
        `;
      } else {
        const ans = hideResult ? "？" : leftCount;
        formulaBox.innerHTML = `
          <span class="bond-pill bond-total">${total}</span>
          <span class="bond-op">－</span>
          <span class="bond-pill bond-taken">${rightCount}</span>
          <span class="bond-op">＝</span>
          <span class="bond-pill bond-part">${ans}</span>
        `;
      }
    }

    document.querySelectorAll("[data-split-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-split-mode]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        splitMode = btn.dataset.splitMode;
        leftCount = 0;
        rightCount = 0;
        hideResult = true;
        btnHideNum.classList.add("active-toggle");
        btnHideNum.textContent = "👁️ 顯示答案";
        window.SoundFX.click();
        renderSplit();
      });
    });

    document.querySelectorAll("[data-split-emoji]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-split-emoji]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        itemEmoji = btn.dataset.splitEmoji;
        window.SoundFX.click();
        renderSplit();
      });
    });

    document.getElementById("btn-split-l-plus").addEventListener("click", () => {
      if (leftCount >= 15) return;
      leftCount++;
      window.SoundFX.pop();
      renderSplit();
    });
    document.getElementById("btn-split-l-minus").addEventListener("click", () => {
      if (leftCount <= 0) return;
      leftCount--;
      window.SoundFX.click();
      renderSplit();
    });
    document.getElementById("btn-split-r-plus").addEventListener("click", () => {
      if (rightCount >= 15) return;
      rightCount++;
      window.SoundFX.pop();
      renderSplit();
    });
    document.getElementById("btn-split-r-minus").addEventListener("click", () => {
      if (rightCount <= 0) return;
      rightCount--;
      window.SoundFX.click();
      renderSplit();
    });

    document.getElementById("btn-split-random").addEventListener("click", () => {
      const target = 3 + Math.floor(Math.random() * 8); // 3~10
      leftCount = 1 + Math.floor(Math.random() * (target - 1));
      rightCount = target - leftCount;
      window.SoundFX.pop();
      renderSplit();
    });

    document.getElementById("btn-split-clear").addEventListener("click", () => {
      leftCount = 0;
      rightCount = 0;
      window.SoundFX.click();
      renderSplit();
    });

    btnHideNum.addEventListener("click", () => {
      hideResult = !hideResult;
      btnHideNum.classList.toggle("active-toggle", hideResult);
      btnHideNum.textContent = hideResult ? "👁️ 顯示答案" : "👁️ 隱藏答案";
      window.SoundFX.click();
      renderSplit();
    });

    renderSplit();
  }

  /* ========================================================================
     子工具 3：🧩 規律排序遊戲（ABAB / AAB / ABC / 1~10 數字順序）
     ======================================================================== */
  function initMathPattern() {
    const SETS = [
      ["🍎", "🍌", "🍇", "🍓"],
      ["🔴", "🔵", "🟡", "🟢"],
      ["⭐", "🌙", "☀️", "☁️"],
      ["🐻", "🐰", "🐱", "🐸"],
      ["🚗", "🚌", "🚀", "🚲"]
    ];

    let patType = "abab";
    let numMin = 1;
    let numMax = 10;
    let answerVal = "";
    let solved = false;

    const seqRow = document.getElementById("pattern-seq-row");
    const optsRow = document.getElementById("pattern-options-row");
    const msgEl = document.getElementById("pattern-feedback");
    const rangeBox = document.getElementById("pattern-num-range");
    const minInp = document.getElementById("input-pat-min");
    const maxInp = document.getElementById("input-pat-max");

    function syncNumRange() {
      let lo = parseInt(minInp.value, 10);
      let hi = parseInt(maxInp.value, 10);
      if (isNaN(lo)) lo = 1;
      if (isNaN(hi)) hi = 10;
      lo = Math.max(0, Math.min(94, lo));
      hi = Math.max(lo + 5, Math.min(99, hi));
      numMin = lo;
      numMax = hi;
      minInp.value = lo;
      maxInp.value = hi;
    }

    function buildQuestion() {
      solved = false;
      rangeBox.style.display = patType === "num" ? "inline-flex" : "none";
      let items = [];
      let choices = [];

      if (patType === "num") {
        const maxStart = Math.max(numMin, numMax - 5);
        const start = numMin + Math.floor(Math.random() * (maxStart - numMin + 1));
        const full = Array.from({ length: 6 }, (_, i) => String(start + i));
        const blankIdx = 1 + Math.floor(Math.random() * 5);
        answerVal = full[blankIdx];
        items = full.map((v, i) => (i === blankIdx ? "?" : v));
        choices = [answerVal];
        const span = Math.max(6, numMax - numMin + 1);
        let guard = 0;
        while (choices.length < 3 && guard < 60) {
          guard++;
          const cand = String(numMin + Math.floor(Math.random() * span));
          if (!choices.includes(cand)) choices.push(cand);
        }
      } else {
        const set = SETS[Math.floor(Math.random() * SETS.length)];
        const [A, B, C, D] = set;
        let full = [];
        if (patType === "abab") full = [A, B, A, B, A, B];
        else if (patType === "aab") full = [A, A, B, A, A, B];
        else full = [A, B, C, A, B, C];

        const blankIdx = patType === "abc" ? 5 : 4 + Math.floor(Math.random() * 2);
        answerVal = full[blankIdx];
        items = full.map((v, i) => (i === blankIdx ? "?" : v));
        choices = [A, B, patType === "abc" ? C : D];
      }

      choices.sort(() => Math.random() - 0.5);
      msgEl.textContent = "👀 觀察規律，點選下方正確的卡片放進問號裡！";

      seqRow.innerHTML = "";
      items.forEach((v) => {
        const box = document.createElement("div");
        box.className = `pattern-tile ${v === "?" ? "is-blank" : ""}`;
        box.textContent = v;
        if (v === "?") box.id = "pattern-blank-slot";
        seqRow.appendChild(box);
      });

      optsRow.innerHTML = "";
      choices.forEach((ch) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "pattern-choice-btn";
        btn.textContent = ch;
        btn.addEventListener("click", () => {
          if (solved) return;
          if (ch === answerVal) {
            solved = true;
            const slot = document.getElementById("pattern-blank-slot");
            if (slot) {
              slot.textContent = ch;
              slot.classList.remove("is-blank");
              slot.classList.add("is-solved");
            }
            btn.classList.add("is-correct");
            msgEl.textContent = "🎉 太棒了！你找到正確規律囉！";
            window.SoundFX.fanfare();
            window.Toolbox.launchConfetti(60);
          } else {
            btn.classList.add("is-wrong");
            window.SoundFX.softAlert();
            msgEl.textContent = "💡 再從頭唸一次順序看看喔！";
          }
        });
        optsRow.appendChild(btn);
      });
    }

    document.querySelectorAll("[data-pat-type]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-pat-type]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        patType = btn.dataset.patType;
        window.SoundFX.click();
        buildQuestion();
      });
    });

    minInp.addEventListener("change", () => {
      syncNumRange();
      window.SoundFX.click();
      buildQuestion();
    });
    maxInp.addEventListener("change", () => {
      syncNumRange();
      window.SoundFX.click();
      buildQuestion();
    });

    document.getElementById("btn-pattern-next").addEventListener("click", () => {
      if (patType === "num") syncNumRange();
      window.SoundFX.pop();
      buildQuestion();
    });

    buildQuestion();
  }

  /* ========================================================================
     子工具 4：🪙 臺灣硬幣（1元 / 5元 / 10元 / 50元・自由湊錢 / 買東西挑戰）
     ======================================================================== */
  function initMathCoins() {
    const SHOP_ITEMS = [
      { emoji: "🍬", name: "小糖果", price: 6 },
      { emoji: "✏️", name: "彩色鉛筆", price: 8 },
      { emoji: "🍪", name: "香香餅乾", price: 12 },
      { emoji: "🥛", name: "新鮮牛奶", price: 15 },
      { emoji: "🍎", name: "大紅蘋果", price: 18 },
      { emoji: "🧁", name: "杯子蛋糕", price: 25 },
      { emoji: "🧃", name: "蘋果果汁", price: 32 },
      { emoji: "🎨", name: "蠟筆盒", price: 45 },
      { emoji: "🧸", name: "泰迪小熊", price: 65 },
      { emoji: "🚂", name: "小火車", price: 78 }
    ];

    let coinMode = "free"; // 'free' | 'shop'
    let trayCoins = []; // e.g., [10, 5, 1]
    let hideTotal = true;
    let currentGoods = SHOP_ITEMS[2];

    const trayEl = document.getElementById("coin-tray");
    const totalEl = document.getElementById("coin-total-display");
    const shopBanner = document.getElementById("coin-shop-banner");
    const btnCheck = document.getElementById("btn-coin-check");
    const btnNextShop = document.getElementById("btn-coin-next-shop");
    const btnHideTotal = document.getElementById("btn-coin-hide");
    const centerFeedback = document.getElementById("coin-center-feedback");
    let feedbackTimer = null;

    function showCoinCenterMsg(text, isCorrect) {
      clearTimeout(feedbackTimer);
      centerFeedback.textContent = text;
      centerFeedback.classList.remove("is-wrong", "is-correct", "show");
      centerFeedback.classList.add(isCorrect ? "is-correct" : "is-wrong", "show");
      feedbackTimer = setTimeout(() => {
        centerFeedback.classList.remove("show");
      }, 2400);
    }

    centerFeedback.addEventListener("click", () => {
      clearTimeout(feedbackTimer);
      centerFeedback.classList.remove("show");
    });

    function sumTray() {
      return trayCoins.reduce((acc, v) => acc + v, 0);
    }

    function renderTray() {
      const sum = sumTray();
      if (coinMode === "shop") {
        shopBanner.style.display = "flex";
        btnCheck.style.display = "inline-flex";
        btnNextShop.style.display = "inline-flex";
        shopBanner.innerHTML = `
          <span class="shop-emoji">${currentGoods.emoji}</span>
          <div class="shop-info">
            <strong>${currentGoods.name}</strong>
            <span>請湊出剛好的金額買回家！</span>
          </div>
          <span class="shop-price-tag">${currentGoods.price} 元</span>
        `;
      } else {
        shopBanner.style.display = "none";
        btnCheck.style.display = "none";
        btnNextShop.style.display = "none";
      }

      totalEl.textContent = hideTotal ? "目前金額：？ 元" : `目前金額：${sum} 元（共 ${trayCoins.length} 枚）`;

      trayEl.innerHTML = "";
      if (trayCoins.length === 0) {
        trayEl.innerHTML = `<div class="tray-empty-hint">👆 點擊下方硬幣放入盤子（點盤內硬幣可取出）</div>`;
        return;
      }

      trayCoins.forEach((val, idx) => {
        const c = document.createElement("button");
        c.type = "button";
        c.className = `tw-coin coin-${val}`;
        c.innerHTML = `<span class="coin-num">${val}</span><small>元</small>`;
        c.title = "點擊取出這枚硬幣";
        c.addEventListener("click", () => {
          trayCoins.splice(idx, 1);
          window.SoundFX.click();
          renderTray();
        });
        trayEl.appendChild(c);
      });
    }

    function pickNextGoods() {
      trayCoins = [];
      const next = SHOP_ITEMS[Math.floor(Math.random() * SHOP_ITEMS.length)];
      currentGoods = next;
      renderTray();
    }

    document.querySelectorAll("[data-add-coin]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (trayCoins.length >= 24) {
          window.Toolbox.showToast("盤子已經放滿 24 枚硬幣囉！");
          return;
        }
        trayCoins.push(Number(btn.dataset.addCoin));
        trayCoins.sort((a, b) => b - a);
        window.SoundFX.star();
        renderTray();
      });
    });

    document.querySelectorAll("[data-coin-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-coin-mode]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        coinMode = btn.dataset.coinMode;
        window.SoundFX.click();
        if (coinMode === "shop") {
          pickNextGoods();
        } else {
          renderTray();
        }
      });
    });

    document.getElementById("btn-coin-clear").addEventListener("click", () => {
      trayCoins = [];
      window.SoundFX.click();
      renderTray();
    });

    btnHideTotal.addEventListener("click", () => {
      hideTotal = !hideTotal;
      btnHideTotal.classList.toggle("active-toggle", hideTotal);
      btnHideTotal.textContent = hideTotal ? "👁️ 顯示金額" : "👁️ 隱藏金額";
      window.SoundFX.click();
      renderTray();
    });

    btnCheck.addEventListener("click", () => {
      const sum = sumTray();
      if (sum === currentGoods.price) {
        window.SoundFX.fanfare();
        window.Toolbox.launchConfetti(80);
        showCoinCenterMsg(`🎉 剛好 ${sum} 元！\n成功買到 ${currentGoods.emoji} ${currentGoods.name}！`, true);
      } else if (sum < currentGoods.price) {
        window.SoundFX.softAlert();
        showCoinCenterMsg(`💡 還差 ${currentGoods.price - sum} 元喔！\n再多放一點硬幣試試看～`, false);
      } else {
        window.SoundFX.softAlert();
        showCoinCenterMsg(`💡 多了 ${sum - currentGoods.price} 元喔！\n點盤子裡的硬幣可以拿起來～`, false);
      }
    });

    btnNextShop.addEventListener("click", () => {
      window.SoundFX.pop();
      pickNextGoods();
    });

    renderTray();
  }

  /* ========================================================================
     子工具 5：🔟 十格陣點數 (10格 / 20格・紅藍雙色點數 / 隨機出題)
     ======================================================================== */
  function initMathTenFrame() {
    let maxCells = 10; // 10 or 20
    let activeColor = "red"; // 'red' | 'blue'
    let cells = Array(20).fill(null); // null | 'red' | 'blue'
    let hideCount = true;

    const wrapEl = document.getElementById("tenframe-boards-wrap");
    const countEl = document.getElementById("tenframe-count-display");
    const btnHide = document.getElementById("btn-tf-hide");

    function renderTenFrame() {
      const used = cells.slice(0, maxCells);
      const redN = used.filter((c) => c === "red").length;
      const blueN = used.filter((c) => c === "blue").length;
      const total = redN + blueN;

      if (hideCount) {
        countEl.textContent = "❓ 總數隱藏中（一起點數看看！）";
      } else if (redN > 0 && blueN > 0) {
        countEl.textContent = `🔴 ${redN} ＋ 🔵 ${blueN} ＝ 共 ${total} 個`;
      } else {
        countEl.textContent = `目前數量：${total} 個`;
      }

      wrapEl.innerHTML = "";
      const frames = maxCells === 20 ? 2 : 1;
      for (let f = 0; f < frames; f++) {
        const board = document.createElement("div");
        board.className = "tenframe-grid";
        for (let i = 0; i < 10; i++) {
          const idx = f * 10 + i;
          const val = cells[idx];
          const cell = document.createElement("button");
          cell.type = "button";
          cell.className = "tenframe-cell";
          if (val) {
            cell.innerHTML = `<span class="tf-dot tf-${val}"></span>`;
          }
          cell.addEventListener("click", () => {
            if (cells[idx] === activeColor) {
              cells[idx] = null;
              window.SoundFX.click();
            } else {
              cells[idx] = activeColor;
              window.SoundFX.pop();
            }
            renderTenFrame();
          });
          board.appendChild(cell);
        }
        wrapEl.appendChild(board);
      }
    }

    document.querySelectorAll("[data-tf-size]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-tf-size]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        maxCells = Number(btn.dataset.tfSize);
        window.SoundFX.click();
        renderTenFrame();
      });
    });

    document.querySelectorAll("[data-tf-color]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-tf-color]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        activeColor = btn.dataset.tfColor;
        window.SoundFX.click();
      });
    });

    document.getElementById("btn-tf-random").addEventListener("click", () => {
      cells.fill(null);
      const n = 1 + Math.floor(Math.random() * maxCells);
      for (let i = 0; i < n; i++) cells[i] = activeColor;
      window.SoundFX.pop();
      renderTenFrame();
    });

    document.getElementById("btn-tf-clear").addEventListener("click", () => {
      cells.fill(null);
      window.SoundFX.click();
      renderTenFrame();
    });

    btnHide.addEventListener("click", () => {
      hideCount = !hideCount;
      btnHide.classList.toggle("active-toggle", hideCount);
      btnHide.textContent = hideCount ? "👁️ 顯示總數" : "👁️ 隱藏總數";
      window.SoundFX.click();
      renderTenFrame();
    });

    // 預設清空並隱藏總數，讓老師自由出題
    renderTenFrame();
  }

  /* ========================================================================
     子工具 6：⚖️ 比大小（鱷魚嘴巴 > = <・隨機挑戰 ＋ 老師手動調整）
     ======================================================================== */
  function initMathCompare() {
    const ICONS = ["🍓", "🐥", "⭐", "🍎", "🦋", "🎈"];
    let maxVal = 10;
    let leftN = 5;
    let rightN = 3;
    let icon = "🍓";
    let pickedOp = "";
    let showNums = false;

    const leftGrid = document.getElementById("cmp-items-left");
    const rightGrid = document.getElementById("cmp-items-right");
    const leftNumEl = document.getElementById("cmp-num-left");
    const rightNumEl = document.getElementById("cmp-num-right");
    const opSlot = document.getElementById("cmp-op-slot");
    const msgEl = document.getElementById("cmp-feedback");
    const btnShowNums = document.getElementById("btn-cmp-toggle-num");

    function renderCompare() {
      leftGrid.innerHTML = "";
      rightGrid.innerHTML = "";
      for (let i = 0; i < leftN; i++) {
        const s = document.createElement("span");
        s.className = "cmp-token";
        s.textContent = icon;
        leftGrid.appendChild(s);
      }
      for (let i = 0; i < rightN; i++) {
        const s = document.createElement("span");
        s.className = "cmp-token";
        s.textContent = icon;
        rightGrid.appendChild(s);
      }

      leftNumEl.textContent = showNums ? leftN : "？";
      rightNumEl.textContent = showNums ? rightN : "？";
      opSlot.textContent = pickedOp || "？";
      opSlot.classList.toggle("is-answered", !!pickedOp);
    }

    function nextCompare() {
      icon = ICONS[Math.floor(Math.random() * ICONS.length)];
      leftN = 1 + Math.floor(Math.random() * maxVal);
      rightN = 1 + Math.floor(Math.random() * maxVal);
      pickedOp = "";
      msgEl.textContent = "🐊 鱷魚嘴巴愛吃比較多的那邊！點選中間正確的符號吧！";
      renderCompare();
    }

    document.querySelectorAll("[data-cmp-op]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const op = btn.dataset.cmpOp;
        const truth = leftN > rightN ? ">" : leftN < rightN ? "<" : "=";
        if (op === truth) {
          pickedOp = op;
          renderCompare();
          const zh = op === ">" ? "大於" : op === "<" ? "小於" : "等於";
          msgEl.textContent = `🎉 答對了！${leftN} ${zh} ${rightN}（${leftN} ${op} ${rightN}）！`;
          window.SoundFX.fanfare();
          window.Toolbox.launchConfetti(65);
        } else {
          window.SoundFX.softAlert();
          msgEl.textContent = "💡 再數數看左右兩邊各有幾個喔！";
        }
      });
    });

    document.querySelectorAll("[data-cmp-max]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-cmp-max]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        maxVal = Number(btn.dataset.cmpMax);
        window.SoundFX.click();
        nextCompare();
      });
    });

    document.getElementById("btn-cmp-l-plus").addEventListener("click", () => {
      if (leftN < 12) { leftN++; pickedOp = ""; window.SoundFX.click(); renderCompare(); }
    });
    document.getElementById("btn-cmp-l-minus").addEventListener("click", () => {
      if (leftN > 0) { leftN--; pickedOp = ""; window.SoundFX.click(); renderCompare(); }
    });
    document.getElementById("btn-cmp-r-plus").addEventListener("click", () => {
      if (rightN < 12) { rightN++; pickedOp = ""; window.SoundFX.click(); renderCompare(); }
    });
    document.getElementById("btn-cmp-r-minus").addEventListener("click", () => {
      if (rightN > 0) { rightN--; pickedOp = ""; window.SoundFX.click(); renderCompare(); }
    });

    document.getElementById("btn-cmp-next").addEventListener("click", () => {
      window.SoundFX.pop();
      nextCompare();
    });

    btnShowNums.addEventListener("click", () => {
      showNums = !showNums;
      btnShowNums.classList.toggle("active-toggle", !showNums);
      btnShowNums.textContent = showNums ? "👁️ 隱藏數字" : "👁️ 顯示數字";
      window.SoundFX.click();
      renderCompare();
    });

    renderCompare();
  }

  document.addEventListener("DOMContentLoaded", initMathTool);
})();
