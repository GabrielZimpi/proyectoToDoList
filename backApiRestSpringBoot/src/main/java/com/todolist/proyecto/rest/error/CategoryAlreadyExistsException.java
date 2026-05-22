package com.todolist.proyecto.rest.error;

public class CategoryAlreadyExistsException extends RuntimeException {
    public CategoryAlreadyExistsException(String title) {
        super("Ya existe una categoría con el nombre: " + title);
    }
}
