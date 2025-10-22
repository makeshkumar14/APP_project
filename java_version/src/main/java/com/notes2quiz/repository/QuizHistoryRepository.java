package com.notes2quiz.repository;

import com.notes2quiz.model.QuizHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface QuizHistoryRepository extends JpaRepository<QuizHistory, String> {
    List<QuizHistory> findByUsernameOrderByTimestampDesc(String username);
}

