package com.todolist.proyecto.rest.controller;

import com.todolist.proyecto.rest.dto.EditTagDto;
import com.todolist.proyecto.rest.dto.GetTagDto;
import com.todolist.proyecto.rest.model.User;
import com.todolist.proyecto.rest.service.TagService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/tag/")
@RequiredArgsConstructor
@SecurityRequirement(name = "basicAuth")
@Tag(name = "Etiquetas", description = "Gestión de etiquetas personales del usuario")
public class TagController {

    private final TagService tagService;

    @Operation(summary = "Obtener etiquetas del usuario",
               description = "Devuelve todas las etiquetas creadas por el usuario autenticado")
    @ApiResponse(responseCode = "200", description = "Listado de etiquetas del usuario",
            content = @Content(mediaType = "application/json",
                    array = @ArraySchema(schema = @Schema(implementation = GetTagDto.class))))
    @ApiResponse(responseCode = "401", description = "No autenticado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "403", description = "Acceso denegado. Rol no permitido",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @GetMapping
    public List<GetTagDto> getAll(@AuthenticationPrincipal User author) {
        return tagService.findByAuthor(author).stream()
                .map(GetTagDto::of)
                .toList();
    }

    @Operation(summary = "Crear una etiqueta",
               description = "Crea una nueva etiqueta asociada al usuario autenticado")
    @ApiResponse(responseCode = "201", description = "Etiqueta creada correctamente",
            content = @Content(mediaType = "application/json",
                    schema = @Schema(implementation = GetTagDto.class)))
    @ApiResponse(responseCode = "401", description = "No autenticado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "403", description = "Acceso denegado. Rol no permitido",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @PostMapping
    public ResponseEntity<GetTagDto> create(@RequestBody EditTagDto cmd,
                                            @AuthenticationPrincipal User author) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(GetTagDto.of(tagService.create(cmd, author)));
    }

    @Operation(summary = "Editar una etiqueta",
               description = "Modifica el nombre de una etiqueta del usuario autenticado")
    @ApiResponse(responseCode = "200", description = "Etiqueta editada correctamente",
            content = @Content(mediaType = "application/json",
                    schema = @Schema(implementation = GetTagDto.class)))
    @ApiResponse(responseCode = "401", description = "No autenticado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "403", description = "Acceso denegado. Rol no permitido",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "404", description = "Etiqueta no encontrada",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @PutMapping("/{id}")
    public GetTagDto edit(
            @Parameter(name = "id", description = "ID de la etiqueta a editar", required = true) @PathVariable Long id,
            @RequestBody EditTagDto cmd,
            @AuthenticationPrincipal User author) {
        return GetTagDto.of(tagService.edit(id, cmd, author));
    }

    @Operation(summary = "Eliminar una etiqueta",
               description = "Elimina una etiqueta del usuario autenticado y la desvincula de todas sus tareas")
    @ApiResponse(responseCode = "204", description = "Etiqueta eliminada correctamente",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "401", description = "No autenticado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "403", description = "Acceso denegado. Rol no permitido",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "404", description = "Etiqueta no encontrada",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(
            @Parameter(name = "id", description = "ID de la etiqueta a eliminar", required = true) @PathVariable Long id,
            @AuthenticationPrincipal User author) {
        tagService.delete(id, author);
        return ResponseEntity.noContent().build();
    }
}
