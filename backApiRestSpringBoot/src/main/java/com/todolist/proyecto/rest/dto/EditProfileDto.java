package com.todolist.proyecto.rest.dto;

import io.swagger.v3.oas.annotations.media.Schema;

// DTO de entrada para que el usuario modifique su propio perfil. Solo expone los
// campos que el propio usuario puede cambiar; el rol y el username son gestionados
// exclusivamente por el administrador mediante EditUserDto.
@Schema(description = "Datos para actualizar el perfil del usuario autenticado")
public record EditProfileDto(
        @Schema(description = "Nombre completo") String fullname,
        @Schema(description = "Nueva contraseña") String newPassword,
        @Schema(description = "Confirmación de la nueva contraseña") String confirmPassword) {}
