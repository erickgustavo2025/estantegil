package com.estantegil.api.auth;

import com.estantegil.api.auth.AuthDtos.FirstAccessDto;
import com.estantegil.api.auth.AuthDtos.ForgotRequest;
import com.estantegil.api.auth.AuthDtos.TokenResetRequest;
import com.estantegil.api.auth.AuthDtos.IdentityRequest;
import com.estantegil.api.auth.AuthDtos.LoginRequest;
import com.estantegil.api.auth.AuthDtos.RegisterRequest;
import com.estantegil.api.auth.AuthDtos.ResetRequest;
import com.estantegil.api.auth.AuthDtos.SessionDto;
import com.estantegil.api.auth.AuthDtos.UserDto;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class AuthController {
    private final AuthService service;

    AuthController(AuthService service) {
        this.service = service;
    }

    @PostMapping("/auth/first-access")
    FirstAccessDto firstAccess(@Valid @RequestBody IdentityRequest request) {
        return service.firstAccess(request.registration(), request.birthDate());
    }

    @PostMapping("/auth/register")
    @ResponseStatus(HttpStatus.CREATED)
    SessionDto register(@Valid @RequestBody RegisterRequest request) {
        return service.register(request.registration(), request.birthDate(), request.email(), request.password());
    }

    @PostMapping("/auth/login")
    SessionDto login(@Valid @RequestBody LoginRequest request) {
        return service.login(request.email(), request.password());
    }

    @PostMapping("/auth/reset-password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void resetPassword(@Valid @RequestBody ResetRequest request) {
        service.resetPassword(request.registration(), request.birthDate(), request.password());
    }

    @PostMapping("/auth/forgot-password")
    @ResponseStatus(HttpStatus.ACCEPTED)
    java.util.Map<String, String> forgotPassword(@Valid @RequestBody ForgotRequest request) {
        service.requestReset(request.email());
        return java.util.Map.of(
                "message", "Se houver uma conta com esse e-mail, enviamos um link para criar uma nova senha.");
    }

    @PostMapping("/auth/reset-with-token")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void resetWithToken(@Valid @RequestBody TokenResetRequest request) {
        service.resetWithToken(request.token(), request.password());
    }

    @PostMapping("/auth/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void logout(HttpServletRequest request) {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) service.logout(header.substring(7).trim());
    }

    @GetMapping("/me")
    UserDto me(@AuthenticationPrincipal AuthenticatedUser user) {
        return UserDto.of(user);
    }
}
