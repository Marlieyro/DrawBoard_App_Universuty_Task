package servlets;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;

// Сервлет для аутентифікації користувача перед тим як він потрапить на дошку
    // На doGet відправляє на сторінку аутентифікації
    // На doPost приймає дані з форми аутентифікації
@WebServlet("/auth-to-drawBoard")
public class AuthServlet extends HttpServlet {

    @Override
    public void init() throws ServletException {
        super.init();
    }

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        // Логуємо чи є сесія від запиту
        if (req.getSession(false) == null) {
            System.out.println("no session log");
        }

        // Отримання сесії, якщо її немає - створюється нова, пусті параметри це true за замовчуванням
        HttpSession session = req.getSession();
        System.out.println("Session ID logging: " + session.getId());

        // Перенаправлення на головну сторінку HTML там буде відбуватись реєстрація
        req.getRequestDispatcher("/pages/authentication/auth.html").forward(req,resp);


        //String destination = req.getContextPath() + "/pages/authentication/auth.html";
        // Кажемо браузеру перейти на цей URL
        //resp.sendRedirect(destination);
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        if (req.getSession(false) == null) {
            System.out.println("no session log exist");
            return;
        }

        req.setCharacterEncoding("UTF-8");
        // Отримуємо з форми наші параметри,
            // Наприклад, <input name="name">
        String userName = req.getParameter("userName");
        String roomId = req.getParameter("roomId");

        // Отримуємо сесію і записуємо туди наші параметри
            // які будуть використані у ServletWebSocketConfigurator
        HttpSession session = req.getSession();
        session.setAttribute("userName", userName);
        session.setAttribute("roomId", roomId);

        //req.setAttribute("userName", userName);
       // req.setAttribute("roomId", roomId);

        // Редірект, міняємо URL на сторінку дошки за певним roomId
        String dest = req.getContextPath() + "/pages/board/board.html?roomId=" + roomId;
        resp.sendRedirect(dest);
    }
}
