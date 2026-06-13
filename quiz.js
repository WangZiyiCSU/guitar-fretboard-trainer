// 音名计算和题库逻辑模块
// 参考：用户提供的音名表（标准调弦 E-A-D-G-B-E）
// 第6弦（低音E弦）：0:E 1:F 2:F#/Gb 3:G 4:G#/Ab 5:A ...
// 第1弦（高音E弦）：0:E 1:F 2:F#/Gb 3:G 4:G#/Ab 5:A ...
const GuitarQuiz = (() => {
    // 吉他标准调弦：索引0=第6弦(低E)，索引5=第1弦(高E)
    const GUITAR_TUNING = ['E', 'A', 'D', 'G', 'B', 'E'];
    
    // 音名映射（半音阶，共12个）
    const NOTE_NAMES = {
        natural: ['C', 'D', 'E', 'F', 'G', 'A', 'B'],
        withAccidentals: ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
    };
    
    // 题目历史记录（避免重复出题）
    const questionHistory = {
        mode1: [], // 模式1的历史：{string, fret}
        mode2: [], // 模式2的历史：{note}
        maxHistory: 10 // 记录最近10题
    };
    
    // 计算指板位置对应的音名（始终返回完整音名，含变化音）
    // string: 1-6弦（1是最细的高E弦，6是最粗的低E弦）
    // fret: 0-24品
    function getNoteAtPosition(string, fret) {
        const openNote = GUITAR_TUNING[6 - string];
        const openNoteIndex = NOTE_NAMES.withAccidentals.indexOf(openNote);
        const noteIndex = (openNoteIndex + fret) % 12;
        return NOTE_NAMES.withAccidentals[noteIndex];
    }
    
    // 检查音名是否为自然音（不含#或b）
    function isNaturalNote(note) {
        return !note.includes('#') && !note.includes('b');
    }
    
    // 检查题目是否在最近历史中（模式1）
    function isRecentMode1(string, fret) {
        return questionHistory.mode1.some(q => q.string === string && q.fret === fret);
    }
    
    // 检查题目是否在最近历史中（模式2）
    function isRecentMode2(note) {
        return questionHistory.mode2.some(q => q.note === note);
    }
    
    // 添加题目到历史（模式1）
    function addToHistoryMode1(string, fret) {
        questionHistory.mode1.push({ string, fret });
        if (questionHistory.mode1.length > questionHistory.maxHistory) {
            questionHistory.mode1.shift(); // 移除最旧的记录
        }
    }
    
    // 添加题目到历史（模式2）
    function addToHistoryMode2(note) {
        questionHistory.mode2.push({ note });
        if (questionHistory.mode2.length > questionHistory.maxHistory) {
            questionHistory.mode2.shift(); // 移除最旧的记录
        }
    }
    
    // 查找音名在指板上的所有位置
    function findPositionsByNote(note, settings) {
        const positions = [];
        const strings = settings.strings || [1, 2, 3, 4, 5, 6];
        const minFret = settings.minFret || 0;
        const maxFret = settings.maxFret || 24;
        const includeAccidentals = settings.includeAccidentals !== false;
        
        strings.forEach(string => {
            for (let fret = minFret; fret <= maxFret; fret++) {
                const noteAtPos = getNoteAtPosition(string, fret);
                
                if (includeAccidentals) {
                    // 包含变化音：精确匹配
                    if (noteAtPos === note) {
                        positions.push({ string, fret });
                    }
                } else {
                    // 不包含变化音：只匹配自然音位置
                    if (isNaturalNote(noteAtPos) && noteAtPos === note) {
                        positions.push({ string, fret });
                    }
                }
            }
        });
        
        return positions;
    }
    
    // 生成模式1的题目（指板位置 → 音名）
    function generatePositionToNoteQuestion(settings) {
        const strings = settings.strings || [1, 2, 3];
        const minFret = settings.minFret || 0;
        const maxFret = settings.maxFret || 12;
        const includeAccidentals = settings.includeAccidentals !== false;
        
        let string, fret;
        let attempts = 0;
        const maxAttempts = 50; // 最多尝试50次以避免无限循环
        
        if (includeAccidentals) {
            // 包含变化音：从所有可能的位置中随机选择，避免最近题目
            do {
                string = strings[Math.floor(Math.random() * strings.length)];
                fret = minFret + Math.floor(Math.random() * (maxFret - minFret + 1));
                attempts++;
            } while (isRecentMode1(string, fret) && attempts < maxAttempts);
        } else {
            // 不包含变化音：从自然音位置中随机选择，避免最近题目
            const naturalPositions = [];
            strings.forEach(s => {
                for (let f = minFret; f <= maxFret; f++) {
                    const note = getNoteAtPosition(s, f);
                    if (isNaturalNote(note)) {
                        naturalPositions.push({ string: s, fret: f });
                    }
                }
            });
            
            if (naturalPositions.length === 0) {
                // 如果没有自然音位置，默认选一个
                string = strings[0];
                fret = minFret;
            } else {
                // 过滤掉最近出过的题目
                const availablePositions = naturalPositions.filter(
                    pos => !isRecentMode1(pos.string, pos.fret)
                );
                
                if (availablePositions.length > 0) {
                    // 从可用位置中随机选择
                    const selected = availablePositions[Math.floor(Math.random() * availablePositions.length)];
                    string = selected.string;
                    fret = selected.fret;
                } else {
                    // 如果所有位置都在历史中，清空历史重新选择
                    questionHistory.mode1 = [];
                    const selected = naturalPositions[Math.floor(Math.random() * naturalPositions.length)];
                    string = selected.string;
                    fret = selected.fret;
                }
            }
        }
        
        // 添加到历史
        addToHistoryMode1(string, fret);
        
        // 计算正确答案
        const correctAnswer = getNoteAtPosition(string, fret);
        
        return {
            type: 'position-to-note',
            question: `请选择 ${string}弦 ${fret}品 的音名`,
            position: { string, fret },
            correctAnswer: correctAnswer,
            options: generateNoteOptions(correctAnswer, includeAccidentals)
        };
    }
    
    // 生成模式2的题目（音名 → 指板位置）
    function generateNoteToPositionQuestion(settings) {
        const includeAccidentals = settings.includeAccidentals !== false;
        
        // 选择音名，避免最近题目
        const notePool = includeAccidentals ? NOTE_NAMES.withAccidentals : NOTE_NAMES.natural;
        let note;
        let attempts = 0;
        const maxAttempts = 50;
        
        do {
            note = notePool[Math.floor(Math.random() * notePool.length)];
            attempts++;
        } while (isRecentMode2(note) && attempts < maxAttempts);
        
        // 添加到历史
        addToHistoryMode2(note);
        
        // 查找所有位置
        const correctPositions = findPositionsByNote(note, settings);
        
        // 如果位置太多，随机选择一个子集
        const selectedPositions = correctPositions.length > 5 
            ? correctPositions.sort(() => Math.random() - 0.5).slice(0, 5)
            : correctPositions;
        
        return {
            type: 'note-to-position',
            question: `请在指板上选择音名 ${note} 的所有位置`,
            note: note,
            correctPositions: correctPositions,
            displayPositions: selectedPositions
        };
    }
    
    // 生成音名选项（用于模式1）
    function generateNoteOptions(correctAnswer, includeAccidentals) {
        const notePool = includeAccidentals ? NOTE_NAMES.withAccidentals : NOTE_NAMES.natural;
        const options = [correctAnswer];
        
        // 随机添加错误选项
        while (options.length < 6) {
            const randomNote = notePool[Math.floor(Math.random() * notePool.length)];
            if (!options.includes(randomNote)) {
                options.push(randomNote);
            }
        }
        
        // 打乱顺序
        return options.sort(() => Math.random() - 0.5);
    }
    
    // 检查答案（模式1）
    function checkPositionToNoteAnswer(question, userAnswer) {
        return {
            correct: userAnswer === question.correctAnswer,
            correctAnswer: question.correctAnswer
        };
    }
    
    // 检查答案（模式2）
    function checkNoteToPositionAnswer(question, selectedPositions) {
        // 检查是否所有正确位置都被选中
        const allCorrectSelected = question.correctPositions.every(correctPos =>
            selectedPositions.some(selected => 
                selected.string === correctPos.string && selected.fret === correctPos.fret
            )
        );
        
        // 检查是否有错误位置被选中
        const hasWrongSelection = selectedPositions.some(selected =>
            !question.correctPositions.some(correctPos =>
                correctPos.string === selected.string && correctPos.fret === selected.fret
            )
        );
        
        return {
            correct: allCorrectSelected && !hasWrongSelection,
            correctPositions: question.correctPositions
        };
    }
    
    // 获取所有可用的音名（用于生成按钮）
    function getAvailableNotes(includeAccidentals = true) {
        return includeAccidentals ? NOTE_NAMES.withAccidentals : NOTE_NAMES.natural;
    }
    
    // 清空题目历史（开始新练习时调用）
    function clearQuestionHistory() {
        questionHistory.mode1 = [];
        questionHistory.mode2 = [];
    }
    
    // 公开API
    return {
        getNoteAtPosition,
        findPositionsByNote,
        generatePositionToNoteQuestion,
        generateNoteToPositionQuestion,
        checkPositionToNoteAnswer,
        checkNoteToPositionAnswer,
        getAvailableNotes,
        clearQuestionHistory,
        NOTE_NAMES,
        GUITAR_TUNING
    };
})();
