class WebDrawBoardApp {

    constructor() {
        // ОТРИМАННЯ ЕЛЕМЕНТІВ
        this.canvas = document.getElementById('drawBoard');
        this.canvasContext = this.canvas.getContext('2d');
        this.colorPicker = document.getElementById('colorPicker');
        this.sizeSlider = document.getElementById('sizeSlider');
        this.sizeValue = document.getElementById('sizeValue');
        this.clearButton = document.getElementById('clearButton');
        this.cursorOverlay = document.getElementById("cursor-overlay");
        this.eraserButton = document.getElementById("eraserButton");
        this.textButton = document.getElementById("textButton");
        this.fontSelect = document.getElementById("fontSelect");
        this.fontSizeInput = document.getElementById("fontSizeInput");
        this.toolbar = document.getElementById("toolbar");
        this.saveAsPngBtn = document.getElementById("saveAsPngBtn");

        this.penButton = document.getElementById("penButton");
        this.lineButton = document.getElementById("lineButton");
        this.rectButton = document.getElementById("rectButton");
        this.circleButton = document.getElementById("circleButton");

        this.chatToggleButton = document.getElementById("chat-toggle-btn");
        this.chatSidebar = document.getElementById("chat-sidebar");
        this.chatMessages = document.getElementById("chat-messages");
        this.chatInput = document.getElementById("chat-input");

        // ВСТАНОВЛЕННЯ ПОЧАТКОВОГО СТАНУ
        this.isDrawing = false;
        this.lastX = 0;
        this.lastY = 0;
        this.currentX = 0;
        this.currentY = 0;
        this.canvasSnapshot = null;

        this.drawState = {
            color: this.colorPicker.value,
            size: this.sizeSlider.value,
            tool: "pen",
            fontFamily: this.fontSelect.value,
            fontSize: this.fontSizeInput.value
        };

        this.otherCursors = {};
        this.lastCursorSendTime = 0;
        this.cursorSendInterval = 50; // ms

        this.socket = null;
        this.roomId = null;
        this.activeTextInput = null;


        // ЗАПУСК ІНІЦІАЛІЗАЦІЇ
        // Викликаємо основні методи налаштування
        try {
            this.setupWebSocket();
            this.setupCanvas();
            this.bindUIListeners();
        } catch (error) {
            console.error("Помилка під час ініціалізації додатка:", error);
            alert("Не вдалося завантажити дошку. Дивіться деталі в консолі.");
        }

        try {
            this.chatApp = new ChatApp(
                this.socket,
                this.chatToggleButton,
                this.chatSidebar,
                this.chatMessages,
                this.chatInput
            );
            this.chatApp.init();
        } catch (error) {
            console.error("Не вдалося ініціалізувати чат:", error);
        }
    }
    // КІНЕЦЬ КОНСТРУКТОРА

    setupWebSocket() {
        // Отримуємо ID кімнати з URL
        const urlParams = new URLSearchParams(window.location.search);
        this.roomId = urlParams.get('roomId');

        if (!this.roomId) {
            alert("Помилка: не вказано ID кімнати! Повернення на сторінку входу.");
            window.location.href = '/auth-to-drawBoard';
            throw new Error("Не знайдено roomId в URL");
        }

        // Формуємо URL
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const host = window.location.host;
        const wsUrl = `${protocol}//${host}/board/${this.roomId}`;
        console.log("JS - UrL formed");

        // Створюємо з'єднання
        this.socket = new WebSocket(wsUrl);
        console.log(`Підключення до ${wsUrl}...`);

        this.socket.onopen = () => {
            console.log(`WebSocket з'єднано з кімнатою: ${this.roomId}`);
        };

        this.socket.onclose = () => {
            console.log("WebSocket з'єднання закрито.");
            alert("З'єднання з сервером втрачено. Будь ласка, оновіть сторінку.");
        };

        this.socket.onerror = (error) => {
            console.error("Помилка WebSocket:", error);
        };

        // Вказуємо, що обробником onmessage є наш метод класу
        this.socket.onmessage = (event) => this.handleSocketMessage(event);
    }


    setupCanvas() {
        this.resizeCanvas();
        window.addEventListener('resize', this.resizeCanvas.bind(this));
    }

