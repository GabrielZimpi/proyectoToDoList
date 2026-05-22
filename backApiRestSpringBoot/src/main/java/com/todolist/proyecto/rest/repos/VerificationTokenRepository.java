package com.todolist.proyecto.rest.repos;

import com.todolist.proyecto.rest.model.TokenType;
import com.todolist.proyecto.rest.model.User;
import com.todolist.proyecto.rest.model.VerificationToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

public interface VerificationTokenRepository extends JpaRepository<VerificationToken, Long> {

    Optional<VerificationToken> findByTokenAndType(String token, TokenType type);

    @Modifying
    @Transactional
    void deleteByUserAndType(User user, TokenType type);

    @Modifying
    @Transactional
    void deleteAllByUser(User user);
}
