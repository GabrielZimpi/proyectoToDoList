package com.todolist.proyecto.rest.service;

import com.todolist.proyecto.rest.dto.EditProfileDto;
import com.todolist.proyecto.rest.dto.EditUserDto;
import com.todolist.proyecto.rest.dto.EmailChangeRequestDto;
import com.todolist.proyecto.rest.dto.GetUserDto;
import com.todolist.proyecto.rest.dto.NewUserCommandDto;
import com.todolist.proyecto.rest.dto.PasswordResetDto;
import com.todolist.proyecto.rest.dto.PasswordResetRequestDto;
import com.todolist.proyecto.rest.error.EmailAlreadyExistsException;
import com.todolist.proyecto.rest.error.InvalidTokenException;
import com.todolist.proyecto.rest.error.UserNotFoundException;
import com.todolist.proyecto.rest.error.UsernameAlreadyExistsException;
import com.todolist.proyecto.rest.model.TokenType;
import com.todolist.proyecto.rest.model.User;
import com.todolist.proyecto.rest.model.UserRole;
import com.todolist.proyecto.rest.model.VerificationToken;
import com.todolist.proyecto.rest.repos.TagRepository;
import com.todolist.proyecto.rest.repos.TaskRepository;
import com.todolist.proyecto.rest.repos.UserRepository;
import com.todolist.proyecto.rest.repos.VerificationTokenRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class UserService implements UserDetailsService {

    private final UserRepository userRepository;
    private final VerificationTokenRepository tokenRepository;
    private final TaskRepository taskRepository;
    private final TagRepository tagRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        return userRepository.findFirstByUsername(username)
                .orElseThrow(() -> new UsernameNotFoundException("Usuario no encontrado: " + username));
    }

    // ── Registro público con confirmación por email ───────────────────────────

    @Transactional
    public User register(NewUserCommandDto cmd) {
        userRepository.findFirstByUsername(cmd.username())
                .ifPresent(u -> { throw new UsernameAlreadyExistsException(cmd.username()); });
        if (cmd.email() != null && !cmd.email().isBlank()) {
            userRepository.findFirstByEmail(cmd.email().trim().toLowerCase())
                    .ifPresent(u -> { throw new EmailAlreadyExistsException(cmd.email()); });
        }

        User user = User.builder()
                .username(cmd.username())
                .email(cmd.email() != null ? cmd.email().trim().toLowerCase() : null)
                .password(passwordEncoder.encode(cmd.password()))
                .fullname(cmd.fullname())
                .role(UserRole.USER)
                .enabled(false)
                .build();
        user = userRepository.save(user);

        String tokenValue = UUID.randomUUID().toString();
        tokenRepository.save(VerificationToken.builder()
                .token(tokenValue)
                .user(user)
                .type(TokenType.ACCOUNT_ACTIVATION)
                .expiryDate(LocalDateTime.now().plusHours(24))
                .build());
        emailService.sendActivationEmail(user, tokenValue);

        return user;
    }

    // ── Activación de cuenta ──────────────────────────────────────────────────

    @Transactional
    public void activateAccount(String tokenValue) {
        VerificationToken token = tokenRepository
                .findByTokenAndType(tokenValue, TokenType.ACCOUNT_ACTIVATION)
                .orElseThrow(() -> new InvalidTokenException("Token de activación no válido."));
        if (token.isExpired()) {
            tokenRepository.delete(token);
            throw new InvalidTokenException("El token de activación ha expirado. Vuelve a registrarte.");
        }
        User user = token.getUser();
        user.setEnabled(true);
        userRepository.save(user);
        tokenRepository.delete(token);
    }

    // ── Recuperar contraseña ──────────────────────────────────────────────────

    @Transactional
    public void requestPasswordReset(PasswordResetRequestDto dto) {
        User user = userRepository.findFirstByEmail(dto.email().trim().toLowerCase())
                .orElseThrow(() -> new UserNotFoundException("No existe ninguna cuenta con ese email."));

        tokenRepository.deleteByUserAndType(user, TokenType.PASSWORD_RESET);

        String tokenValue = UUID.randomUUID().toString();
        tokenRepository.save(VerificationToken.builder()
                .token(tokenValue)
                .user(user)
                .type(TokenType.PASSWORD_RESET)
                .expiryDate(LocalDateTime.now().plusHours(1))
                .build());
        emailService.sendPasswordResetEmail(user, tokenValue);
    }

    public void validateResetToken(String tokenValue) {
        VerificationToken token = tokenRepository
                .findByTokenAndType(tokenValue, TokenType.PASSWORD_RESET)
                .orElseThrow(() -> new InvalidTokenException("Token no válido o ya utilizado."));
        if (token.isExpired()) {
            tokenRepository.delete(token);
            throw new InvalidTokenException("El token ha expirado. Solicita un nuevo enlace.");
        }
    }

    @Transactional
    public void resetPassword(PasswordResetDto dto) {
        if (!dto.newPassword().equals(dto.confirmPassword())) {
            throw new IllegalArgumentException("Las contraseñas no coinciden.");
        }
        VerificationToken token = tokenRepository
                .findByTokenAndType(dto.token(), TokenType.PASSWORD_RESET)
                .orElseThrow(() -> new InvalidTokenException("Token no válido o ya utilizado."));
        if (token.isExpired()) {
            tokenRepository.delete(token);
            throw new InvalidTokenException("El token ha expirado. Solicita un nuevo enlace.");
        }
        User user = token.getUser();
        user.setPassword(passwordEncoder.encode(dto.newPassword()));
        userRepository.save(user);
        tokenRepository.delete(token);
    }

    // ── Edición de perfil (usuario autenticado) ───────────────────────────────

    public GetUserDto updateProfile(User currentUser, EditProfileDto dto) {
        if (dto.fullname() != null && !dto.fullname().isBlank()) {
            currentUser.setFullname(dto.fullname().trim());
        }
        if (dto.newPassword() != null && !dto.newPassword().isBlank()) {
            if (!dto.newPassword().equals(dto.confirmPassword())) {
                throw new IllegalArgumentException("Las contraseñas no coinciden.");
            }
            currentUser.setPassword(passwordEncoder.encode(dto.newPassword()));
        }
        return GetUserDto.of(userRepository.save(currentUser));
    }

    // ── Cambio de email con confirmación ─────────────────────────────────────

    @Transactional
    public void requestEmailChange(User currentUser, EmailChangeRequestDto dto) {
        String newEmail = dto.newEmail().trim().toLowerCase();
        userRepository.findFirstByEmail(newEmail)
                .ifPresent(u -> { throw new EmailAlreadyExistsException(newEmail); });

        tokenRepository.deleteByUserAndType(currentUser, TokenType.EMAIL_CHANGE);

        String tokenValue = UUID.randomUUID().toString();
        tokenRepository.save(VerificationToken.builder()
                .token(tokenValue)
                .user(currentUser)
                .type(TokenType.EMAIL_CHANGE)
                .expiryDate(LocalDateTime.now().plusHours(24))
                .extraData(newEmail)
                .build());
        emailService.sendEmailChangeConfirmation(currentUser, newEmail, tokenValue);
    }

    @Transactional
    public void confirmEmailChange(String tokenValue) {
        VerificationToken token = tokenRepository
                .findByTokenAndType(tokenValue, TokenType.EMAIL_CHANGE)
                .orElseThrow(() -> new InvalidTokenException("Token de cambio de email no válido."));
        if (token.isExpired()) {
            tokenRepository.delete(token);
            throw new InvalidTokenException("El token ha expirado.");
        }
        User user = token.getUser();
        user.setEmail(token.getExtraData());
        userRepository.save(user);
        tokenRepository.delete(token);
    }

    // ── Admin: gestión de usuarios ────────────────────────────────────────────

    public List<GetUserDto> findAllUsers() {
        return userRepository.findAll().stream()
                .map(GetUserDto::of)
                .toList();
    }

    public GetUserDto findUserById(Long id) {
        return GetUserDto.of(userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException(id)));
    }

    public GetUserDto createUser(EditUserDto cmd) {
        userRepository.findFirstByUsername(cmd.username())
                .ifPresent(u -> { throw new UsernameAlreadyExistsException(cmd.username()); });
        if (cmd.email() != null && !cmd.email().isBlank()) {
            userRepository.findFirstByEmail(cmd.email().trim().toLowerCase())
                    .ifPresent(u -> { throw new EmailAlreadyExistsException(cmd.email()); });
        }
        UserRole role = (cmd.role() == UserRole.GESTOR) ? UserRole.GESTOR : UserRole.USER;
        User user = User.builder()
                .username(cmd.username())
                .email(cmd.email() != null ? cmd.email().trim().toLowerCase() : null)
                .password(passwordEncoder.encode(cmd.password()))
                .fullname(cmd.fullname())
                .role(role)
                .enabled(true)
                .build();
        return GetUserDto.of(userRepository.save(user));
    }

    public GetUserDto editUser(Long id, EditUserDto cmd) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException(id));
        if (cmd.username() != null && !cmd.username().equals(user.getUsername())) {
            userRepository.findFirstByUsername(cmd.username())
                    .ifPresent(u -> { throw new UsernameAlreadyExistsException(cmd.username()); });
            user.setUsername(cmd.username());
        }
        if (cmd.email() != null && !cmd.email().equalsIgnoreCase(user.getEmail())) {
            userRepository.findFirstByEmail(cmd.email().trim().toLowerCase())
                    .ifPresent(u -> { throw new EmailAlreadyExistsException(cmd.email()); });
            user.setEmail(cmd.email().trim().toLowerCase());
        }
        if (cmd.password() != null && !cmd.password().isBlank()) user.setPassword(passwordEncoder.encode(cmd.password()));
        if (cmd.fullname() != null) user.setFullname(cmd.fullname());
        if (cmd.role() == UserRole.USER || cmd.role() == UserRole.GESTOR) user.setRole(cmd.role());
        return GetUserDto.of(userRepository.save(user));
    }

    public GetUserDto promoteUser(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException(id));
        if (user.getRole() == UserRole.ADMIN)
            throw new IllegalArgumentException("No se puede cambiar el rol de un administrador.");
        user.setRole(UserRole.GESTOR);
        return GetUserDto.of(userRepository.save(user));
    }

    public GetUserDto demoteUser(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException(id));
        if (user.getRole() == UserRole.ADMIN)
            throw new IllegalArgumentException("No se puede cambiar el rol de un administrador.");
        user.setRole(UserRole.USER);
        return GetUserDto.of(userRepository.save(user));
    }

    @Transactional
    public void deleteUser(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException(id));
        tokenRepository.deleteAllByUser(user);
        taskRepository.deleteAll(taskRepository.findByAuthor(user));
        tagRepository.deleteAll(tagRepository.findByAuthor(user));
        userRepository.delete(user);
    }
}