    resizeCanvas() {
        const tempCanvas = document.createElement('canvas');
        const tempCtx = tempCanvas.getContext('2d');

        // Встановлюємо йому поточні (старі) розміри
        tempCanvas.width = this.canvas.width;
        tempCanvas.height = this.canvas.height;

        // Копіюємо зображення з нашого видимого канвасу в тимчасовий
        tempCtx.drawImage(this.canvas, 0, 0);

        // Виконуємо resize
        this.canvas.width = this.canvas.clientWidth;
        this.canvas.height = this.canvas.clientHeight;

        // Відновлюємо фон та старий вміст

        // Заливаємо новим білим фоном
        this.canvasContext.fillStyle = "#ffffff";
        this.canvasContext.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Малюємо старий вміст поверх нового канвасу
        this.canvasContext.drawImage(tempCanvas, 0, 0);
    }

    bindUIListeners() {
        // ЛОГІКА МАЛЮВАННЯ
        this.canvas.addEventListener('mousedown', (e) => this.startDrawing(e));
        this.canvas.addEventListener('mousemove', (e) => this.draw(e));
        this.canvas.addEventListener('mouseup', () => this.stopDrawing());
        this.canvas.addEventListener('mouseout', () => this.stopDrawing());
        this.saveAsPngBtn.addEventListener("click", () => this.saveCanvasAsPng());
        this.penButton.addEventListener('click', () => this.setActiveTool('pen'));
        this.lineButton.addEventListener('click', () => this.setActiveTool('line'));
        this.rectButton.addEventListener('click', () => this.setActiveTool('rect'));
        this.circleButton.addEventListener('click', () => this.setActiveTool('circle'));


        // Обробник для курсорів
        this.canvas.addEventListener("mousemove", (e) => this.sendCursorMove(e));

        // ОБРОБНИКИ ДЛЯ ІНСТРУМЕНТІВ
        this.colorPicker.addEventListener('change', (e) => {
            this.drawState.color = e.target.value;
            // Ми більше не активуємо 'pen' тут

            if (this.activeTextInput){
                this.activeTextInput.style.color = this.drawState.color;
            }
        });

        this.sizeSlider.addEventListener('input', (e) => {
            this.drawState.size = e.target.value;
            this.sizeValue.textContent = e.target.value;
        });

        this.clearButton.addEventListener('click', () => {
            // Очищуємо локально
            this.canvasContext.fillStyle = "#ffffff";
            this.canvasContext.fillRect(0, 0, this.canvas.width, this.canvas.height);

            // Відправляємо команду на сервер
            const action = { type: "CLEAR_CANVAS", payload: {} };
            this.sendWebSocketMessage(action);
        });

        this.eraserButton.addEventListener("click", () => this.setActiveTool('eraser'));

        this.textButton.addEventListener("click", () => this.setActiveTool('text'));

        this.fontSelect.addEventListener("change", (e) => {
            this.drawState.fontFamily = e.target.value;
            if (this.activeTextInput) {
                this.activeTextInput.style.font = `${this.drawState.fontSize}px ${this.drawState.fontFamily}`
                this.autoResizeTextArea(this.activeTextInput);
            }
        })

        this.fontSizeInput.addEventListener("input", (e) => {
            this.drawState.fontSize = e.target.value;
            if (this.activeTextInput) {
                this.activeTextInput.style.font = `${this.drawState.fontSize}px ${this.drawState.fontFamily}`
                this.autoResizeTextArea(this.activeTextInput);
            }
        })

        this.toolbar.addEventListener("mousedown", (e) => {
            if (this.activeTextInput){
                const clickedElementTag = e.target.tagName.toLowerCase();
                const interactiveTags = ['input', 'select', 'button', 'option', 'label'];
                if (!interactiveTags.includes(clickedElementTag)) {
                    e.preventDefault();
                }
            }
        })
    }

    saveCanvasAsPng() {
        const dataURL = this.canvas.toDataURL('image/png', 1.0);
        const a = document.createElement("a");
        a.href = dataURL;
        const date = new Date().toISOString().slice(0,10);
        a.download = `drawboard_${this.roomId}_${date}.png`
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }


    // МЕТОДИ ЛОГІКИ

    drawLine(x1, y1, x2, y2, color, size) {
        this.canvasContext.beginPath();
        this.canvasContext.strokeStyle = color;
        this.canvasContext.lineWidth = size;
        this.canvasContext.lineCap = 'round';
        this.canvasContext.lineJoin = 'round';
        this.canvasContext.moveTo(x1, y1);
        this.canvasContext.lineTo(x2, y2);
        this.canvasContext.stroke();
    }

