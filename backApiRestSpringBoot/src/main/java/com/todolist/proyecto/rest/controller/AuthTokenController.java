package com.todolist.proyecto.rest.controller;

import com.todolist.proyecto.rest.dto.PasswordResetDto;
import com.todolist.proyecto.rest.dto.PasswordResetRequestDto;
import com.todolist.proyecto.rest.error.InvalidTokenException;
import com.todolist.proyecto.rest.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;

@RestController
@RequiredArgsConstructor
@Tag(name = "Autenticación", description = "Activación de cuenta, restablecimiento de contraseña y confirmación de email")
public class AuthTokenController {

    private final UserService userService;

    @Operation(summary = "Activar cuenta",
               description = "Activa la cuenta del usuario mediante el token recibido por email y redirige al inicio de sesión")
    @ApiResponse(responseCode = "302", description = "Redirección al inicio de sesión tras activar la cuenta",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @GetMapping("/auth/activate")
    public void activateAccount(
            @Parameter(name = "token", description = "Token de activación recibido por email", required = true) @RequestParam String token,
            HttpServletResponse response) throws IOException {
        try {
            userService.activateAccount(token);
            response.sendRedirect("/index.html?activated=1");
        } catch (InvalidTokenException e) {
            response.sendRedirect("/index.html?error=activation");
        }
    }

    @Operation(summary = "Solicitar restablecimiento de contraseña",
               description = "Envía un email con un enlace para restablecer la contraseña del usuario")
    @ApiResponse(responseCode = "200", description = "Email de restablecimiento enviado correctamente",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @PostMapping("/auth/request-password-reset")
    public ResponseEntity<Void> requestPasswordReset(@RequestBody PasswordResetRequestDto dto) {
        userService.requestPasswordReset(dto);
        return ResponseEntity.ok().build();
    }

    @Operation(summary = "Validar token de restablecimiento",
               description = "Comprueba si el token de restablecimiento de contraseña es válido y no ha expirado")
    @ApiResponse(responseCode = "200", description = "Token válido",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @ApiResponse(responseCode = "400", description = "Token inválido o expirado",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @GetMapping("/auth/validate-reset-token")
    public ResponseEntity<Void> validateResetToken(
            @Parameter(name = "token", description = "Token de restablecimiento de contraseña a validar", required = true) @RequestParam String token) {
        userService.validateResetToken(token);
        return ResponseEntity.ok().build();
    }

    @Operation(summary = "Restablecer contraseña",
               description = "Establece una nueva contraseña usando el token de restablecimiento recibido por email")
    @ApiResponse(responseCode = "200", description = "Contraseña restablecida correctamente",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @PostMapping("/auth/reset-password")
    public ResponseEntity<Void> resetPassword(@RequestBody PasswordResetDto dto) {
        userService.resetPassword(dto);
        return ResponseEntity.ok().build();
    }

    @Operation(summary = "Confirmar cambio de email",
               description = "Confirma el cambio de dirección de email mediante el token recibido en el nuevo correo")
    @ApiResponse(responseCode = "302", description = "Redirección al inicio tras confirmar el cambio de email",
            content = @Content(schema = @Schema(implementation = Void.class)))
    @GetMapping("/auth/confirm-email")
    public void confirmEmail(
            @Parameter(name = "token", description = "Token de confirmación de cambio de email recibido en el nuevo correo", required = true) @RequestParam String token,
            HttpServletResponse response) throws IOException {
        try {
            userService.confirmEmailChange(token);
            response.sendRedirect("/index.html?email-confirmed=1");
        } catch (InvalidTokenException e) {
            response.sendRedirect("/index.html?error=email-confirm");
        }
    }
}
