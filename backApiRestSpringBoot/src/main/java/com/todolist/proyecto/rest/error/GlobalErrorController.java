package com.todolist.proyecto.rest.error;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import java.net.URI;

@RestControllerAdvice
public class GlobalErrorController extends ResponseEntityExceptionHandler {

    @ExceptionHandler(TaskNotFoundException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public ProblemDetail handleTaskNotFound(TaskNotFoundException ex) {
        ProblemDetail result = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
        result.setTitle("Tarea no encontrada");
        result.setType(URI.create("https://www.todolist.com/errors/task-not-found"));
        return result;
    }

    @ExceptionHandler(TagNotFoundException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public ProblemDetail handleTagNotFound(TagNotFoundException ex) {
        ProblemDetail result = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
        result.setTitle("Etiqueta no encontrada");
        result.setType(URI.create("https://www.todolist.com/errors/tag-not-found"));
        return result;
    }

    @ExceptionHandler(CategoryNotFoundException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public ProblemDetail handleCategoryNotFound(CategoryNotFoundException ex) {
        ProblemDetail result = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
        result.setTitle("Categoría no encontrada");
        result.setType(URI.create("https://www.todolist.com/errors/category-not-found"));
        return result;
    }

    @ExceptionHandler(TagAlreadyExistsException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    public ProblemDetail handleTagAlreadyExists(TagAlreadyExistsException ex) {
        ProblemDetail result = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
        result.setTitle("Etiqueta duplicada");
        result.setType(URI.create("https://www.todolist.com/errors/tag-already-exists"));
        return result;
    }

    @ExceptionHandler(CategoryAlreadyExistsException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    public ProblemDetail handleCategoryAlreadyExists(CategoryAlreadyExistsException ex) {
        ProblemDetail result = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
        result.setTitle("Categoría duplicada");
        result.setType(URI.create("https://www.todolist.com/errors/category-already-exists"));
        return result;
    }

    @ExceptionHandler(AuthenticationException.class)
    @ResponseStatus(HttpStatus.UNAUTHORIZED)
    public ProblemDetail handleAuthException(AuthenticationException ex) {
        ProblemDetail result = ProblemDetail.forStatusAndDetail(HttpStatus.UNAUTHORIZED, ex.getMessage());
        result.setTitle("Error de autenticación");
        result.setType(URI.create("https://www.todolist.com/errors/authentication"));
        return result;
    }

    @ExceptionHandler(AccessDeniedException.class)
    @ResponseStatus(HttpStatus.FORBIDDEN)
    public ProblemDetail handleAccessDeniedException(AccessDeniedException ex) {
        ProblemDetail result = ProblemDetail.forStatusAndDetail(HttpStatus.FORBIDDEN, ex.getMessage());
        result.setTitle("Error de autorización");
        result.setType(URI.create("https://www.todolist.com/errors/authorization"));
        return result;
    }

    @ExceptionHandler(UserNotFoundException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public ProblemDetail handleUserNotFound(UserNotFoundException ex) {
        ProblemDetail result = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
        result.setTitle("Usuario no encontrado");
        result.setType(URI.create("https://www.todolist.com/errors/user-not-found"));
        return result;
    }

    @ExceptionHandler(UsernameAlreadyExistsException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    public ProblemDetail handleUsernameAlreadyExists(UsernameAlreadyExistsException ex) {
        ProblemDetail result = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
        result.setTitle("Nombre de usuario en uso");
        result.setType(URI.create("https://www.todolist.com/errors/username-already-exists"));
        return result;
    }

    @ExceptionHandler(EmailAlreadyExistsException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    public ProblemDetail handleEmailAlreadyExists(EmailAlreadyExistsException ex) {
        ProblemDetail result = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
        result.setTitle("Email en uso");
        result.setType(URI.create("https://www.todolist.com/errors/email-already-exists"));
        return result;
    }

    @ExceptionHandler(InvalidTokenException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ProblemDetail handleInvalidToken(InvalidTokenException ex) {
        ProblemDetail result = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
        result.setTitle("Token no válido");
        result.setType(URI.create("https://www.todolist.com/errors/invalid-token"));
        return result;
    }

    @ExceptionHandler(DisabledException.class)
    @ResponseStatus(HttpStatus.UNAUTHORIZED)
    public ProblemDetail handleDisabledException(DisabledException ex) {
        ProblemDetail result = ProblemDetail.forStatusAndDetail(HttpStatus.UNAUTHORIZED,
                "Tu cuenta no está activa. Revisa tu email para confirmar el registro.");
        result.setTitle("Cuenta no activa");
        result.setType(URI.create("https://www.todolist.com/errors/account-disabled"));
        return result;
    }

    @ExceptionHandler(IllegalArgumentException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ProblemDetail handleIllegalArgument(IllegalArgumentException ex) {
        ProblemDetail result = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
        result.setTitle("Datos incorrectos");
        result.setType(URI.create("https://www.todolist.com/errors/bad-request"));
        return result;
    }
}
