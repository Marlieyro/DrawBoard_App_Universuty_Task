package serverEndPoint;

import Entities.Client;
import Entities.ClientAction;
import Entities.Room;
import com.google.gson.JsonParser;
import jakarta.websocket.Session;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

// TODO змінні userName and userId можливо треба перенести змінні

// Головний кируючий клас для роботи з кімнатами, і клієнтами на сервері
public class RoomManager {

    // Singleton клас який управляє кімнатами, і клієнтами на сервері
    private static final RoomManager INSTANCE = new RoomManager();

    // Колекція яка зберігає усі кімнати на сервері, ключ це roomId яке є у Session
    private static final ConcurrentMap<String, Room> ROOMS = new ConcurrentHashMap<>();

    // Колекція яка зберігає усіх клієнтів на сервері. Спрощує пошук клієнта, в основному
        // для конвертації Session у Client
    private static final ConcurrentMap<Session, Client> ALL_SERVER_CLIENTS_BY_SESSION = new ConcurrentHashMap<>();

    // Конструктор сінглтона і метод отримання для створення Менеджера
    private RoomManager() {}

    public static RoomManager getInstance() { return INSTANCE; }

    public Client getClientFromSession (Session session) {
        return ALL_SERVER_CLIENTS_BY_SESSION.get(session);
    }

    // Конвертуємо сесію у Client.class, бо ми працюємо з Client, а не з Session
    public Client createNewClientFromSession(Session session) {
        if (session == null) {
            System.out.println("Session is null, cannot create Client.");
            return null;
        }

        // Якщо у сесії нема імені, створюємо дефолтне
        if (!session.getUserProperties().containsKey("userName")
                || session.getUserProperties().get("userName") == null) {
            // Генеруємо дефолтне і`мя
            System.out.println("generic default name");
            session.getUserProperties().put("userName", "Guest_"
                    + UUID.randomUUID().toString().substring(0, 8));
        }

        return new Client(session.getId(),
                session.getUserProperties().get("userName").toString(),
                session);
    }

    // Додаємо клієнта у кімнату, і створюємо кімнату якщо її немає
    public void addClientToRoom(Client client, String roomId) {

        // Якщо такої кімнати немає, створюємо її, і додаємо клієнта (уже створеного)
        if (!ROOMS.containsKey(roomId)) {
            System.out.println("(addClientToRoom)Room does not exist! Creating...");
            Room newRoom = Room.createRoom(roomId);
            ROOMS.put(roomId, newRoom);
            newRoom.getAllClients().add(client);
            System.out.println("(addClientToRoom) Client was added to room " + roomId);
            ALL_SERVER_CLIENTS_BY_SESSION.put(client.getSession(), client);
        } else {
            // Якщо кімната є, просто додаємо клієнта
            ROOMS.get(roomId).getAllClients().add(client);
            System.out.println("(addClientToRoom) Room already exist adding " + client + "to -" + roomId);
            // Також додаємо клієнта у мапу усіх клієнтів сервера
            ALL_SERVER_CLIENTS_BY_SESSION.put(client.getSession(), client);
        }
        // Додаємо roomId до Property сесії клієнта
        client.getSession().getUserProperties().put("roomId", roomId);

        System.out.println(ROOMS.get(roomId).getAllClients());
        System.out.println("Log: " + client + " added to room - " + roomId);
        //boards.computeIfAbsent(roomId, k -> new CopyOnWriteArraySet<>()).add(session);
    }

    // Коли хтось надсилає повідомлення воно автоматично шлеться іншим
    public void broadcastMessageToRoom(Client client, String message) {
        String roomId = defineRoomId(client.getSession());

        System.out.println("ID room: " + roomId);

        Set<Client> clients = ROOMS.get(roomId).getAllClients();

        System.out.println("Session List: " + clients);
        for (Client c : clients) {
            if (c.equals(client)) {
                continue; // Пропускаємо відправника
            }
            if (c.getSession().isOpen())
                c.getSession().getAsyncRemote().sendText(message);
        }
    }

