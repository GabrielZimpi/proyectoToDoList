package com.todolist.proyecto.rest.dto;

import com.todolist.proyecto.rest.model.User;
import com.todolist.proyecto.rest.model.UserRole;
import io.swagger.v3.oas.annotations.media.Schema;

// DTO de salida para User. Impide que la contraseña (campo password de la entidad)
// sea serializada y devuelta al cliente en ninguna respuesta de la API.
@Schema(description = "Datos completos de un usuario")
public record GetUserDto(
        @Schema(description = "ID único del usuario") Long id,
        @Schema(description = "Nombre de usuario") String username,
        @Schema(description = "Dirección de email") String email,
        @Schema(description = "Nombre completo") String fullname,
        @Schema(description = "Rol del usuario en el sistema") UserRole role) {

    public static GetUserDto of(User user) {
        return new GetUserDto(user.getId(), user.getUsername(), user.getEmail(), user.getFullname(), user.getRole());
    }
}
