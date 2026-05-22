package com.todolist.proyecto.rest.service;

import com.todolist.proyecto.rest.dto.EditTaskDto;
import com.todolist.proyecto.rest.error.TaskNotFoundException;
import com.todolist.proyecto.rest.model.Category;
import com.todolist.proyecto.rest.model.Tag;
import com.todolist.proyecto.rest.model.Task;
import com.todolist.proyecto.rest.model.TaskPriority;
import com.todolist.proyecto.rest.model.TaskProgress;
import com.todolist.proyecto.rest.repos.CategoryRepository;
import com.todolist.proyecto.rest.repos.TagRepository;
import com.todolist.proyecto.rest.repos.TaskRepository;
import com.todolist.proyecto.rest.model.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class TaskService {

    private final TaskRepository taskRepository;
    private final CategoryRepository categoryRepository;
    private final TagRepository tagRepository;

    public List<Task> findAll() {
        List<Task> result = taskRepository.findAll();
        if (result.isEmpty())
            throw new TaskNotFoundException();
        return result;
    }

    public List<Task> findByAuthor(User author) {
        List<Task> result = taskRepository.findByAuthor(author);
        if (result.isEmpty())
            throw new TaskNotFoundException();
        return result;
    }

    public Task findById(Long id) {
        return taskRepository.findById(id)
                .orElseThrow(() -> new TaskNotFoundException(id));
    }

    public Task save(EditTaskDto cmd, User author) {
        Task.TaskBuilder builder = Task.builder()
                .title(cmd.title())
                .description(cmd.description())
                .notes(cmd.notes())
                .deadline(cmd.deadline())
                .completed(cmd.completed() != null && cmd.completed())
                .author(author)
                .categories(resolveCategories(cmd.categoryIds()))
                .tags(resolveTags(cmd.tagIds(), author));
        if (cmd.priority() != null) builder.priority(cmd.priority());
        if (cmd.progress() != null) builder.progress(cmd.progress());
        return taskRepository.save(builder.build());
    }

    public Task edit(EditTaskDto cmd, Long id) {
        return taskRepository.findById(id)
                .map(t -> {
                    User author = t.getAuthor();
                    t.setTitle(cmd.title());
                    t.setDescription(cmd.description());
                    t.setNotes(cmd.notes());
                    t.setDeadline(cmd.deadline());
                    if (cmd.completed() != null) t.setCompleted(cmd.completed());
                    if (cmd.categoryIds() != null) t.setCategories(resolveCategories(cmd.categoryIds()));
                    if (cmd.tagIds() != null) t.setTags(resolveTags(cmd.tagIds(), author));
                    if (cmd.priority() != null) t.setPriority(cmd.priority());
                    if (cmd.progress() != null) t.setProgress(cmd.progress());
                    return taskRepository.save(t);
                })
                .orElseThrow(() -> new TaskNotFoundException(id));
    }

    public List<Task> search(String q, User author) {
        String clean = q.startsWith("#") ? q.substring(1) : q;
        if (clean.isBlank()) return List.of();
        return taskRepository.searchByTitleOrTag(clean.trim(), author);
    }

    public List<Task> searchByFilter(TaskPriority priority, TaskProgress progress, User author) {
        return taskRepository.searchByPriorityAndProgress(author, priority, progress);
    }

    public List<Task> findByAuthorAndCompleted(User author, boolean completed) {
        return taskRepository.findByAuthorAndCompleted(author, completed);
    }

    public List<Task> findByAuthorAndTagName(User author, String tagName) {
        return taskRepository.findByAuthorAndTagName(author, tagName);
    }

    public Task addTag(Long taskId, Long tagId, User author) {
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new TaskNotFoundException(taskId));
        tagRepository.findByIdAndAuthor(tagId, author).ifPresent(tag -> {
            task.getTags().add(tag);
            taskRepository.save(task);
        });
        return task;
    }

    public Task removeTag(Long taskId, Long tagId, User author) {
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new TaskNotFoundException(taskId));
        tagRepository.findByIdAndAuthor(tagId, author).ifPresent(tag -> {
            task.getTags().remove(tag);
            taskRepository.save(task);
        });
        return task;
    }

    public void delete(Long id) {
        taskRepository.deleteById(id);
    }

    private Set<Category> resolveCategories(Set<Long> categoryIds) {
        if (categoryIds == null || categoryIds.isEmpty()) return new java.util.HashSet<>();
        return categoryIds.stream()
                .map(id -> categoryRepository.findById(id))
                .filter(java.util.Optional::isPresent)
                .map(java.util.Optional::get)
                .collect(Collectors.toSet());
    }

    private Set<Tag> resolveTags(Set<Long> tagIds, User author) {
        if (tagIds == null || tagIds.isEmpty()) return new HashSet<>();
        return tagIds.stream()
                .map(id -> tagRepository.findByIdAndAuthor(id, author))
                .filter(java.util.Optional::isPresent)
                .map(java.util.Optional::get)
                .collect(Collectors.toSet());
    }
}
