// 主应用逻辑
const App = (() => {
    // 应用状态
    let currentMode = null;
    let currentQuestion = null;
    let settings = {
        strings: [1, 2, 3],
        minFret: 0,
        maxFret: 12,
        includeAccidentals: true,
        autoNext: true,
        autoDelay: 3,
        chordTypes: ['major', 'minor'],
        key: 'C'
    };
    
    let stats = {
        correct: 0,
        wrong: 0
    };
    
    let autoNextTimer = null;
    let fretboard = null;
    
    // 初始化应用
    function init() {
        // 初始化指板
        fretboard = new Fretboard('fretboard-canvas');
        fretboard.setClickCallback(handleFretboardClick);
        
        // 绑定事件
        bindEvents();
        
        // 显示模式选择
        showPanel('mode-selection');
    }
    
    // 绑定所有事件
    function bindEvents() {
        // 模式选择按钮
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                currentMode = btn.dataset.mode;
                showSettings();
            });
        });
        
        // 设置面板控件
        document.getElementById('start-btn').addEventListener('click', startPractice);
        document.getElementById('back-btn').addEventListener('click', () => {
            showPanel('mode-selection');
        });
        
        // 练习控制按钮
        document.getElementById('check-btn').addEventListener('click', checkAnswer);
        document.getElementById('next-btn').addEventListener('click', nextQuestion);
        document.getElementById('restart-btn').addEventListener('click', () => {
            showPanel('settings-panel');
        });
        
        // 自动切换复选框
        document.getElementById('auto-next').addEventListener('change', (e) => {
            settings.autoNext = e.target.checked;
            document.getElementById('auto-delay-group').style.display = 
                e.target.checked ? 'block' : 'none';
        });
        
        // 模式3专用设置显示
        document.getElementById('mode-selection').addEventListener('click', (e) => {
            const btn = e.target.closest('.mode-btn');
            if (btn && btn.dataset.mode === 'triad-practice') {
                document.getElementById('triad-settings').style.display = 'block';
            } else {
                document.getElementById('triad-settings').style.display = 'none';
            }
        });
    }
    
    // 显示指定面板
    function showPanel(panelId) {
        // 隐藏所有面板
        document.querySelectorAll('.panel').forEach(panel => {
            panel.style.display = 'none';
            panel.classList.remove('active');
        });
        
        // 显示目标面板
        const targetPanel = document.getElementById(panelId);
        targetPanel.style.display = 'block';
        setTimeout(() => targetPanel.classList.add('active'), 10);
    }
    
    // 显示设置面板
    function showSettings() {
        // 根据模式更新设置面板
        const triadSettings = document.getElementById('triad-settings');
        if (currentMode === 'triad-practice') {
            triadSettings.style.display = 'block';
        } else {
            triadSettings.style.display = 'none';
        }
        
        showPanel('settings-panel');
    }
    
    // 开始练习
    function startPractice() {
        // 读取设置
        readSettings();
        
        // 重置统计
        stats.correct = 0;
        stats.wrong = 0;
        updateStats();
        
        // 显示练习区域
        showPanel('practice-area');
        
        // 生成第一题
        generateQuestion();
    }
    
    // 读取设置
    function readSettings() {
        // 读取弦选择
        const stringCheckboxes = document.querySelectorAll('.string-selector input:checked');
        settings.strings = Array.from(stringCheckboxes).map(cb => parseInt(cb.value));
        
        // 读取品范围
        settings.minFret = parseInt(document.getElementById('fret-min').value) || 0;
        settings.maxFret = parseInt(document.getElementById('fret-max').value) || 12;
        
        // 读取变化音选项
        settings.includeAccidentals = document.getElementById('include-accidentals').checked;
        
        // 读取自动切换设置
        settings.autoNext = document.getElementById('auto-next').checked;
        settings.autoDelay = parseInt(document.getElementById('auto-delay').value) || 3;
        
        // 读取和弦设置（模式3）
        if (currentMode === 'triad-practice') {
            const triadCheckboxes = document.querySelectorAll('.triad-types input:checked');
            settings.chordTypes = Array.from(triadCheckboxes).map(cb => cb.value);
            settings.key = document.getElementById('key-select').value;
        }
    }
    
    // 生成题目
    function generateQuestion() {
        // 清空反馈
        hideFeedback();
        
        // 清空指板
        fretboard.clearSelection();
        fretboard.clearHighlight();
        
        // 根据模式生成题目
        switch (currentMode) {
            case 'position-to-note':
                currentQuestion = GuitarQuiz.generatePositionToNoteQuestion(settings);
                displayPositionToNoteQuestion();
                break;
                
            case 'note-to-position':
                currentQuestion = GuitarQuiz.generateNoteToPositionQuestion(settings);
                displayNoteToPositionQuestion();
                break;
                
            case 'triad-practice':
                currentQuestion = GuitarChords.generateChordQuestion(settings);
                displayTriadQuestion();
                break;
        }
        
        // 更新按钮状态
        document.getElementById('check-btn').style.display = 'inline-block';
        document.getElementById('next-btn').style.display = 'none';
    }
    
    // 显示模式1题目（位置→音名）
    function displayPositionToNoteQuestion() {
        const q = currentQuestion;
        
        // 显示题目
        document.getElementById('question-text').textContent = q.question;
        
        // 高亮指板位置
        fretboard.setHighlightedPositions([q.position]);
        
        // 显示音名选择按钮
        displayNoteButtons(q.options);
        
        // 隐藏指板点击
        fretboard.setClickCallback(null);
    }
    
    // 显示模式2题目（音名→位置）
    function displayNoteToPositionQuestion() {
        const q = currentQuestion;
        
        // 显示题目
        document.getElementById('question-text').textContent = q.question;
        
        // 隐藏音名选择按钮
        document.getElementById('note-buttons').style.display = 'none';
        
        // 启用指板点击
        fretboard.setClickCallback(handleFretboardClick);
        fretboard.clearSelection();
    }
    
    // 显示模式3题目（和弦练习）
    function displayTriadQuestion() {
        const q = currentQuestion;
        
        // 显示题目
        document.getElementById('question-text').textContent = q.question;
        
        // 隐藏音名选择按钮
        document.getElementById('note-buttons').style.display = 'none';
        
        // 启用指板点击
        fretboard.setClickCallback(handleFretboardClick);
        fretboard.clearSelection();
    }
    
    // 显示音名选择按钮
    function displayNoteButtons(options) {
        const container = document.getElementById('note-buttons');
        container.innerHTML = '';
        container.style.display = 'flex';
        
        options.forEach(note => {
            const btn = document.createElement('button');
            btn.className = 'note-btn';
            btn.textContent = note;
            btn.addEventListener('click', () => {
                // 移除其他按钮的选中状态
                container.querySelectorAll('.note-btn').forEach(b => {
                    b.classList.remove('selected');
                });
                
                // 选中当前按钮
                btn.classList.add('selected');
                
                // 保存用户答案
                currentQuestion.userAnswer = note;
            });
            container.appendChild(btn);
        });
    }
    
    // 处理指板点击
    function handleFretboardClick(string, fret, isSelected) {
        // 在模式1中不需要处理指板点击
        if (currentMode === 'position-to-note') return;
        
        // 在模式2和3中，点击会切换位置选中状态
        // 已经在Fretboard类中处理了
    }
    
    // 检查答案
    function checkAnswer() {
        let result;
        
        switch (currentMode) {
            case 'position-to-note':
                result = GuitarQuiz.checkPositionToNoteAnswer(
                    currentQuestion,
                    currentQuestion.userAnswer
                );
                break;
                
            case 'note-to-position':
                const selectedPositions = fretboard.getSelectedPositions();
                result = GuitarQuiz.checkNoteToPositionAnswer(
                    currentQuestion,
                    selectedPositions
                );
                break;
                
            case 'triad-practice':
                const selected = fretboard.getSelectedPositions();
                result = GuitarChords.checkChordAnswer(
                    currentQuestion,
                    selected
                );
                break;
        }
        
        // 显示反馈
        showFeedback(result);
        
        // 高亮正确答案
        if (result.correctPositions) {
            fretboard.setHighlightedPositions(result.correctPositions);
        }
        
        // 更新统计
        if (result.correct) {
            stats.correct++;
        } else {
            stats.wrong++;
        }
        updateStats();
        
        // 更新按钮状态
        document.getElementById('check-btn').style.display = 'none';
        document.getElementById('next-btn').style.display = 'inline-block';
        
        // 自动切换
        if (settings.autoNext && result.correct) {
            autoNextTimer = setTimeout(() => {
                nextQuestion();
            }, settings.autoDelay * 1000);
        }
    }
    
    // 显示反馈
    function showFeedback(result) {
        const feedbackDiv = document.getElementById('feedback');
        const feedbackText = document.getElementById('feedback-text');
        const correctAnswer = document.getElementById('correct-answer');
        
        feedbackDiv.style.display = 'block';
        feedbackDiv.className = result.correct ? 'correct' : 'wrong';
        feedbackText.textContent = result.correct ? '✅ 正确！' : '❌ 错误！';
        
        if (result.correctAnswer) {
            correctAnswer.textContent = `正确答案：${result.correctAnswer}`;
        } else if (result.correctPositions) {
            const posStr = result.correctPositions.map(p => `${p.string}弦${p.fret}品`).join(', ');
            correctAnswer.textContent = `正确答案位置：${posStr}`;
        }
        
        if (result.message) {
            correctAnswer.textContent += ` (${result.message})`;
        }
    }
    
    // 隐藏反馈
    function hideFeedback() {
        document.getElementById('feedback').style.display = 'none';
        if (autoNextTimer) {
            clearTimeout(autoNextTimer);
            autoNextTimer = null;
        }
    }
    
    // 下一题
    function nextQuestion() {
        generateQuestion();
    }
    
    // 更新统计信息
    function updateStats() {
        document.getElementById('correct-count').textContent = stats.correct;
        document.getElementById('wrong-count').textContent = stats.wrong;
        
        const total = stats.correct + stats.wrong;
        const accuracy = total > 0 ? Math.round((stats.correct / total) * 100) : 0;
        document.getElementById('accuracy').textContent = `${accuracy}%`;
    }
    
    // 公开API
    return {
        init
    };
})();

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});