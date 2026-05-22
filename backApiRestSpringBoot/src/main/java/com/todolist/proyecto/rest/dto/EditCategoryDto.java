package com.todolist.proyecto.rest.dto;

import io.swagger.v3.oas.annotations.media.Schema;

// DTO de entrada para crear/editar categorías. Valida que el cliente envíe únicamente
// el campo editable (título), impidiendo que se sobreescriban otros atributos de la entidad.
@Schema(description = "Datos para crear o editar una categoría")
public record EditCategoryDto(
        @Schema(description = "Nombre de la categoría", requiredMode = Schema.RequiredMode.REQUIRED) String title) {}
