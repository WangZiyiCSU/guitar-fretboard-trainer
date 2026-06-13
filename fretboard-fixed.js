// 指板绘制和交互模块（修复点击位置问题）
class Fretboard {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        
        // 指板参数
        this.stringCount = 6; // 6根弦
        this.fretCount = 24;  // 1-24品
        
        // 绘制参数
        this.padding = 60; // 左侧空间用于显示弦标签
        this.rightPadding = 40; // 右侧留白
        this.topPadding = 40;
        this.bottomPadding = 60; // 底部空间用于显示品号
        
        // 计算间距
        this.stringSpacing = (this.canvas.height - this.topPadding - this.bottomPadding) / (this.stringCount - 1);
        this.fretSpacing = (this.canvas.width - this.padding - this.rightPadding) / (this.fretCount + 1); // +1 用于0品（琴枕）
        
        // 交互状态
        this.selectedPositions = []; // 用户选中的位置
        this.highlightedPositions = []; // 需要高亮显示的位置（正确答案）
        this.clickCallback = null; // 点击回调函数
        
        // 绑定事件
        this.canvas.addEventListener('click', (e) => this.handleClick(e));
        
        // 初始绘制
        this.draw();
    }
    
    // 绘制指板
    draw() {
        const ctx = this.ctx;
        const width = this.canvas.width;
        const height = this.canvas.height;
        
        // 清空画布
        ctx.clearRect(0, 0, width, height);
        
        // 绘制指板背景
        ctx.fillStyle = '#f4e4c1';
        ctx.fillRect(0, 0, width, height);
        
        // 绘制品柱（金属条）
        // 0品（琴枕）在第一个格子左边
        ctx.strokeStyle = '#8b7355';
        ctx.lineWidth = 4; // 琴枕稍粗
        ctx.beginPath();
        ctx.moveTo(this.padding, this.topPadding);
        ctx.lineTo(this.padding, height - this.bottomPadding);
        ctx.stroke();
        
        // 1-24品
        ctx.lineWidth = 2;
        for (let fret = 1; fret <= this.fretCount; fret++) {
            const x = this.padding + fret * this.fretSpacing;
            ctx.beginPath();
            ctx.moveTo(x, this.topPadding);
            ctx.lineTo(x, height - this.bottomPadding);
            ctx.stroke();
        }
        
        // 绘制弦（最上方是1弦，最下方是6弦）
        ctx.strokeStyle = '#666';
        for (let string = 1; string <= this.stringCount; string++) {
            // string=1 是最上方，string=6 是最下方
            const y = this.topPadding + (string - 1) * this.stringSpacing;
            // 弦的粗细（低音弦更粗）
            ctx.lineWidth = 7 - string * 0.8; // 1弦最细，6弦最粗
            ctx.beginPath();
            ctx.moveTo(this.padding, y);
            ctx.lineTo(width - this.rightPadding, y);
            ctx.stroke();
        }
        
        // 绘制品位标记（圆点）- 在3、5、7、9、12、15、17、19、21、24品
        const markerFrets = [3, 5, 7, 9, 12, 15, 17, 19, 21, 24];
        ctx.fillStyle = '#333';
        // 计算指板区域的垂直中心点
        const fretboardCenterY = (this.topPadding + (height - this.bottomPadding)) / 2;
        markerFrets.forEach(fret => {
            if (fret >= 1 && fret <= 24) {
                const x = this.padding + fret * this.fretSpacing - this.fretSpacing / 2;
                // 12品和24品画两个圆点
                if (fret === 12 || fret === 24) {
                    ctx.beginPath();
                    ctx.arc(x, fretboardCenterY - 15, 6, 0, 2 * Math.PI);
                    ctx.arc(x, fretboardCenterY + 15, 6, 0, 2 * Math.PI);
                    ctx.fill();
                } else {
                    ctx.beginPath();
                    ctx.arc(x, fretboardCenterY, 6, 0, 2 * Math.PI);
                    ctx.fill();
                }
            }
        });
        
        // 绘制弦标签（最上方是1弦，最下方是6弦）
        ctx.fillStyle = '#333';
        ctx.font = '14px Arial';
        ctx.textAlign = 'right';
        for (let string = 1; string <= this.stringCount; string++) {
            const y = this.topPadding + (string - 1) * this.stringSpacing + 5;
            ctx.fillText(`${string}弦`, this.padding - 10, y);
        }
        
        // 绘制品号（1-24品）
        ctx.textAlign = 'center';
        ctx.fillStyle = '#333';
        ctx.font = '12px Arial';
        for (let fret = 1; fret <= 24; fret++) {
            const x = this.padding + fret * this.fretSpacing - this.fretSpacing / 2;
            ctx.fillText(`${fret}`, x, height - this.bottomPadding + 20);
        }
        
        // 绘制选中的位置（用户点击的）
        this.selectedPositions.forEach(pos => {
            this.drawPosition(pos.string, pos.fret, '#667eea', '◆');
        });
        
        // 绘制高亮位置（正确答案）
        this.highlightedPositions.forEach(pos => {
            this.drawPosition(pos.string, pos.fret, '#28a745', '★');
        });
    }
    
    // 绘制位置标记
    drawPosition(string, fret, color, symbol) {
        const ctx = this.ctx;
        // 计算x坐标：fret=0在padding位置，fret=1在padding+fretSpacing位置
        // 格子中心在 x = padding + fret * fretSpacing + fretSpacing/2
        const x = this.padding + fret * this.fretSpacing + this.fretSpacing / 2;
        // 计算y坐标：string=1在最上方，string=6在最下方
        const y = this.topPadding + (string - 1) * this.stringSpacing;
        
        // 绘制圆圈
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, y, 15, 0, 2 * Math.PI);
        ctx.stroke();
        
        // 绘制符号
        ctx.fillStyle = color;
        ctx.font = 'bold 20px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(symbol, x, y);
    }
    
    // 处理点击事件
    handleClick(event) {
        const rect = this.canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        
        // 计算点击的弦（最上方是1弦，最下方是6弦）
        // 使用与绘制时相同的逻辑
        const string = Math.floor((y - this.topPadding + this.stringSpacing / 2) / this.stringSpacing) + 1;
        
        // 计算点击的品（第一个格子是1品，0品是琴枕）
        // 格子范围：padding 到 padding + fretSpacing 是 0品区域（琴枕）
        // padding + fretSpacing 到 padding + 2*fretSpacing 是 1品区域
        const fret = Math.floor((x - this.padding) / this.fretSpacing);
        
        // 检查是否在有效范围内
        if (fret >= 0 && fret <= 24 && string >= 1 && string <= 6) {
            // 切换选中状态
            const index = this.selectedPositions.findIndex(pos => 
                pos.string === string && pos.fret === fret
            );
            
            if (index === -1) {
                // 添加选中位置
                this.selectedPositions.push({ string, fret });
            } else {
                // 取消选中
                this.selectedPositions.splice(index, 1);
            }
            
            // 重绘
            this.draw();
            
            // 调用回调函数
            if (this.clickCallback) {
                this.clickCallback(string, fret, index === -1);
            }
        }
    }
    
    // 设置点击回调
    setClickCallback(callback) {
        this.clickCallback = callback;
    }
    
    // 清空选中位置
    clearSelection() {
        this.selectedPositions = [];
        this.draw();
    }
    
    // 设置高亮位置（显示正确答案）
    setHighlightedPositions(positions) {
        this.highlightedPositions = positions;
        this.draw();
    }
    
    // 清空高亮
    clearHighlight() {
        this.highlightedPositions = [];
        this.draw();
    }
    
    // 获取选中的位置
    getSelectedPositions() {
        return this.selectedPositions;
    }
    
    // 调试方法：打印点击坐标和计算结果
    debugClick(x, y) {
        const string = Math.floor((y - this.topPadding + this.stringSpacing / 2) / this.stringSpacing) + 1;
        const fret = Math.floor((x - this.padding) / this.fretSpacing);
        console.log(`点击坐标: (${x.toFixed(1)}, ${y.toFixed(1)}) -> 弦: ${string}, 品: ${fret}`);
    }
}