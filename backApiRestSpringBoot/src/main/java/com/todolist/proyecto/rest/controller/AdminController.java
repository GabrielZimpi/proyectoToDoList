package com.todolist.proyecto.rest.controller;

import com.todolist.proyecto.rest.dto.EditUserDto;
import com.todolist.proyecto.rest.dto.GetUserDto;
import com.todolist.proyecto.rest.service.UserService;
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
@RequestMapping("/admin/users/")
@RequiredArgsConstructor
@SecurityRequirement(name = "basicAuth")
@Tag(name = "Administración", description = "Gestión de usuarios del sistema. Solo accesible para administradores")
public class AdminController {

    private final UserService userService;

    @Operation(summary = "Obtener todos los usuarios",
               description = "Devuelve el listado completo de usuarios del sistema. Solo accesible para administradores")
    @ApiResponse(responseCode = "200", description = "Listado de usuarios",
            content = @Content(mediaType = "application/json",
                    array = @ArraySchema(schema = @Schema(implementation = GetUserDto.class))))
    @ApiResponse(responseCode = "401", description = "No autenticado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "403", description = "Acceso denegado. Se requiere rol ADMIN",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @GetMapping
    public List<GetUserDto> getAllUsers() {
        return userService.findAllUsers();
    }

    @Operation(summary = "Obtener un usuario por ID",
               description = "Devuelve los datos de un usuario concreto. Solo accesible para administradores")
    @ApiResponse(responseCode = "200", description = "Datos del usuario",
            content = @Content(mediaType = "application/json",
                    schema = @Schema(implementation = GetUserDto.class)))
    @ApiResponse(responseCode = "401", description = "No autenticado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "403", description = "Acceso denegado. Se requiere rol ADMIN",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "404", description = "Usuario no encontrado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @GetMapping("/{id}")
    public GetUserDto getUser(
            @Parameter(name = "id", description = "ID del usuario", required = true) @PathVariable Long id) {
        return userService.findUserById(id);
    }

    @Operation(summary = "Crear un usuario",
               description = "Crea un nuevo usuario desde el panel de administración. Solo accesible para administradores")
    @ApiResponse(responseCode = "201", description = "Usuario creado correctamente",
            content = @Content(mediaType = "application/json",
                    schema = @Schema(implementation = GetUserDto.class)))
    @ApiResponse(responseCode = "401", description = "No autenticado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "403", description = "Acceso denegado. Se requiere rol ADMIN",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @PostMapping
    public ResponseEntity<GetUserDto> createUser(@RequestBody EditUserDto cmd) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(userService.createUser(cmd));
    }

    @Operation(summary = "Editar un usuario",
               description = "Modifica los datos de un usuario existente. Solo accesible para administradores")
    @ApiResponse(responseCode = "200", description = "Usuario editado correctamente",
            content = @Content(mediaType = "application/json",
                    schema = @Schema(implementation = GetUserDto.class)))
    @ApiResponse(responseCode = "401", description = "No autenticado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "403", description = "Acceso denegado. Se requiere rol ADMIN",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "404", description = "Usuario no encontrado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @PutMapping("/{id}")
    public GetUserDto editUser(
            @Parameter(name = "id", description = "ID del usuario a editar", required = true) @PathVariable Long id,
            @RequestBody EditUserDto cmd) {
        return userService.editUser(id, cmd);
    }

    @Operation(summary = "Eliminar un usuario",
               description = "Elimina un usuario del sistema. Solo accesible para administradores")
    @ApiResponse(responseCode = "204", description = "Usuario eliminado correctamente",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "401", description = "No autenticado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "403", description = "Acceso denegado. Se requiere rol ADMIN",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "404", description = "Usuario no encontrado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteUser(
            @Parameter(name = "id", description = "ID del usuario a eliminar", required = true) @PathVariable Long id) {
        userService.deleteUser(id);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Promover usuario a GESTOR",
               description = "Cambia el rol del usuario indicado a GESTOR. Solo accesible para administradores")
    @ApiResponse(responseCode = "200", description = "Usuario promovido correctamente",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = GetUserDto.class)))
    @ApiResponse(responseCode = "400", description = "No se puede promover a un administrador",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "404", description = "Usuario no encontrado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @PostMapping("/{id}/promote")
    public GetUserDto promoteUser(
            @Parameter(name = "id", description = "ID del usuario a promover", required = true) @PathVariable Long id) {
        return userService.promoteUser(id);
    }

    @Operation(summary = "Degradar GESTOR a usuario",
               description = "Cambia el rol del usuario indicado de GESTOR a USER. Solo accesible para administradores")
    @ApiResponse(responseCode = "200", description = "Usuario degradado correctamente",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = GetUserDto.class)))
    @ApiResponse(responseCode = "400", description = "No se puede degradar a un administrador",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "404", description = "Usuario no encontrado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @PostMapping("/{id}/demote")
    public GetUserDto demoteUser(
            @Parameter(name = "id", description = "ID del usuario a degradar", required = true) @PathVariable Long id) {
        return userService.demoteUser(id);
    }
}
