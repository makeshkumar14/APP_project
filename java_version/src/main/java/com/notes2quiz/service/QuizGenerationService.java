package com.notes2quiz.service;

import com.notes2quiz.model.QuizQuestion;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class QuizGenerationService {

    private static final Set<String> STOP_WORDS = Set.of(
        "the", "a", "an", "and", "or", "but", "if", "then", "else", "when", "where",
        "how", "what", "why", "to", "of", "in", "on", "for", "with", "by", "as",
        "at", "from", "that", "this", "these", "those", "is", "are", "was", "were",
        "be", "been", "being", "it", "its", "their", "there", "we", "you", "they",
        "he", "she", "i"
    );

    public List<QuizQuestion> generateQuiz(String text, int numQuestions, String difficulty) {
        List<String> sentences = splitIntoSentences(text);
        List<String> allKeywords = sentences.stream()
                .flatMap(sentence -> extractKeywords(sentence).stream())
                .collect(Collectors.toList());
        Set<String> uniqueKeywords = new HashSet<>(allKeywords);

        List<QuizQuestion> questions = new ArrayList<>();
        Set<String> usedQuestions = new HashSet<>();

        // Weight sentences by difficulty
        List<String> sourceSentences = getSentencesByDifficulty(sentences, difficulty);

        // Generate cloze questions
        for (String sentence : sourceSentences) {
            if (questions.size() >= numQuestions) break;
            QuizQuestion question = createClozeQuestion(sentence, new ArrayList<>(uniqueKeywords));
            if (question != null && !usedQuestions.contains(question.getQuestion())) {
                usedQuestions.add(question.getQuestion());
                questions.add(question);
            }
        }

        // Generate fact questions
        for (String sentence : sourceSentences) {
            if (questions.size() >= numQuestions) break;
            QuizQuestion question = createFactQuestion(sentence, new ArrayList<>(uniqueKeywords));
            if (question != null && !usedQuestions.contains(question.getQuestion())) {
                usedQuestions.add(question.getQuestion());
                questions.add(question);
            }
        }

        // Generate term fit questions
        while (questions.size() < numQuestions) {
            QuizQuestion question = createTermFitQuestion(new ArrayList<>(uniqueKeywords));
            if (question == null) break;
            if (!usedQuestions.contains(question.getQuestion())) {
                usedQuestions.add(question.getQuestion());
                questions.add(question);
            }
        }

        return questions;
    }

    private List<String> splitIntoSentences(String text) {
        return Arrays.stream(text.split("[.!?]+\\s+"))
                .map(String::trim)
                .filter(s -> s.length() > 20)
                .collect(Collectors.toList());
    }

    private List<String> extractKeywords(String sentence) {
        return Arrays.stream(sentence.toLowerCase().split("\\s+"))
                .map(word -> word.replaceAll("[^a-zA-Z]", ""))
                .filter(word -> word.length() > 3 && !STOP_WORDS.contains(word))
                .collect(Collectors.toList());
    }

    private List<String> getSentencesByDifficulty(List<String> sentences, String difficulty) {
        List<String> scoredSentences = new ArrayList<>(sentences);
        scoredSentences.sort(Comparator.comparing(String::length));

        int third = scoredSentences.size() / 3;
        switch (difficulty) {
            case "easy":
                return scoredSentences.subList(0, third);
            case "hard":
                return scoredSentences.subList(2 * third, scoredSentences.size());
            default: // medium
                return scoredSentences.subList(third, 2 * third);
        }
    }

    private QuizQuestion createClozeQuestion(String sentence, List<String> vocabularyPool) {
        List<String> keywords = extractKeywords(sentence);
        String keyword = mostSalientKeyword(keywords);
        if (keyword == null) return null;

        String blanked = sentence.replaceAll("(?i)" + Pattern.quote(keyword), "____");
        List<String> distractors = vocabularyPool.stream()
                .filter(w -> !w.equals(keyword))
                .collect(Collectors.toList());
        Collections.shuffle(distractors);
        distractors = distractors.subList(0, Math.min(3, distractors.size()));

        List<String> choices = new ArrayList<>(distractors);
        choices.add(keyword);
        Collections.shuffle(choices);

        int answerIndex = choices.indexOf(keyword);
        return new QuizQuestion("Fill in the blank: " + blanked, choices, answerIndex);
    }

    private QuizQuestion createFactQuestion(String sentence, List<String> vocabularyPool) {
        List<String> keywords = extractKeywords(sentence);
        String keyword = mostSalientKeyword(keywords);
        if (keyword == null) return null;

        List<String> distractors = vocabularyPool.stream()
                .filter(w -> !w.equals(keyword))
                .collect(Collectors.toList());
        Collections.shuffle(distractors);
        distractors = distractors.subList(0, Math.min(3, distractors.size()));

        List<String> distractorSentences = distractors.stream()
                .map(term -> sentence.replaceAll("(?i)" + Pattern.quote(keyword), term))
                .collect(Collectors.toList());

        List<String> choices = new ArrayList<>(distractorSentences);
        choices.add(sentence);
        Collections.shuffle(choices);

        int answerIndex = choices.indexOf(sentence);
        return new QuizQuestion("Which statement is most accurate according to the notes?", choices, answerIndex);
    }

    private QuizQuestion createTermFitQuestion(List<String> vocabularyPool) {
        if (vocabularyPool.size() < 4) return null;

        Collections.shuffle(vocabularyPool);
        String term = vocabularyPool.get(0);
        List<String> distractors = vocabularyPool.subList(1, 4);

        List<String> choices = new ArrayList<>(distractors);
        choices.add(term);
        Collections.shuffle(choices);

        int answerIndex = choices.indexOf(term);
        return new QuizQuestion("Which term best fits the topic discussed?", choices, answerIndex);
    }

    private String mostSalientKeyword(List<String> keywords) {
        if (keywords.isEmpty()) return null;
        return keywords.stream()
                .max(Comparator.comparing(String::length)
                        .thenComparing(String::compareTo))
                .orElse(null);
    }
}

