package com.todolist.proyecto.rest.error;

public class TagAlreadyExistsException extends RuntimeException {
    public TagAlreadyExistsException(String name) {
        super("Ya existe una etiqueta con el nombre: " + name);
    }
}
