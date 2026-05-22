package com.todolist.proyecto.rest.dto;

import io.swagger.v3.oas.annotations.media.Schema;

// DTO de entrada para el registro público. Diferencia el contrato de registro
// (con contraseña obligatoria) del de edición de perfil o creación por admin,
// cada uno con sus propias reglas y campos requeridos.
@Schema(description = "Datos para registrar un nuevo usuario")
public record NewUserCommandDto(
        @Schema(description = "Nombre de usuario deseado", requiredMode = Schema.RequiredMode.REQUIRED) String username,
        @Schema(description = "Dirección de email", requiredMode = Schema.RequiredMode.REQUIRED) String email,
        @Schema(description = "Contraseña", requiredMode = Schema.RequiredMode.REQUIRED) String password,
        @Schema(description = "Nombre completo") String fullname) {
}
