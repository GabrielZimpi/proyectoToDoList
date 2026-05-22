package com.todolist.proyecto.rest.service;

import com.todolist.proyecto.rest.dto.EditCategoryDto;
import com.todolist.proyecto.rest.error.CategoryAlreadyExistsException;
import com.todolist.proyecto.rest.error.CategoryNotFoundException;
import com.todolist.proyecto.rest.model.Category;
import com.todolist.proyecto.rest.repos.CategoryRepository;
import com.todolist.proyecto.rest.repos.TaskRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final TaskRepository taskRepository;

    public List<Category> findAll() {
        return categoryRepository.findAll();
    }

    public Category create(EditCategoryDto cmd) {
        categoryRepository.findByTitle(cmd.title())
                .ifPresent(c -> { throw new CategoryAlreadyExistsException(cmd.title()); });
        return categoryRepository.save(Category.builder().title(cmd.title()).build());
    }

    public Category edit(Long id, EditCategoryDto cmd) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new CategoryNotFoundException(id));
        categoryRepository.findByTitle(cmd.title())
                .filter(c -> !c.getId().equals(id))
                .ifPresent(c -> { throw new CategoryAlreadyExistsException(cmd.title()); });
        category.setTitle(cmd.title());
        return categoryRepository.save(category);
    }

    @Transactional
    public void delete(Long id) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new CategoryNotFoundException(id));
        taskRepository.findByCategoriesContaining(category)
                .forEach(t -> t.getCategories().remove(category));
        categoryRepository.delete(category);
    }
}
