package com.todolist.proyecto.rest.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.todolist.proyecto.rest.model.TaskPriority;
import com.todolist.proyecto.rest.model.TaskProgress;
import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDateTime;
import java.util.Set;

// DTO de entrada para crear/editar tareas. Desacopla el contrato HTTP de la entidad
// JPA: acepta IDs de categorías y tags en lugar de objetos completos, evitando
// manipulación indirecta de otras entidades desde el cliente.
@Schema(description = "Datos para crear o editar una tarea")
public record EditTaskDto(
        @Schema(description = "Título de la tarea", requiredMode = Schema.RequiredMode.REQUIRED) String title,
        @Schema(description = "Descripción detallada de la tarea") String description,
        @Schema(description = "Anotaciones privadas de la tarea") String notes,
        @Schema(description = "Fecha límite en formato yyyy-MM-dd'T'HH:mm:ss")
        @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
        LocalDateTime deadline,
        @Schema(description = "Indica si la tarea está completada") Boolean completed,
        @Schema(description = "IDs de las categorías a las que pertenece la tarea") Set<Long> categoryIds,
        @Schema(description = "IDs de las etiquetas de la tarea") Set<Long> tagIds,
        @Schema(description = "Prioridad de la tarea") TaskPriority priority,
        @Schema(description = "Progreso de la tarea") TaskProgress progress) {
}
