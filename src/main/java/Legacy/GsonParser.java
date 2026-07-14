package Legacy;

import com.google.gson.Gson;
import Entities.ClientAction;

// НЕ ВИКОРИСТОВУЄТЬСЯ
public class GsonParser {

    private static final Gson gson = new Gson();

    // Перетворює з json в мапінг класу BoardUserActivity
    // Повертає сам клас
    public static ClientAction fromJSON(String jsonStr){
        return gson.fromJson(jsonStr, ClientAction.class);
    }

    // З об'єкта перетворює в json
    private static void toJSON(Object object){
        String json = gson.toJson(object);
        System.out.println("Json toJson Log: - " + json);
    }
}
