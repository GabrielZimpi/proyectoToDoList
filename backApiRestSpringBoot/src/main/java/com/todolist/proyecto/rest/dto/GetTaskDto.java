package com.todolist.proyecto.rest.dto;

import com.todolist.proyecto.rest.model.Task;
import com.todolist.proyecto.rest.model.TaskPriority;
import com.todolist.proyecto.rest.model.TaskProgress;
import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDateTime;
import java.util.Set;
import java.util.stream.Collectors;

// DTO de salida para Task. Evita exponer la entidad JPA directamente y oculta
// campos internos (entidad User anidada se reemplaza por NewUserResponseDto sin password).
@Schema(description = "Datos completos de una tarea")
public record GetTaskDto(
        @Schema(description = "ID único de la tarea") Long id,
        @Schema(description = "Título de la tarea") String title,
        @Schema(description = "Descripción detallada de la tarea") String description,
        @Schema(description = "Anotaciones privadas, solo visibles al editar la tarea") String notes,
        @Schema(description = "Fecha y hora de creación") LocalDateTime createdAt,
        @Schema(description = "Fecha y hora de última modificación") LocalDateTime updatedAt,
        @Schema(description = "Fecha límite de la tarea") LocalDateTime deadline,
        @Schema(description = "Indica si la tarea está completada") boolean completed,
        @Schema(description = "Prioridad de la tarea") TaskPriority priority,
        @Schema(description = "Progreso de la tarea") TaskProgress progress,
        @Schema(description = "Usuario propietario de la tarea") NewUserResponseDto author,
        @Schema(description = "Categorías a las que pertenece la tarea") Set<CategoryInfo> categories,
        @Schema(description = "Etiquetas asociadas a la tarea") Set<TagInfo> tags) {

    @Schema(description = "Información resumida de una categoría")
    public record CategoryInfo(
            @Schema(description = "ID de la categoría") Long id,
            @Schema(description = "Nombre de la categoría") String title) {}

    @Schema(description = "Información resumida de una etiqueta")
    public record TagInfo(
            @Schema(description = "ID de la etiqueta") Long id,
            @Schema(description = "Nombre de la etiqueta") String name) {}

    public static GetTaskDto of(Task t) {
        return new GetTaskDto(
                t.getId(),
                t.getTitle(),
                t.getDescription(),
                t.getNotes(),
                t.getCreatedAt(),
                t.getUpdatedAt(),
                t.getDeadline(),
                t.isCompleted(),
                t.getPriority(),
                t.getProgress() != null ? t.getProgress() : TaskProgress.PENDIENTE,
                t.getAuthor() != null ? NewUserResponseDto.of(t.getAuthor()) : null,
                t.getCategories() != null
                        ? t.getCategories().stream()
                                .map(c -> new CategoryInfo(c.getId(), c.getTitle()))
                                .collect(Collectors.toSet())
                        : Set.of(),
                t.getTags() != null
                        ? t.getTags().stream()
                                .map(tag -> new TagInfo(tag.getId(), tag.getName()))
                                .collect(Collectors.toSet())
                        : Set.of()
        );
    }
}
