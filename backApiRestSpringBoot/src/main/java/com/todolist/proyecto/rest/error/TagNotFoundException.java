package com.todolist.proyecto.rest.error;

public class TagNotFoundException extends RuntimeException {
    public TagNotFoundException() { super("Etiqueta no encontrada"); }
    public TagNotFoundException(Long id) { super("Etiqueta no encontrada con id: " + id); }
}
