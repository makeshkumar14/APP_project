package com.notes2quiz.controller;

import com.notes2quiz.model.QuizHistory;
import com.notes2quiz.model.QuizQuestion;
import com.notes2quiz.model.User;
import com.notes2quiz.repository.QuizHistoryRepository;
import com.notes2quiz.repository.UserRepository;
import com.notes2quiz.service.QuizGenerationService;
import com.notes2quiz.service.TextExtractionService;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.*;

@Controller
public class WebController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private QuizHistoryRepository quizHistoryRepository;

    @Autowired
    private TextExtractionService textExtractionService;

    @Autowired
    private QuizGenerationService quizGenerationService;

    @GetMapping("/")
    public String index(HttpSession session, Model model) {
        String username = (String) session.getAttribute("username");
        if (username == null) {
            return "login";
        }
        return "home";
    }

    @PostMapping("/login")
    public String login(@RequestParam String username, @RequestParam String password, HttpSession session) {
        Optional<User> userOpt = userRepository.findByUsername(username);
        if (userOpt.isEmpty()) {
            // Create new user
            User newUser = new User(username, password);
            userRepository.save(newUser);
        }
        
        session.setAttribute("username", username);
        return "redirect:/";
    }

    @GetMapping("/logout")
    public String logout(HttpSession session) {
        session.removeAttribute("username");
        return "redirect:/";
    }

    @PostMapping("/upload")
    @ResponseBody
    public Map<String, Object> uploadFiles(@RequestParam("files") List<MultipartFile> files) {
        Map<String, Object> response = new HashMap<>();
        
        try {
            String extractedText = textExtractionService.extractTextFromFiles(files);
            if (extractedText.length() < 40) {
                response.put("error", "Insufficient text extracted");
                return response;
            }
            
            response.put("text", extractedText);
            response.put("success", true);
        } catch (Exception e) {
            response.put("error", "Error processing files: " + e.getMessage());
        }
        
        return response;
    }

    @PostMapping("/generate_quiz")
    @ResponseBody
    public Map<String, Object> generateQuiz(@RequestBody Map<String, Object> request) {
        Map<String, Object> response = new HashMap<>();
        
        try {
            String text = (String) request.get("text");
            int numQuestions = (Integer) request.getOrDefault("num_questions", 12);
            String difficulty = (String) request.getOrDefault("difficulty", "medium");
            
            if (text.length() < 40) {
                response.put("error", "Insufficient text for quiz generation");
                return response;
            }
            
            List<QuizQuestion> questions = quizGenerationService.generateQuiz(text, numQuestions, difficulty);
            response.put("questions", questions);
        } catch (Exception e) {
            response.put("error", "Error generating quiz: " + e.getMessage());
        }
        
        return response;
    }

    @PostMapping("/save_quiz_result")
    @ResponseBody
    public Map<String, Object> saveQuizResult(@RequestBody Map<String, Object> request, HttpSession session) {
        Map<String, Object> response = new HashMap<>();
        
        String username = (String) session.getAttribute("username");
        if (username == null) {
            response.put("error", "Not logged in");
            return response;
        }
        
        try {
            int score = (Integer) request.getOrDefault("score", 0);
            int totalQuestions = (Integer) request.getOrDefault("total_questions", 0);
            String questionsSnapshot = (String) request.getOrDefault("questions_snapshot", "[]");
            String selectedAnswers = (String) request.getOrDefault("selected_answers", "{}");
            
            String quizId = UUID.randomUUID().toString();
            QuizHistory quizHistory = new QuizHistory(
                quizId, username, LocalDateTime.now(), score, totalQuestions, 
                questionsSnapshot, selectedAnswers
            );
            
            quizHistoryRepository.save(quizHistory);
            response.put("success", true);
            response.put("quiz_id", quizId);
        } catch (Exception e) {
            response.put("error", "Error saving quiz result: " + e.getMessage());
        }
        
        return response;
    }

    @GetMapping("/get_quiz_history")
    @ResponseBody
    public Map<String, Object> getQuizHistory(HttpSession session) {
        Map<String, Object> response = new HashMap<>();
        
        String username = (String) session.getAttribute("username");
        if (username == null) {
            response.put("error", "Not logged in");
            return response;
        }
        
        try {
            List<QuizHistory> history = quizHistoryRepository.findByUsernameOrderByTimestampDesc(username);
            response.put("history", history);
        } catch (Exception e) {
            response.put("error", "Error retrieving quiz history: " + e.getMessage());
        }
        
        return response;
    }

    @GetMapping("/download_results/{format}")
    public String downloadResults(@PathVariable String format, HttpSession session) {
        String username = (String) session.getAttribute("username");
        if (username == null) {
            return "redirect:/";
        }
        
        // This would need to be implemented based on specific requirements
        // For now, return a simple response
        return "redirect:/";
    }
}

