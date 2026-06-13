// 和弦数据库和计算逻辑模块
const GuitarChords = (() => {
    // 三和弦类型定义
    const TRIAD_TYPES = {
        major: {
            name: '大三和弦',
            symbol: '',
            intervals: [0, 4, 7], // 根音、大三度、纯五度
            color: '#28a745'
        },
        minor: {
            name: '小三和弦',
            symbol: 'm',
            intervals: [0, 3, 7], // 根音、小三度、纯五度
            color: '#007bff'
        },
        diminished: {
            name: '减三和弦',
            symbol: 'dim',
            intervals: [0, 3, 6], // 根音、小三度、减五度
            color: '#dc3545'
        }
    };
    
    // 音名到半音数的映射
    const NOTE_TO_SEMITONE = {
        'C': 0, 'C#': 1, 'D': 2, 'D#': 3, 'E': 4,
        'F': 5, 'F#': 6, 'G': 7, 'G#': 8, 'A': 9,
        'A#': 10, 'B': 11
    };
    
    // 半音数到音名的映射
    const SEMITONE_TO_NOTE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    
    // 调的音阶（大调音阶）
    const SCALE_NOTES = {
        'C': ['C', 'D', 'E', 'F', 'G', 'A', 'B'],
        'G': ['G', 'A', 'B', 'C', 'D', 'E', 'F#'],
        'D': ['D', 'E', 'F#', 'G', 'A', 'B', 'C#'],
        'A': ['A', 'B', 'C#', 'D', 'E', 'F#', 'G#'],
        'E': ['E', 'F#', 'G#', 'A', 'B', 'C#', 'D#'],
        'F': ['F', 'G', 'A', 'Bb', 'C', 'D', 'E']
    };
    
    // 计算音名加上半音偏移后的音名
    function transposeNote(note, semitones) {
        const normalizedNote = note.replace('b', '#'); // 简化处理，Bb -> A#
        const baseIndex = SEMITONE_TO_NOTE.indexOf(normalizedNote);
        if (baseIndex === -1) return note;
        
        const newIndex = (baseIndex + semitones) % 12;
        return SEMITONE_TO_NOTE[newIndex];
    }
    
    // 获取和弦的组成音
    function getChordNotes(root, type) {
        const triadType = TRIAD_TYPES[type];
        if (!triadType) return [];
        
        return triadType.intervals.map(interval => {
            return transposeNote(root, interval);
        });
    }
    
    // 查找和弦在指板上的位置（限制在1-3弦或1-4弦）
    function findChordPositions(root, type, settings = {}) {
        const strings = settings.strings || [1, 2, 3]; // 默认1-3弦
        const minFret = settings.minFret || 0;
        const maxFret = settings.maxFret || 12;
        
        const chordNotes = getChordNotes(root, type);
        const positions = [];
        
        // 遍历所有弦和品
        strings.forEach(string => {
            for (let fret = minFret; fret <= maxFret; fret++) {
                // 使用GuitarQuiz模块计算该位置的音名
                const noteAtPos = GuitarQuiz.getNoteAtPosition(string, fret, true);
                
                // 检查是否是和弦组成音
                if (chordNotes.includes(noteAtPos)) {
                    positions.push({
                        string: string,
                        fret: fret,
                        note: noteAtPos
                    });
                }
            }
        });
        
        return positions;
    }
    
    // 生成和弦练习题目
    function generateChordQuestion(settings) {
        // 选择根音（根据调）
        const key = settings.key || 'C';
        const scaleNotes = SCALE_NOTES[key] || SCALE_NOTES['C'];
        const root = scaleNotes[Math.floor(Math.random() * scaleNotes.length)];
        
        // 选择和弦类型
        const availableTypes = settings.chordTypes || ['major', 'minor'];
        const type = availableTypes[Math.floor(Math.random() * availableTypes.length)];
        
        const triadType = TRIAD_TYPES[type];
        const chordName = root + triadType.symbol;
        
        // 查找和弦位置
        const chordPositions = findChordPositions(root, type, settings);
        
        // 按弦分组，选择每个弦上最容易按的位置
        const optimizedPositions = optimizeChordPositions(chordPositions, root, type);
        
        return {
            type: 'triad',
            question: `请选择 ${chordName} ${triadType.name} 的位置`,
            chordName: chordName,
            root: root,
            chordType: type,
            correctPositions: optimizedPositions,
            allPositions: chordPositions
        };
    }
    
    // 优化和弦位置（选择和弦的常见按法）
    function optimizeChordPositions(positions, root, type) {
        // 简化版：按弦分组，每组选择一个位置
        const positionsByString = {};
        
        positions.forEach(pos => {
            if (!positionsByString[pos.string]) {
                positionsByString[pos.string] = [];
            }
            positionsByString[pos.string].push(pos);
        });
        
        // 为每个弦选择一个位置（选择品数较小的）
        const optimized = [];
        Object.keys(positionsByString).forEach(string => {
            const stringPositions = positionsByString[string];
            // 按品数排序
            stringPositions.sort((a, b) => a.fret - b.fret);
            // 选择前3个位置
            optimized.push(...stringPositions.slice(0, 3));
        });
        
        return optimized;
    }
    
    // 检查和弦答案
    function checkChordAnswer(question, selectedPositions) {
        const correctPositions = question.correctPositions;
        
        // 检查是否选中了足够多的正确位置
        const correctSelected = selectedPositions.filter(selected =>
            correctPositions.some(correct =>
                correct.string === selected.string && correct.fret === selected.fret
            )
        );
        
        // 检查是否有错误位置被选中
        const wrongSelected = selectedPositions.filter(selected =>
            !correctPositions.some(correct =>
                correct.string === selected.string && correct.fret === selected.fret
            )
        );
        
        // 计算正确率
        const requiredCount = Math.min(correctPositions.length, 3); // 至少选3个位置
        const isCorrect = correctSelected.length >= requiredCount && wrongSelected.length === 0;
        
        return {
            correct: isCorrect,
            correctSelected: correctSelected.length,
            required: requiredCount,
            correctPositions: correctPositions,
            message: isCorrect ? '正确！' : `需要选择 ${requiredCount} 个正确位置，你选对了 ${correctSelected.length} 个`
        };
    }
    
    // 获取所有和弦类型
    function getTriadTypes() {
        return TRIAD_TYPES;
    }
    
    // 公开API
    return {
        TRIAD_TYPES,
        SCALE_NOTES,
        getChordNotes,
        findChordPositions,
        generateChordQuestion,
        checkChordAnswer,
        getTriadTypes,
        transposeNote
    };
})();