package com.todolist.proyecto.rest.repos;

import com.todolist.proyecto.rest.model.Category;
import com.todolist.proyecto.rest.model.Task;
import com.todolist.proyecto.rest.model.TaskPriority;
import com.todolist.proyecto.rest.model.TaskProgress;
import com.todolist.proyecto.rest.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface TaskRepository extends JpaRepository<Task, Long> {

    List<Task> findByAuthor(User author);

    List<Task> findByCategoriesContaining(Category category);

    @Query("SELECT DISTINCT t FROM Task t LEFT JOIN t.tags tag WHERE t.author = :author AND (LOWER(t.title) LIKE LOWER(CONCAT('%', :q, '%')) OR LOWER(tag.name) LIKE LOWER(CONCAT('%', :q, '%')))")
    List<Task> searchByTitleOrTag(@Param("q") String q, @Param("author") User author);

    @Query("SELECT t FROM Task t WHERE t.author = :author AND (:priority IS NULL OR t.priority = :priority) AND (:progress IS NULL OR t.progress = :progress)")
    List<Task> searchByPriorityAndProgress(@Param("author") User author, @Param("priority") TaskPriority priority, @Param("progress") TaskProgress progress);

    List<Task> findByAuthorAndCompleted(User author, boolean completed);

    @Query("SELECT DISTINCT t FROM Task t JOIN t.tags tag WHERE t.author = :author AND LOWER(tag.name) = LOWER(:tagName)")
    List<Task> findByAuthorAndTagName(@Param("author") User author, @Param("tagName") String tagName);

}
