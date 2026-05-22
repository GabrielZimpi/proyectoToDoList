package com.todolist.proyecto.rest.dto;

import io.swagger.v3.oas.annotations.media.Schema;

// DTO de entrada para crear/editar etiquetas. Limita los datos que el cliente puede
// enviar al único campo permitido (nombre), sin exponer ni modificar el propietario.
@Schema(description = "Datos para crear o editar una etiqueta")
public record EditTagDto(
        @Schema(description = "Nombre de la etiqueta", requiredMode = Schema.RequiredMode.REQUIRED) String name) {}
