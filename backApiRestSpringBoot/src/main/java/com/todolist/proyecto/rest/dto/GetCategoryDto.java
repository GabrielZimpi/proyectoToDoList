package com.todolist.proyecto.rest.dto;

import com.todolist.proyecto.rest.model.Category;
import io.swagger.v3.oas.annotations.media.Schema;

// DTO de salida para Category. Proyecta únicamente los campos necesarios para el
// cliente (id y título), evitando exponer posibles relaciones internas de la entidad JPA.
@Schema(description = "Datos de una categoría")
public record GetCategoryDto(
        @Schema(description = "ID único de la categoría") Long id,
        @Schema(description = "Nombre de la categoría") String title) {

    public static GetCategoryDto of(Category c) {
        return new GetCategoryDto(c.getId(), c.getTitle());
    }
}
