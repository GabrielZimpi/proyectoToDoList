package com.todolist.proyecto.rest.dto;

import com.todolist.proyecto.rest.model.User;
import io.swagger.v3.oas.annotations.media.Schema;

// DTO de salida mínimo para User. Se usa como respuesta al registro y como autor
// embebido en GetTaskDto: expone solo id, username y email, sin password ni rol.
@Schema(description = "Datos básicos del usuario tras el registro o como autor de una tarea")
public record NewUserResponseDto(
        @Schema(description = "ID único del usuario") Long id,
        @Schema(description = "Nombre de usuario") String username,
        @Schema(description = "Dirección de email") String email) {

    public static NewUserResponseDto of(User user) {
        return new NewUserResponseDto(
                user.getId(),
                user.getUsername(),
                user.getEmail()
        );
    }
}
