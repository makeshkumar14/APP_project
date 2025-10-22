package com.notes2quiz.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.Map;

@Entity
@Table(name = "quiz_history")
public class QuizHistory {
    @Id
    private String id;
    
    @Column(nullable = false)
    private String username;
    
    @Column(nullable = false)
    private LocalDateTime timestamp;
    
    @Column(nullable = false)
    private int score;
    
    @Column(nullable = false)
    private int totalQuestions;
    
    @Column(columnDefinition = "TEXT")
    private String questionsSnapshot;
    
    @Column(columnDefinition = "TEXT")
    private String selectedAnswers;

    public QuizHistory() {}

    public QuizHistory(String id, String username, LocalDateTime timestamp, int score, 
                      int totalQuestions, String questionsSnapshot, String selectedAnswers) {
        this.id = id;
        this.username = username;
        this.timestamp = timestamp;
        this.score = score;
        this.totalQuestions = totalQuestions;
        this.questionsSnapshot = questionsSnapshot;
        this.selectedAnswers = selectedAnswers;
    }

    // Getters and Setters
    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public LocalDateTime getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(LocalDateTime timestamp) {
        this.timestamp = timestamp;
    }

    public int getScore() {
        return score;
    }

    public void setScore(int score) {
        this.score = score;
    }

    public int getTotalQuestions() {
        return totalQuestions;
    }

    public void setTotalQuestions(int totalQuestions) {
        this.totalQuestions = totalQuestions;
    }

    public String getQuestionsSnapshot() {
        return questionsSnapshot;
    }

    public void setQuestionsSnapshot(String questionsSnapshot) {
        this.questionsSnapshot = questionsSnapshot;
    }

    public String getSelectedAnswers() {
        return selectedAnswers;
    }

    public void setSelectedAnswers(String selectedAnswers) {
        this.selectedAnswers = selectedAnswers;
    }
}

