package com.todolist.proyecto.rest.service;

import com.todolist.proyecto.rest.dto.EditTagDto;
import com.todolist.proyecto.rest.error.TagAlreadyExistsException;
import com.todolist.proyecto.rest.error.TagNotFoundException;
import com.todolist.proyecto.rest.model.Tag;
import com.todolist.proyecto.rest.model.Task;
import com.todolist.proyecto.rest.repos.TagRepository;
import com.todolist.proyecto.rest.repos.TaskRepository;
import com.todolist.proyecto.rest.model.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class TagService {

    private final TagRepository tagRepository;
    private final TaskRepository taskRepository;

    public List<Tag> findByAuthor(User author) {
        return tagRepository.findByAuthor(author);
    }

    public Tag create(EditTagDto cmd, User author) {
        tagRepository.findByNameAndAuthor(cmd.name(), author)
                .ifPresent(t -> { throw new TagAlreadyExistsException(cmd.name()); });
        return tagRepository.save(Tag.builder().name(cmd.name()).author(author).build());
    }

    public Tag edit(Long id, EditTagDto cmd, User author) {
        Tag tag = tagRepository.findByIdAndAuthor(id, author)
                .orElseThrow(() -> new TagNotFoundException(id));
        tagRepository.findByNameAndAuthor(cmd.name(), author)
                .filter(t -> !t.getId().equals(id))
                .ifPresent(t -> { throw new TagAlreadyExistsException(cmd.name()); });
        tag.setName(cmd.name());
        return tagRepository.save(tag);
    }

    @Transactional
    public void delete(Long id, User author) {
        Tag tag = tagRepository.findByIdAndAuthor(id, author)
                .orElseThrow(() -> new TagNotFoundException(id));
        List<Task> tasks = taskRepository.findByAuthor(author);
        tasks.forEach(t -> t.getTags().remove(tag));
        taskRepository.saveAll(tasks);
        tagRepository.delete(tag);
    }
}
