package com.todolist.proyecto.rest.error;

public class CategoryNotFoundException extends RuntimeException {
    public CategoryNotFoundException() { super("Categoría no encontrada"); }
    public CategoryNotFoundException(Long id) { super("Categoría no encontrada con id: " + id); }
}
