package com.todolist.proyecto.rest.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;

import com.todolist.proyecto.rest.error.CustomAccessDeniedHandler;
import com.todolist.proyecto.rest.error.CustomAuthenticationEntryPoint;

import lombok.RequiredArgsConstructor;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final CustomAccessDeniedHandler accessDeniedHandler;
    private final CustomAuthenticationEntryPoint authenticationEntryPoint;


    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {

        http
                .cors(Customizer.withDefaults())
                .httpBasic(basic -> basic.authenticationEntryPoint(authenticationEntryPoint))
                .exceptionHandling(excep -> {
                    excep.accessDeniedHandler(accessDeniedHandler);
                    excep.authenticationEntryPoint(authenticationEntryPoint);
                })
                .authorizeHttpRequests((authz) -> authz
                        .requestMatchers("/", "/index.html", "/register.html", "/app.html", "/admin.html",
                                "/reset-password.html", "/styles.css", "/login.js", "/register.js",
                                "/app.js", "/admin.js", "/logo.png", "/favicon.ico",
                                "/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                        .requestMatchers(HttpMethod.POST, "/auth/register",
                                "/auth/request-password-reset", "/auth/reset-password").permitAll()
                        .requestMatchers(HttpMethod.GET, "/auth/activate",
                                "/auth/validate-reset-token", "/auth/confirm-email").permitAll()
                        .requestMatchers(HttpMethod.OPTIONS).permitAll()
                        // Admin: gestión de usuarios y categorías admin
                        .requestMatchers("/admin/**").hasRole("ADMIN")
                        // Gestor: gestión de categorías gestor (también accesible por ADMIN)
                        .requestMatchers("/manager/**").hasAnyRole("GESTOR", "ADMIN")
                        // Tareas y tags: USER y GESTOR
                        .requestMatchers("/task/**", "/tag/**").hasAnyRole("USER", "GESTOR")
                        // Dashboard: cualquier usuario autenticado
                        .requestMatchers("/dashboard").authenticated()
                        // Categorías GET: cualquier usuario autenticado
                        .requestMatchers(HttpMethod.GET, "/category/**").authenticated()
                        // Categorías escritura: GESTOR y ADMIN
                        .requestMatchers("/category/**").hasAnyRole("GESTOR", "ADMIN")
                        .anyRequest().authenticated()
                );


        http.csrf((csrf) -> {
            csrf.disable();
        });
        http.headers((headers) ->
                headers.frameOptions((opts) -> opts.disable()));
        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return PasswordEncoderFactories.createDelegatingPasswordEncoder();
    }
}
