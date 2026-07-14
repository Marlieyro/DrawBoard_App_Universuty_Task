package Entities;

public class ClientAction {

    private int actionId;
    private String action;
    private final String clientID;

    // Метод який повертає Builder, щоб будувати об'єкт ClientAction
    public static Builder builder(){
        return new Builder();
    }

    private ClientAction(String clientID){
        this.clientID = clientID;
    }

    // Конструктор який викликається з Builder`a
    private ClientAction(int actionId, String action, String clientID) {
        this.actionId = actionId;
        this.action = action;
        this.clientID = clientID;
    }

    public String getAction() {
        return action;
    }

    @Override
    public String toString() {
        return "SessionAction{" +
                "actionId=" + actionId +
                ", action='" + action + '\'' +
                '}';
    }

    // Патерн Builder який будує дію на основі json
    public static class Builder {
        private int actionId;
        private String action;
        private String clientID;

        public Builder actionId(int actionId){
            this.actionId = actionId;
            return this;
        }

        public Builder action(String action){
            this.action = action;
            return this;
        }

        public Builder clientID(String clientID){
            this.clientID = clientID;
            return this;
        }

        // Метод який будує об`єкт ClientAction
        public ClientAction build(){
            return new ClientAction(actionId, action, clientID);
        }
    }
}
