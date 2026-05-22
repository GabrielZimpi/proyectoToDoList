package com.todolist.proyecto.rest.dto;

import com.todolist.proyecto.rest.model.UserRole;
import io.swagger.v3.oas.annotations.media.Schema;

// DTO de entrada para creación/edición de usuarios desde el panel de administración.
// Separa los campos editables por el admin (incluido el rol) de los que gestiona
// el propio usuario a través de EditProfileDto.
@Schema(description = "Datos para crear o editar un usuario desde administración")
public record EditUserDto(
        @Schema(description = "Nombre de usuario") String username,
        @Schema(description = "Dirección de email") String email,
        @Schema(description = "Contraseña") String password,
        @Schema(description = "Nombre completo") String fullname,
        @Schema(description = "Rol del usuario en el sistema") UserRole role) {}
