class ChatApp {

    constructor(socket, toggleButton, sidebar, messagesContainer, input) {
        this.socket = socket;
        this.toggleButton = toggleButton;
        this.sidebar = sidebar;
        this.messagesContainer = messagesContainer;
        this.input = input;
    }

    init() {
        this.toggleButton.addEventListener('click', () => this.toggleChat());
        this.input.addEventListener('keydown', (e) => this.handleInput(e));
        console.log("ChatApp ініціалізовано.");
    }

    toggleChat() {
        this.sidebar.classList.toggle('open');
    }

    handleInput(e) {
        if (e.key === 'Enter') {
            const text = this.input.value;
            if (text.trim()) {
                const chatAction = {
                    type: "CHAT_MESSAGE",
                    payload: {
                        text: text.trim()
                    }
                };
                if (this.socket.readyState === WebSocket.OPEN) {
                    this.socket.send(JSON.stringify(chatAction));
                }

                this.input.value = '';
            }
        }
    }

    addMessageToUI(senderName, text, isHistory = false) {
        const msgDiv = document.createElement('div');
        msgDiv.className = 'chat-msg';

        let senderTag = '';

        if (isHistory) {
            msgDiv.classList.add('history');
            senderTag = `<span class="sender-name">Історія</span>`;
        } else {
            senderTag = `<span class="sender-name">${senderName}</span>`;
        }

        msgDiv.innerHTML = ` ${senderTag} <span class="msg-text">${text}</span> `;

        this.messagesContainer.appendChild(msgDiv);

        // Автоматично прокручуємо вниз
        this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
    }
}