    // Записуємо дію клієнта в історію кімнати в Queue
    public void recordClientAction(Client client, String actionMsg) {
        // Отримали клієнта з кімнати
        Room room = ROOMS.get(defineRoomId(client.getSession()));
        // Створюємо дію клієнта
        ClientAction clientAction = ClientAction.builder()
                .action(actionMsg)
                .clientID(client.getClientId())
                .build();
        // Додали дію в історію кімнати, тут використовується Queue
        room.getClientActionHistory().add(clientAction);
        // Логи
        System.out.println("Action added to history. Total actions: " + room.getClientActionHistory().size());
    }

    // Відсилає усі повідомлення з історії кімнати новому клієнту, json формат
    public void broadcastMessagesToNewClient (Client client) {
        // Отримуємо сесію з клієнта і відсилаємо усі повідомлення з історії кімнати
        client.getSession()
                .getAsyncRemote()
                .sendText(assembleAllMessagesInOneJson(client));
        System.out.println("(broadcastMessagesToNewClient) Msg was sent to new Client");
    }

    // Збирає усі повідомлення з історії кімнати в один JSON масив
    private String assembleAllMessagesInOneJson(Client client) {
        Room room = ROOMS.get(defineRoomId(client.getSession()));
        // Отримуємо історію дій клієнтів у кімнаті у Queue
        Queue<ClientAction> clientActionHistory = room.getClientActionHistory();

        if (clientActionHistory.isEmpty()) {
            System.out.println("Client action history is empty.");
            return "[]";
        }

        // Тимчасовий Ліст
        List<String> historyActions = new ArrayList<>(clientActionHistory.size());

        // Проходимо по черзі по усім діям і додаємо їх у Ліст, щоб потім зібрати в JSON масив
        for (ClientAction clientAction : clientActionHistory) {
            historyActions.add(clientAction.getAction());
        }
        System.out.println("(assembleAllMessagesInOneJson) Massages ready");
        // String name = "[" + String.join(",", historyActions) + "]"; ФОРМУЄМО JSON МАСИВ
        return "[" + String.join(",", historyActions) + "]";
    }

    // TODO + якщо це був останній клієнт кімнати, кімнату треба видалити
    public void clientLeftTheRoom(Client client) {
        ALL_SERVER_CLIENTS_BY_SESSION.remove(client.getSession());
        // TODO мені находить сесія я її перетворю в Client, а потім цим рядком назад у Session
        ROOMS.get(defineRoomId(client.getSession())).getAllClients().remove(client);

        System.out.println("LOG: rooms =  " + ROOMS);
        System.out.println("LOG: all_sessions " + ALL_SERVER_CLIENTS_BY_SESSION);
    }

    //
    public String createEnvelope (Client client, String rawAction) {
        // Створює таке повідомлення:
        // {
        // "senderId" :
        // "senderName" :
        // "action" :
        // }
        return String.format("{\"senderId\": \"%s\", \"senderName\": \"%s\", \"action\": %s}",
                client.getClientId(),
                client.getUserName(),
                rawAction);
    }
    // Допоміжний метод для парсингу, щоб отримати тип повідомлення
    private String parseSpecificJsonMsg(String msg) {
        // Парсимо повідомлення яке прийшло на сервер
       return new JsonParser().parse(msg).getAsJsonObject() // TODO
                .get("type").getAsString();
    }

    // Головний обробник вхідних повідомлень.
        // Все що проходить на сервер від клієнтів обробляється в цьому методі
            // Метод використовує внутрішні методи для обробки
    public void processIncomingMessage(Client fromClient, String msg) {
        // Якщо повідомлення має якийсь тип, метод діє згідно з типом.
            // Якщо типу нема, то просто надсилає всім і запам'ятовує
        switch (parseSpecificJsonMsg(msg)) {
            case "CURSOR_MOVE":
                // Формуємо json і розкидаємо усім клієнтам, не потребує запису
                broadcastMessageToRoom(fromClient,
                        createEnvelope(fromClient, msg));
                break;
            case "CHAT_MESSAGE":
                // Формуємо json і розкидаємо усім клієнтам + записуємо
                broadcastMessageToRoom(fromClient,
                        createEnvelope(fromClient, msg));
                recordClientAction(fromClient, msg);
                break;
            default:
                broadcastMessageToRoom(fromClient, msg);
                recordClientAction(fromClient, msg);
                break;
        }
    }

    private String defineRoomId(Session session) { return session.getUserProperties().get("roomId").toString(); }
}
