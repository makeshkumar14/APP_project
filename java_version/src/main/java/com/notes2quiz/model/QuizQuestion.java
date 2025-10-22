package com.notes2quiz.model;

import java.util.List;
import java.util.UUID;

public class QuizQuestion {
    private String id;
    private String question;
    private List<String> choices;
    private int answerIndex;

    public QuizQuestion() {
        this.id = UUID.randomUUID().toString();
    }

    public QuizQuestion(String question, List<String> choices, int answerIndex) {
        this();
        this.question = question;
        this.choices = choices;
        this.answerIndex = answerIndex;
    }

    // Getters and Setters
    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getQuestion() {
        return question;
    }

    public void setQuestion(String question) {
        this.question = question;
    }

    public List<String> getChoices() {
        return choices;
    }

    public void setChoices(List<String> choices) {
        this.choices = choices;
    }

    public int getAnswerIndex() {
        return answerIndex;
    }

    public void setAnswerIndex(int answerIndex) {
        this.answerIndex = answerIndex;
    }
}

