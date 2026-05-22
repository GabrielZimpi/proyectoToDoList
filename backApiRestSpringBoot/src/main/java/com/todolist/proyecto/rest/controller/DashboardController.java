package com.todolist.proyecto.rest.controller;

import com.todolist.proyecto.rest.model.Task;
import com.todolist.proyecto.rest.model.User;
import com.todolist.proyecto.rest.repos.TaskRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/dashboard")
@RequiredArgsConstructor
@SecurityRequirement(name = "basicAuth")
@Tag(name = "Dashboard", description = "Estadísticas resumidas de las tareas del usuario autenticado")
public class DashboardController {

    private final TaskRepository taskRepository;

    @Operation(summary = "Obtener estadísticas del usuario",
               description = "Devuelve un resumen con el total de tareas, completadas, pendientes, vencidas, creadas hoy, agrupadas por categoría y por etiqueta")
    @ApiResponse(responseCode = "200", description = "Estadísticas del usuario",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = Object.class)))
    @ApiResponse(responseCode = "401", description = "No autenticado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @GetMapping
    public Map<String, Object> getDashboard(@AuthenticationPrincipal User user) {
        List<Task> tasks = taskRepository.findByAuthor(user);
        LocalDateTime now = LocalDateTime.now();
        LocalDate today = LocalDate.now();

        long total      = tasks.size();
        long completed  = tasks.stream().filter(Task::isCompleted).count();
        long pending    = tasks.stream().filter(t -> !t.isCompleted()).count();
        long overdue    = tasks.stream()
                .filter(t -> !t.isCompleted() && t.getDeadline() != null && t.getDeadline().isBefore(now))
                .count();
        long createdToday = tasks.stream()
                .filter(t -> t.getCreatedAt() != null && t.getCreatedAt().toLocalDate().equals(today))
                .count();

        Map<String, Long> byCategory = tasks.stream()
                .flatMap(t -> t.getCategories().stream())
                .collect(Collectors.groupingBy(c -> c.getTitle(), Collectors.counting()));

        Map<String, Long> byTag = tasks.stream()
                .flatMap(t -> t.getTags().stream())
                .collect(Collectors.groupingBy(tag -> tag.getName(), Collectors.counting()));

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalTasks",    total);
        result.put("completed",     completed);
        result.put("pending",       pending);
        result.put("overdue",       overdue);
        result.put("createdToday",  createdToday);
        result.put("byCategory",    byCategory);
        result.put("byTag",         byTag);
        return result;
    }
}
