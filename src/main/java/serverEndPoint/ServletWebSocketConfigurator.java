package serverEndPoint;

import jakarta.servlet.http.HttpSession;
import jakarta.websocket.HandshakeResponse;
import jakarta.websocket.server.HandshakeRequest;
import jakarta.websocket.server.ServerEndpointConfig;

// Клас для конфігурації WebSocket ендпоінта з можливістю доступу до HTTP сесії
    // він перехоплює хендшейк запит і додає атрибути з HTTP сесії в пропертіс WebSocket сесії клієнта
public class ServletWebSocketConfigurator extends ServerEndpointConfig.Configurator {

    // TODO змінні userName and userId можливо треба перенести змінні
    @Override
    public void modifyHandshake (ServerEndpointConfig config, HandshakeRequest req, HandshakeResponse resp) {
        // Перехоплення HTTP сесії
        HttpSession httpSession = (HttpSession) req.getHttpSession();

        if (httpSession != null){
            // Беремо атрибути з тої сесії
            String name = httpSession.getAttribute("userName").toString();
            String roomId = httpSession.getAttribute("roomId").toString();

            // Додаємо їх в пропертіс WebSocket сесії клієнта
            config.getUserProperties().put("userName", name);
            config.getUserProperties().put("roomId", roomId);
        } else {
            System.out.println("HTTP session is null during WebSocket handshake.");
        }
        super.modifyHandshake(config, req, resp);
    }
}
