package com.todolist.proyecto.rest.controller;

import com.todolist.proyecto.rest.dto.EditProfileDto;
import com.todolist.proyecto.rest.dto.EmailChangeRequestDto;
import com.todolist.proyecto.rest.dto.GetUserDto;
import com.todolist.proyecto.rest.dto.NewUserCommandDto;
import com.todolist.proyecto.rest.dto.NewUserResponseDto;
import com.todolist.proyecto.rest.model.User;
import com.todolist.proyecto.rest.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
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

@RestController
@RequiredArgsConstructor
@Tag(name = "Usuarios", description = "Registro, autenticación y gestión del perfil de usuario")
public class UserController {

    private final UserService userService;

    @Operation(summary = "Registrar un nuevo usuario",
               description = "Crea una cuenta nueva y envía un email de activación a la dirección indicada")
    @ApiResponse(responseCode = "201", description = "Usuario registrado correctamente",
            content = @Content(mediaType = "application/json",
                    schema = @Schema(implementation = NewUserResponseDto.class)))
    @ApiResponse(responseCode = "409", description = "El nombre de usuario o email ya están en uso",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @PostMapping("/auth/register")
    public ResponseEntity<NewUserResponseDto> createUser(@RequestBody NewUserCommandDto cmd) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(NewUserResponseDto.of(userService.register(cmd)));
    }

    @Operation(summary = "Obtener el usuario autenticado",
               description = "Devuelve los datos del usuario que está autenticado en la sesión actual")
    @ApiResponse(responseCode = "200", description = "Datos del usuario autenticado",
            content = @Content(mediaType = "application/json",
                    schema = @Schema(implementation = GetUserDto.class)))
    @ApiResponse(responseCode = "401", description = "No autenticado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @GetMapping("/auth/me")
    @SecurityRequirement(name = "basicAuth")
    public GetUserDto getCurrentUser(@AuthenticationPrincipal User user) {
        return GetUserDto.of(user);
    }

    @Operation(summary = "Actualizar perfil",
               description = "Permite al usuario autenticado modificar sus datos de perfil")
    @ApiResponse(responseCode = "200", description = "Perfil actualizado correctamente",
            content = @Content(mediaType = "application/json",
                    schema = @Schema(implementation = GetUserDto.class)))
    @ApiResponse(responseCode = "401", description = "No autenticado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @PutMapping("/user/profile")
    @SecurityRequirement(name = "basicAuth")
    public GetUserDto updateProfile(@AuthenticationPrincipal User user,
                                    @RequestBody EditProfileDto dto) {
        return userService.updateProfile(user, dto);
    }

    @Operation(summary = "Solicitar cambio de email",
               description = "Envía un email de confirmación a la nueva dirección para completar el cambio")
    @ApiResponse(responseCode = "200", description = "Email de confirmación enviado correctamente",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "401", description = "No autenticado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @PostMapping("/user/request-email-change")
    @SecurityRequirement(name = "basicAuth")
    public ResponseEntity<Void> requestEmailChange(@AuthenticationPrincipal User user,
                                                   @RequestBody EmailChangeRequestDto dto) {
        userService.requestEmailChange(user, dto);
        return ResponseEntity.ok().build();
    }
}
