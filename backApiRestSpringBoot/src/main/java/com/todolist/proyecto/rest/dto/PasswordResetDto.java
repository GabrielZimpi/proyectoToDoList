package com.todolist.proyecto.rest.dto;

public record PasswordResetDto(String token, String newPassword, String confirmPassword) {}
