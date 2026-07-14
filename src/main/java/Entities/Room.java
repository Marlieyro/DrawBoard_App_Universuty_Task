package Entities;

import java.util.Queue;
import java.util.concurrent.ConcurrentLinkedQueue;
import java.util.concurrent.CopyOnWriteArraySet;

// Клас який описує кімнату для клієнтів
    // В кімнаті зберігаються клієнти які в неї зайшли і історія їх дій
public class Room {

    private final String name;
    // private String roomURL;
    // Зберігання клієнтів які знаходяться в кімнаті
    private final CopyOnWriteArraySet<Client> clients;
    // Зберігання історії дій клієнтів в кімнаті
    private final Queue<ClientAction> clientActionsHistory;

    // Приватний конструктор, щоб створювати кімнати тільки через фабричний метод
    private Room(String name) {
        clients = new CopyOnWriteArraySet<>();
        clientActionsHistory = new ConcurrentLinkedQueue<>();
        this.name = name;
    }

    public Queue<ClientAction> getClientActionHistory() {
        return clientActionsHistory;
    }

    public String getName() {
        return name;
    }

    // Фабричний метод для створення кімнати TODO можливо він не потрібен
    public static Room createRoom(String name) {
        return new Room(name);
    }

    // Метод який повертає всіх клієнтів які знаходяться в кімнаті
    public CopyOnWriteArraySet<Client> getAllClients() {
        return clients;
    }
}