    drawShape(shape, x1, y1, x2, y2, color, size) {
        this.canvasContext.beginPath();
        this.canvasContext.strokeStyle = color;
        this.canvasContext.lineWidth = size;
        this.canvasContext.lineCap = 'round';
        this.canvasContext.lineJoin = 'round';

        switch (shape) {
            case 'line':
                this.canvasContext.moveTo(x1, y1);
                this.canvasContext.lineTo(x2, y2);
                break;
            case 'rect':
                this.canvasContext.rect(x1, y1, x2 - x1, y2 - y1);
                break;
            case 'circle':
                // Розраховуємо центр та радіуси для еліпса
                const radiusX = Math.abs(x2 - x1) / 2;
                const radiusY = Math.abs(y2 - y1) / 2;
                const centerX = x1 + (x2 - x1) / 2;
                const centerY = y1 + (y2 - y1) / 2;

                // Малюємо еліпc
                this.canvasContext.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, 2 * Math.PI);
                break;
        }
        this.canvasContext.stroke();
    }

    setActiveTool(tool) {
        this.drawState.tool = tool;
        // Список усіх кнопок-інстру
        const toolButtons = [
            this.penButton,
            this.lineButton,
            this.rectButton,
            this.circleButton,
            this.eraserButton,
            this.textButton
        ];

        // Знімаємо 'active' з усіх
        toolButtons.forEach(btn => {
            if (btn) btn.classList.remove('active');
        });

        // Додаємо 'active' тій, що потрібна
        switch (tool) {
            case 'pen':
                this.penButton.classList.add('active');
                break;
            case 'line':
                this.lineButton.classList.add('active');
                break;
            case 'rect':
                this.rectButton.classList.add('active');
                break;
            case 'circle':
                this.circleButton.classList.add('active');
                break;
            case 'eraser':
                this.eraserButton.classList.add('active');
                break;
            case 'text':
                this.textButton.classList.add('active');
                break;
        }
        console.log("Інструмент змінено на:", this.drawState.tool);
    }

    sendWebSocketMessage(data) {
        if (this.socket.readyState === WebSocket.OPEN) {
            this.socket.send(JSON.stringify(data));
        }
    }

    startDrawing(e) {
        const tool = this.drawState.tool;

        if (tool === 'text') {
            e.preventDefault();
            this.createTextInput(e.offsetX, e.offsetY);
            return;
        }

        this.isDrawing = true;
        [this.lastX, this.lastY] = [e.offsetX, e.offsetY];

        if (tool === 'pen' || tool === 'eraser') {
            const drawColor = (tool === "eraser") ? "#ffffff" : this.drawState.color;
            // Малюємо точку
            this.drawLine(this.lastX, this.lastY, this.lastX, this.lastY, drawColor, this.drawState.size);

            // Відправляємо дію DRAW_START
            const action = {
                type: "DRAW_START",
                payload: {
                    x: this.lastX,
                    y: this.lastY,
                    color: drawColor,
                    size: this.drawState.size
                }
            };
            this.sendWebSocketMessage(action);
        }
        else if (tool === 'line' || tool === 'rect' || tool === 'circle') {
            // Зберігаємо знімок канвасу для живого прев'ю
            this.canvasSnapshot = this.canvasContext.getImageData(0, 0, this.canvas.width, this.canvas.height);
        }
    }

    draw(e) {
        if (!this.isDrawing) return;

        const tool = this.drawState.tool;
        const newX = e.offsetX;
        const newY = e.offsetY;

        [this.currentX, this.currentY] = [newX, newY];

        if (tool === 'pen' || tool === 'eraser') {
            const drawColor = (tool === "eraser") ? "#ffffff" : this.drawState.color;
            this.drawLine(this.lastX, this.lastY, newX, newY, drawColor, this.drawState.size);

            // Відправляємо дію DRAW_MOVE
            const action = {
                type: "DRAW_MOVE",
                payload: {
                    x1: this.lastX,
                    y1: this.lastY,
                    x2: newX,
                    y2: newY,
                    color: drawColor,
                    size: this.drawState.size
                }
            };
            this.sendWebSocketMessage(action);

            [this.lastX, this.lastY] = [newX, newY];
        }
        else if (tool === 'line' || tool === 'rect' || tool === 'circle') {
            if (!this.canvasSnapshot) return; // На випадок помилки

            // Відновлюємо знімок, щоб стерти попередній кадр прев'ю
            this.canvasContext.putImageData(this.canvasSnapshot, 0, 0);

            // Малюємо поточний кадр "\поверх знімка
            this.drawShape(
                tool,
                this.lastX, this.lastY,      // 'last' - це точка старту
                this.currentX, this.currentY, // 'current' - це поточна точка
                this.drawState.color, this.drawState.size
            );
        }
    }


    stopDrawing() {
        if (!this.isDrawing) return;
        this.isDrawing = false;

        const tool = this.drawState.tool;

        if (tool === 'line' || tool === 'rect' || tool === 'circle') {
            if (!this.canvasSnapshot) return;

            // Відновлюємо знімок
            this.canvasContext.putImageData(this.canvasSnapshot, 0, 0);

            // Малюємо фінальну фігуру, використовуючи збережені this.currentX/Y
            this.drawShape(
                tool,
                this.lastX, this.lastY,      // 'last' - це точка старту
                this.currentX, this.currentY, // 'current' - це фінальна точка
                this.drawState.color, this.drawState.size
            );

            // Відправляємо одну дію на сервер
            const action = {
                type: "DRAW_SHAPE",
                payload: {
                    shape: tool,
                    x1: this.lastX,
                    y1: this.lastY,
                    x2: this.currentX,  // Використовуємо збережені
                    y2: this.currentY,  // Використовуємо збережені
                    color: this.drawState.color,
                    size: this.drawState.size
                }
            };
            this.sendWebSocketMessage(action);

            this.canvasSnapshot = null;
        }
        // Для 'pen' та 'eraser' нічого робити не треба
    }

    autoResizeTextArea(textarea) {
        textarea.style.height = "auto";
        textarea.style.height = (textarea.scrollHeight) + "px";
        textarea.style.width = "auto";
        textarea.style.width = (textarea.scrollWidth + 2) + "px";

    }

    createTextInput(x, y){
        const textarea = document.createElement("textarea");
        textarea.className = "text-input-overlay";
        textarea.style.font = `${this.drawState.fontSize}px ${this.drawState.fontFamily}`;
        textarea.style.color = this.drawState.color;
        textarea.style.width = "100px";
        // textarea.placeholder = "Write tcxt"
        const canvasOffSetX = this.canvas.offsetLeft;
        const canvasOffSetY = this.canvas.offsetTop;

        const yOffset = y + canvasOffSetY - (parseInt(this.drawState.fontSize) / 2);
        textarea.style.left = (x + canvasOffSetX) + "px";
        textarea.style.top = yOffset + "px";

        textarea.addEventListener("blur", () => {
            this.finalizeText(textarea, x, y);
        })

        textarea.addEventListener("keydown", (e) => {
            if (e.key === "Enter" && !e.shiftKey){
                e.preventDefault()
                this.finalizeText(textarea, x, y)
            }
        })

        textarea.addEventListener("input", () => {
            this.autoResizeTextArea(textarea);
        })

        this.canvas.parentElement.appendChild(textarea);
        textarea.focus();
        this.activeTextInput = textarea;
    }

    finalizeText(inputElement, x, y){
        const text = inputElement.value;

        if (!text) {
            inputElement.remove();
            return;
        }

        this.drawText(
            text,
            x,
            y,
            this.drawState.color,
            this.drawState.fontFamily,
            this.drawState.fontSize
        );

        const action = {
            type: "CREATE_TEXT", // Наш новий тип дії
            payload: {
                text: text,
                x: x,
                y: y,
                color: this.drawState.color,
                font: this.drawState.fontFamily,
                size: this.drawState.fontSize
            }
        };
        this.sendWebSocketMessage(action);
        inputElement.remove();

        this.activeTextInput = null;
    }

    drawText(text, x, y, color, font, size){
        this.canvasContext.font = `${size}px ${font}`;
        this.canvasContext.fillStyle = color;
        this.canvasContext.textBaseline = "top";
        this.canvasContext.textAlign = "left";

        const lineHeight = parseInt(size) + 1.2;
        const lines = text.split("\n");
        lines.forEach((line, index) => {
            const yPos = y + (index * lineHeight);
            this.canvasContext.fillText(line, x, yPos);
        })
    }

    sendCursorMove(e) {
        const now = Date.now();
        if (now - this.lastCursorSendTime < this.cursorSendInterval) {
            return;
        }
        this.lastCursorSendTime = now;

        const action = {
            type: "CURSOR_MOVE",
            payload: {
                x: e.offsetX,
                y: e.offsetY
            }
        };
        this.sendWebSocketMessage(action);
    }

    handleSocketMessage(event) {
        let message;
        try {
            message = JSON.parse(event.data);
        } catch (error) {
            console.error("Не вдалося розпарсити JSON від сервера:", event.data);
            return;
        }

        // ОБРОБКА ІСТОРІЇ
        if (Array.isArray(message)) {
            console.log(`Отримано історію з ${message.length} дій.`);
            message.forEach(actionJson => {
                let actionObject;
                try {
                    // Історія зберігається як рядки, тому парсимо ще раз
                    actionObject = JSON.parse(actionJson);
                } catch (e) {
                    // ...або бекенд вже віддав їх як об'єкти
                    // Якщо так, просто використовуємо.
                    actionObject = (typeof actionJson === 'string') ? JSON.parse(actionJson) : actionJson;
                }

                try {
                    if (actionObject.type === "CHAT_MESSAGE") {
                        // Якщо це чат з історії
                        this.chatApp.addMessageToUI(
                            null, // Немає імені відправника в історії
                            actionObject.payload.text,
                            true // Позначка "isHistory"
                        );
                    } else {
                        // Інакше - це дія малювання
                        this.executeDrawAction(actionObject);
                    }
                } catch (e) {
                    console.error("Не вдалося обробити дію з історії:", actionObject, e);
                }
            });

            // ОБРОБКА ЖИВИХ ПОВІДОМЛЕНЬ
        } else if (typeof message === 'object' && message !== null) {

            // КОНВЕРТ
            if (message.senderId && message.action) {
                const { type } = message.action;

                if (type === "CURSOR_MOVE") {
                    this.handleCursorMove(message.senderId, message.senderName, message.action.payload);

                } else if (type === "CHAT_MESSAGE") {
                    // Це живе повідомлення чату
                    this.chatApp.addMessageToUI(
                        message.senderName,
                        message.action.payload.text,
                        false // Не історія
                    );

                } else if (type === "USER_LEFT") {
                    this.removeCursor(message.senderId);
                }

                // СИРА ДІЯ Малювання
            } else {
                this.executeDrawAction(message);
            }

        } else {
            console.warn("Отримано невідомий тип повідомлення:", message);
        }
    }

    executeDrawAction(action) {
        const { type, payload } = action;

        if (!payload) {
            console.warn("Отримано дію без 'payload':", action);
            return;
        }

        switch (type) {
            case "DRAW_START":
                this.drawLine(payload.x, payload.y, payload.x, payload.y, payload.color, payload.size);
                break;
            case "DRAW_MOVE":
                this.drawLine(payload.x1, payload.y1, payload.x2, payload.y2, payload.color, payload.size);
                break;
            case "CLEAR_CANVAS":
                this.canvasContext.fillStyle = "#ffffff";
                this.canvasContext.fillRect(0, 0, this.canvas.width, this.canvas.height);
                break;
            case "CREATE_TEXT":
                this.drawText(
                    payload.text,
                    payload.x,
                    payload.y,
                    payload.color,
                    payload.font,
                    payload.size
                );
                break;
            case "DRAW_SHAPE":
                this.drawShape(
                    payload.shape,
                    payload.x1,
                    payload.y1,
                    payload.x2,
                    payload.y2,
                    payload.color,
                    payload.size
                );
                break;
            default:
                console.warn(`Невідомий тип дії: ${type}`);
        }
    }

    handleCursorMove(senderId, senderName, payLoad) {
        if (!this.otherCursors[senderId]) {
            const cursorDiv = document.createElement("div");
            cursorDiv.className = "cursor-dot";
            cursorDiv.setAttribute("data-name", senderName);
            this.cursorOverlay.appendChild(cursorDiv);
            this.otherCursors[senderId] = cursorDiv;
        }

        const cursorDiv = this.otherCursors[senderId];
        cursorDiv.style.transform = `translate(${payLoad.x}px, ${payLoad.y}px)`;
    }

    removeCursor(senderId) {
        const cursorDiv = this.otherCursors[senderId];
        if (cursorDiv) {
            cursorDiv.remove();
            delete this.otherCursors[senderId];
        }
    }
}


// ТОЧКА ВХОДУ
document.addEventListener('DOMContentLoaded', () => {
    // Створюємо єдиний екземпляр нашого додатку.
    // Вся логіка запускається всередині конструктора класу.
    new WebDrawBoardApp();
});