// 音名计算和题库逻辑模块
const GuitarQuiz = (() => {
    // 吉他标准调弦（从6弦到1弦）
    const GUITAR_TUNING = ['E', 'A', 'D', 'G', 'B', 'E'];
    
    // 音名映射
    const NOTE_NAMES = {
        natural: ['C', 'D', 'E', 'F', 'G', 'A', 'B'],
        withAccidentals: ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
    };
    
    // 计算指板位置对应的音名
    function getNoteAtPosition(string, fret, includeAccidentals = true) {
        // string: 1-6弦（1是最细的高E弦，6是最粗的低E弦）
        // fret: 0-24品
        const openNote = GUITAR_TUNING[6 - string]; // 转换为数组索引
        const openNoteIndex = NOTE_NAMES.withAccidentals.indexOf(openNote);
        const noteIndex = (openNoteIndex + fret) % 12;
        
        if (includeAccidentals) {
            return NOTE_NAMES.withAccidentals[noteIndex];
        } else {
            // 如果不包含变化音，返回自然音名
            return NOTE_NAMES.natural[noteIndex % 7];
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
                const noteAtPos = getNoteAtPosition(string, fret, true);
                // 检查是否匹配（考虑变化音）
                if (includeAccidentals) {
                    if (noteAtPos === note) {
                        positions.push({ string, fret });
                    }
                } else {
                    // 如果不包含变化音，只匹配自然音
                    const naturalNote = NOTE_NAMES.natural[NOTE_NAMES.withAccidentals.indexOf(noteAtPos) % 7];
                    if (naturalNote === note) {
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
        
        // 随机选择弦和品
        const string = strings[Math.floor(Math.random() * strings.length)];
        const fret = minFret + Math.floor(Math.random() * (maxFret - minFret + 1));
        
        // 计算正确答案
        const correctAnswer = getNoteAtPosition(string, fret, includeAccidentals);
        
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
        
        // 随机选择音名
        const notePool = includeAccidentals ? NOTE_NAMES.withAccidentals : NOTE_NAMES.natural;
        const note = notePool[Math.floor(Math.random() * notePool.length)];
        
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
    
    // 公开API
    return {
        getNoteAtPosition,
        findPositionsByNote,
        generatePositionToNoteQuestion,
        generateNoteToPositionQuestion,
        checkPositionToNoteAnswer,
        checkNoteToPositionAnswer,
        getAvailableNotes,
        NOTE_NAMES,
        GUITAR_TUNING
    };
})();