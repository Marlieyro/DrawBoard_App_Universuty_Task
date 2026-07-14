package serverEndPoint;

import Entities.Client;
import jakarta.websocket.*;
import jakarta.websocket.server.PathParam;
import jakarta.websocket.server.ServerEndpoint;
import java.io.IOException;

@ServerEndpoint(value = "/board/{roomId}",
        configurator = ServletWebSocketConfigurator.class)
public class DrawBoardEndPoint {

    // Менеджер кімнат який надає методи для роботи WebSocket ендпоінта з кімнатами
    private final RoomManager roomManager = RoomManager.getInstance();

    @OnOpen
    public void onOpen(Session session, @PathParam("roomId") String roomId) throws IOException {
        System.out.println("(onOpen) Someone joined to WS");
         if (!session.isOpen() || roomId == null) {
            session.close();
            return;
        }

        // Конвертуємо сесію у клієнта
        Client client = roomManager.createNewClientFromSession(session);

        // Додаємо клієнта у кімнату
        roomManager.addClientToRoom(client, roomId);

        // Відправляємо клієнту всі попередні повідомлення у кімнаті
        System.out.println("(onOpen) Broadcasting message");
        roomManager.broadcastMessagesToNewClient(client);
    }

    @OnClose
    public void onClose(Session session) {
        //TODO
        roomManager.clientLeftTheRoom(roomManager.getClientFromSession(session));
    }

    @OnMessage
    public void onMessage(String message, Session session) {
        if (!session.isOpen() && message == null) { return; }

        // Конвертуємо сесію у клієнта
        Client client = roomManager.getClientFromSession(session);

        // Обробляємо повідомлення клієнта
        roomManager.processIncomingMessage(client, message);
    }

    @OnError
    public void onError(Session session, Throwable error) {
        error.printStackTrace();
    }
}
