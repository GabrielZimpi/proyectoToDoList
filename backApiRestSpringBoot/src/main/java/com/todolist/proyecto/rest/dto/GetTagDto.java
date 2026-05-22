package com.todolist.proyecto.rest.dto;

import com.todolist.proyecto.rest.model.Tag;
import io.swagger.v3.oas.annotations.media.Schema;

// DTO de salida para Tag. Expone solo id y nombre, ocultando la relación con el
// usuario propietario que contiene la entidad JPA.
@Schema(description = "Datos de una etiqueta")
public record GetTagDto(
        @Schema(description = "ID único de la etiqueta") Long id,
        @Schema(description = "Nombre de la etiqueta") String name) {

    public static GetTagDto of(Tag t) {
        return new GetTagDto(t.getId(), t.getName());
    }
}
