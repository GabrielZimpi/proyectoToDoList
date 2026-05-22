package com.todolist.proyecto.rest.controller;

import com.todolist.proyecto.rest.dto.EditTaskDto;
import com.todolist.proyecto.rest.dto.GetTaskDto;
import com.todolist.proyecto.rest.model.TaskPriority;
import com.todolist.proyecto.rest.model.TaskProgress;
import com.todolist.proyecto.rest.service.TaskService;
import com.todolist.proyecto.rest.model.User;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PostAuthorize;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/task/")
@RequiredArgsConstructor
@SecurityRequirement(name = "basicAuth")
@Tag(name = "Tareas", description = "Operaciones sobre las tareas del usuario")
public class TaskController {

    private final TaskService taskService;

    @Operation(
            summary = "Obtener todas las tareas del usuario",
            description = "Permite obtener todas las tareas de un usuario"
    )
    @ApiResponse(responseCode = "200", description = "Listado de tareas del usuario",
            content = @Content(
                    mediaType = "application/json",
                    array = @ArraySchema(schema = @Schema(implementation = GetTaskDto.class)),
                    examples = {
                            @ExampleObject("""
                                    [
                                        {
                                             "id": 1,
                                             "title": "Comprar alimentos",
                                             "description": "Hacer una lista de compras para el supermercado.",
                                             "createdAt": "2025-01-13T16:12:11.295172",
                                             "deadline": "2025-01-20T16:12:11.295172",
                                             "author": {
                                                 "id": 1,
                                                 "username": "pepe",
                                                 "email": "pepe@todolist.com"
                                             }
                                         },
                                         {
                                             "id": 51,
                                             "title": "Pagar facturas",
                                             "description": "Pagar la factura de electricidad antes de la fecha límite.",
                                             "createdAt": "2025-01-13T16:12:11.296628",
                                             "deadline": "2025-01-15T16:12:11.296628",
                                             "author": {
                                                   "id": 1,
                                                   "username": "pepe",
                                                   "email": "pepe@todolist.com"
                                             }
                                         }
                                    ]
                                """)
                    }
            )
    )
    @ApiResponse(responseCode = "401", description = "No autenticado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "403", description = "Acceso denegado. Rol no permitido",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @GetMapping
    public List<GetTaskDto> getAll(@AuthenticationPrincipal User author) {
        //return taskService.findAll()
        return taskService.findByAuthor(author)
                .stream()
                .map(GetTaskDto::of)
                .toList();
    }

    @Operation(
            summary = "Obtener una tarea concreta",
            description = "Permite obtener la una tarea concreta si se le proporciona un id"
    )
    @ApiResponse(responseCode = "200", description = "Información detallada de una tarea",
            content = @Content(
                    mediaType = "application/json",
                    schema = @Schema(implementation = GetTaskDto.class),
                    examples = {
                            @ExampleObject("""
                                    {
                                             "id": 1,
                                             "title": "Comprar alimentos",
                                             "description": "Hacer una lista de compras para el supermercado.",
                                             "createdAt": "2025-01-13T16:12:11.295172",
                                             "deadline": "2025-01-20T16:12:11.295172",
                                             "author": {
                                                 "id": 1,
                                                 "username": "pepe",
                                                 "email": "pepe@todolist.com"
                                             }
                                         }
                                """)
                    }
            )
    )
    @ApiResponse(responseCode = "401", description = "No autenticado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "403", description = "Acceso denegado. La tarea pertenece a otro usuario",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "404", description = "Tarea no encontrada",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @PostAuthorize("returnObject.author.username == authentication.principal.username")
    @GetMapping("/{id}")
    public GetTaskDto getById(@Parameter(name = "id", description = "ID de la tarea", required = true) @PathVariable Long id) {
        return GetTaskDto.of(taskService.findById(id));
    }

    @Operation(
            summary = "Crear una tarea",
            description = "Permite crear una tarea asociada al usuario autenticado"
    )
    @ApiResponse(responseCode = "201", description = "Tarea recién creada",
            content = @Content(
                    mediaType = "application/json",
                    schema = @Schema(implementation = GetTaskDto.class),
                    examples = {
                            @ExampleObject("""
                                    {
                                             "id": 1,
                                             "title": "Comprar alimentos",
                                             "description": "Hacer una lista de compras para el supermercado.",
                                             "createdAt": "2025-01-13T16:12:11.295172",
                                             "deadline": "2025-01-20T16:12:11.295172",
                                             "author": {
                                                 "id": 1,
                                                 "username": "pepe",
                                                 "email": "pepe@todolist.com"
                                             }
                                         }
                                """)
                    }
            )
    )
    @ApiResponse(responseCode = "401", description = "No autenticado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "403", description = "Acceso denegado. Rol no permitido",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @PostMapping
    public ResponseEntity<GetTaskDto> create(
            @io.swagger.v3.oas.annotations.parameters.RequestBody(
                    description = "Tarea a crear", required = true,
                    content = @Content(mediaType = "application/json",
                            schema = @Schema(implementation = EditTaskDto.class),
                            examples = @ExampleObject("""
                                    {
                                         "title": "Aprender Spring Boot",
                                         "description": "Hacer todos los cursos de Spring Boot en todolist.com",
                                         "deadline": "2025-12-31T23:59:59"
                                     }
                                """)
                    )
            )
            @RequestBody EditTaskDto cmd,
            @AuthenticationPrincipal User author) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                GetTaskDto.of(taskService.save(cmd, author))
        );
    }

    @Operation(
            summary = "Editar una tarea",
            description = "Permite editar una tarea asociada al usuario autenticado si se proporciona su ID"
    )
    @ApiResponse(responseCode = "200", description = "Tarea editada",
            content = @Content(
                    mediaType = "application/json",
                    schema = @Schema(implementation = GetTaskDto.class),
                    examples = {
                            @ExampleObject("""
                                    {
                                             "id": 1,
                                             "title": "Comprar alimentos",
                                             "description": "Hacer una lista de compras para el supermercado.",
                                             "createdAt": "2025-01-13T16:12:11.295172",
                                             "deadline": "2025-01-20T16:12:11.295172",
                                             "author": {
                                                 "id": 1,
                                                 "username": "pepe",
                                                 "email": "pepe@todolist.com"
                                             }
                                         }
                                """)
                    }
            )
    )
    @ApiResponse(responseCode = "401", description = "No autenticado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "403", description = "Acceso denegado. La tarea pertenece a otro usuario",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "404", description = "Tarea no encontrada",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @PreAuthorize("""
            @ownerCheck.check(#id, authentication.principal.getId())
            """)
    @PutMapping("/{id}")
    public GetTaskDto edit(
            @io.swagger.v3.oas.annotations.parameters.RequestBody(
                    description = "Datos a editar en la tarea", required = true,
                    content = @Content(mediaType = "application/json",
                            schema = @Schema(implementation = EditTaskDto.class),
                            examples = @ExampleObject("""
                                    {
                                         "title": "Aprender Spring Boot",
                                         "description": "Hacer todos los cursos de Spring Boot en todolist.com",
                                         "deadline": "2025-12-31T23:59:59"
                                     }
                                """)
                    )
            )
            @RequestBody EditTaskDto cmd,
            @Parameter(name = "id", description = "ID de la tarea a editar", required = true) @PathVariable Long id) {
        return GetTaskDto.of(taskService.edit(cmd, id));
    }

    @Operation(
            summary = "Eliminar una tarea",
            description = "Permite eliminar una tarea asociada al usuario autenticado si se proporciona su ID"
    )
    @ApiResponse(responseCode = "204", description = "Tarea eliminada correctamente",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "401", description = "No autenticado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "403", description = "Acceso denegado. La tarea pertenece a otro usuario",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "404", description = "Tarea no encontrada",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @PreAuthorize("""
            @ownerCheck.check(#id, authentication.principal.getId())
            """)
    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@Parameter(name = "id", description = "ID de la tarea a eliminar", required = true) @PathVariable Long id) {
        taskService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Buscar tareas por título o etiqueta",
               description = "Devuelve las tareas del usuario cuyo título o cualquiera de sus etiquetas contengan el término buscado")
    @ApiResponse(responseCode = "200", description = "Listado de tareas encontradas",
            content = @Content(mediaType = "application/json",
                    array = @ArraySchema(schema = @Schema(implementation = GetTaskDto.class))))
    @ApiResponse(responseCode = "401", description = "No autenticado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "403", description = "Acceso denegado. Rol no permitido",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @GetMapping("search")
    public List<GetTaskDto> search(
            @Parameter(name = "title", description = "Texto a buscar en el título. Usa #etiqueta para buscar por tag", required = true) @RequestParam String title,
            @AuthenticationPrincipal User author) {
        return taskService.search(title, author)
                .stream()
                .map(GetTaskDto::of)
                .toList();
    }

    @Operation(summary = "Buscar tareas completadas o pendientes",
               description = "Devuelve las tareas del usuario filtradas por su estado de completado")
    @ApiResponse(responseCode = "200", description = "Listado de tareas filtradas",
            content = @Content(mediaType = "application/json",
                    array = @ArraySchema(schema = @Schema(implementation = GetTaskDto.class))))
    @ApiResponse(responseCode = "401", description = "No autenticado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @GetMapping("search/completed")
    public List<GetTaskDto> searchByCompleted(
            @Parameter(name = "completed", description = "true para completadas, false para pendientes", required = true)
            @RequestParam boolean completed,
            @AuthenticationPrincipal User author) {
        return taskService.findByAuthorAndCompleted(author, completed)
                .stream().map(GetTaskDto::of).toList();
    }

    @Operation(summary = "Buscar tareas por etiqueta",
               description = "Devuelve las tareas del usuario que tengan la etiqueta indicada")
    @ApiResponse(responseCode = "200", description = "Listado de tareas con la etiqueta",
            content = @Content(mediaType = "application/json",
                    array = @ArraySchema(schema = @Schema(implementation = GetTaskDto.class))))
    @ApiResponse(responseCode = "401", description = "No autenticado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @GetMapping("by-tag")
    public List<GetTaskDto> searchByTag(
            @Parameter(name = "tag", description = "Nombre de la etiqueta", required = true) @RequestParam String tag,
            @AuthenticationPrincipal User author) {
        return taskService.findByAuthorAndTagName(author, tag)
                .stream().map(GetTaskDto::of).toList();
    }

    @Operation(summary = "Asignar una etiqueta a una tarea",
               description = "Añade la etiqueta indicada a la tarea. La etiqueta debe pertenecer al usuario autenticado")
    @ApiResponse(responseCode = "200", description = "Etiqueta añadida correctamente",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = GetTaskDto.class)))
    @ApiResponse(responseCode = "401", description = "No autenticado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "403", description = "Acceso denegado. La tarea pertenece a otro usuario",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "404", description = "Tarea no encontrada",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @PreAuthorize("@ownerCheck.check(#taskId, authentication.principal.getId())")
    @PostMapping("/{taskId}/tags")
    public GetTaskDto addTag(
            @Parameter(name = "taskId", description = "ID de la tarea", required = true) @PathVariable Long taskId,
            @Parameter(name = "tagId", description = "ID de la etiqueta a añadir", required = true) @RequestParam Long tagId,
            @AuthenticationPrincipal User author) {
        return GetTaskDto.of(taskService.addTag(taskId, tagId, author));
    }

    @Operation(summary = "Eliminar una etiqueta de una tarea",
               description = "Desvincula la etiqueta indicada de la tarea")
    @ApiResponse(responseCode = "200", description = "Etiqueta eliminada de la tarea",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = GetTaskDto.class)))
    @ApiResponse(responseCode = "401", description = "No autenticado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "403", description = "Acceso denegado. La tarea pertenece a otro usuario",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "404", description = "Tarea no encontrada",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @PreAuthorize("@ownerCheck.check(#taskId, authentication.principal.getId())")
    @DeleteMapping("/{taskId}/tags/{tagId}")
    public GetTaskDto removeTag(
            @Parameter(name = "taskId", description = "ID de la tarea", required = true) @PathVariable Long taskId,
            @Parameter(name = "tagId", description = "ID de la etiqueta a eliminar", required = true) @PathVariable Long tagId,
            @AuthenticationPrincipal User author) {
        return GetTaskDto.of(taskService.removeTag(taskId, tagId, author));
    }

    @Operation(summary = "Buscar tareas por prioridad y/o progreso",
               description = "Devuelve las tareas del usuario que coincidan con la prioridad y/o progreso indicados. Ambos parámetros son opcionales.")
    @ApiResponse(responseCode = "200", description = "Listado de tareas filtradas",
            content = @Content(mediaType = "application/json",
                    array = @ArraySchema(schema = @Schema(implementation = GetTaskDto.class))))
    @ApiResponse(responseCode = "401", description = "No autenticado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "403", description = "Acceso denegado. Rol no permitido",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @GetMapping("search/filter")
    public List<GetTaskDto> searchByFilter(
            @Parameter(name = "priority", description = "Prioridad por la que filtrar. Valores posibles: URGENTE, IMPORTANTE, REALIZABLE, OPCIONAL") @RequestParam(required = false) TaskPriority priority,
            @Parameter(name = "progress", description = "Progreso por el que filtrar. Valores posibles: PENDIENTE, EN_PROGRESO, PARCIALMENTE_COMPLETADA, COMPLETADA") @RequestParam(required = false) TaskProgress progress,
            @AuthenticationPrincipal User author) {
        return taskService.searchByFilter(priority, progress, author)
                .stream()
                .map(GetTaskDto::of)
                .toList();
    }
}
