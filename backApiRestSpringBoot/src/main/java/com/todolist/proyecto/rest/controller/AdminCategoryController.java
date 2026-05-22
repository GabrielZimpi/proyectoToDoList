package com.todolist.proyecto.rest.controller;

import com.todolist.proyecto.rest.dto.EditCategoryDto;
import com.todolist.proyecto.rest.dto.GetCategoryDto;
import com.todolist.proyecto.rest.service.CategoryService;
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
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/admin/categories/")
@RequiredArgsConstructor
@SecurityRequirement(name = "basicAuth")
@Tag(name = "Administración", description = "Gestión de usuarios del sistema. Solo accesible para administradores")
public class AdminCategoryController {

    private final CategoryService categoryService;

    @Operation(summary = "Listar todas las categorías (admin)",
               description = "Devuelve el listado completo de categorías globales. Solo accesible para administradores")
    @ApiResponse(responseCode = "200", description = "Listado de categorías",
            content = @Content(mediaType = "application/json",
                    array = @ArraySchema(schema = @Schema(implementation = GetCategoryDto.class))))
    @ApiResponse(responseCode = "401", description = "No autenticado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "403", description = "Acceso denegado. Se requiere rol ADMIN",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @GetMapping
    public List<GetCategoryDto> getAll() {
        return categoryService.findAll().stream()
                .map(GetCategoryDto::of)
                .toList();
    }

    @Operation(summary = "Crear una categoría (admin)",
               description = "Crea una nueva categoría global. Solo accesible para administradores")
    @ApiResponse(responseCode = "201", description = "Categoría creada correctamente",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = GetCategoryDto.class)))
    @ApiResponse(responseCode = "401", description = "No autenticado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "403", description = "Acceso denegado. Se requiere rol ADMIN",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "409", description = "Ya existe una categoría con ese título",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @PostMapping
    public ResponseEntity<GetCategoryDto> create(@RequestBody EditCategoryDto cmd) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(GetCategoryDto.of(categoryService.create(cmd)));
    }

    @Operation(summary = "Editar una categoría (admin)",
               description = "Modifica el título de una categoría existente. Solo accesible para administradores")
    @ApiResponse(responseCode = "200", description = "Categoría editada correctamente",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = GetCategoryDto.class)))
    @ApiResponse(responseCode = "401", description = "No autenticado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "403", description = "Acceso denegado. Se requiere rol ADMIN",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "404", description = "Categoría no encontrada",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @PutMapping("/{id}")
    public GetCategoryDto edit(
            @Parameter(name = "id", description = "ID de la categoría a editar", required = true) @PathVariable Long id,
            @RequestBody EditCategoryDto cmd) {
        return GetCategoryDto.of(categoryService.edit(id, cmd));
    }

    @Operation(summary = "Eliminar una categoría (admin)",
               description = "Elimina una categoría. Solo accesible para administradores")
    @ApiResponse(responseCode = "204", description = "Categoría eliminada correctamente",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "401", description = "No autenticado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "403", description = "Acceso denegado. Se requiere rol ADMIN",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "404", description = "Categoría no encontrada",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(
            @Parameter(name = "id", description = "ID de la categoría a eliminar", required = true) @PathVariable Long id) {
        categoryService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
