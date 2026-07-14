package Entities;

import jakarta.websocket.Session;
import java.util.Objects;

// Клас який є клієнтом за його сесією
public class Client {

    private final String clientId;
    private final String userName;
    private final Session session;

    // Створює клієнта
    public Client(String clientId, String userName, Session session) {
        this.clientId = clientId;
        this.userName = userName;
        this.session = session;
    }
    public Session getSession() {
        return session;
    }

    public String getUserName() {
        return userName;
    }

    public String getClientId() {
        return clientId;
    }

    // Хеш код і equals, щоб коректно працювало у колекціях
    @Override
    public boolean equals(Object o) {
        if (o == null || getClass() != o.getClass()) return false;
        Client client = (Client) o;
        return Objects.equals(clientId, client.clientId) && Objects.equals(session, client.session);
    }

    @Override
    public int hashCode() {
        return Objects.hash(clientId, session);
    }
}
