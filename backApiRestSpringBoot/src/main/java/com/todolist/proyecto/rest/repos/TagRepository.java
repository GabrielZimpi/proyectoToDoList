package com.todolist.proyecto.rest.repos;

import com.todolist.proyecto.rest.model.Tag;
import com.todolist.proyecto.rest.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TagRepository extends JpaRepository<Tag, Long> {
    List<Tag> findByAuthor(User author);
    Optional<Tag> findByNameAndAuthor(String name, User author);
    Optional<Tag> findByIdAndAuthor(Long id, User author);
}
