package com.todolist.proyecto.rest.service;

import com.todolist.proyecto.rest.model.User;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username}")
    private String from;

    @Value("${app.base-url}")
    private String baseUrl;

    public void sendActivationEmail(User user, String token) {
        String link = baseUrl + "/auth/activate?token=" + token;
        String name = user.getFullname() != null ? user.getFullname() : user.getUsername();
        String body = "Hola " + name + ",\n\n"
                + "Pulsa el siguiente enlace para activar tu cuenta:\n" + link
                + "\n\nEl enlace caduca en 24 horas.\n\n"
                + "Si no te has registrado, ignora este mensaje.";
        send(user.getEmail(), "Activa tu cuenta en Gestor de Tareas", body);
    }

    public void sendPasswordResetEmail(User user, String token) {
        String link = baseUrl + "/reset-password.html?token=" + token;
        String name = user.getFullname() != null ? user.getFullname() : user.getUsername();
        String body = "Hola " + name + ",\n\n"
                + "Has solicitado restablecer tu contraseña. Pulsa el siguiente enlace:\n" + link
                + "\n\nEl enlace caduca en 1 hora.\n\n"
                + "Si no lo has solicitado, ignora este mensaje.";
        send(user.getEmail(), "Restablecer contraseña - Gestor de Tareas", body);
    }

    public void sendEmailChangeConfirmation(User user, String newEmail, String token) {
        String link = baseUrl + "/auth/confirm-email?token=" + token;
        String name = user.getFullname() != null ? user.getFullname() : user.getUsername();
        String body = "Hola " + name + ",\n\n"
                + "Has solicitado cambiar tu email a esta dirección. Pulsa el enlace para confirmar:\n" + link
                + "\n\nEl enlace caduca en 24 horas.\n\n"
                + "Si no lo has solicitado, ignora este mensaje.";
        send(newEmail, "Confirma tu nuevo email - Gestor de Tareas", body);
    }

    private void send(String to, String subject, String body) {
        SimpleMailMessage msg = new SimpleMailMessage();
        msg.setFrom(from);
        msg.setTo(to);
        msg.setSubject(subject);
        msg.setText(body);
        mailSender.send(msg);
    }
}
