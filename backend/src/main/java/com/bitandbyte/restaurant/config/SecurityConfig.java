package com.bitandbyte.restaurant.config;

import com.bitandbyte.restaurant.security.JsonAuthErrorHandlers;
import java.util.List;
import java.util.Set;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver;
import org.springframework.security.oauth2.server.resource.web.DefaultBearerTokenResolver;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

// Security rules and access control. Every request is verified using JWT tokens.
@Configuration
public class SecurityConfig {

    // Auth endpoints that should work even if the client sends an expired token
    private static final Set<String> TOKENLESS_AUTH_PATHS = Set.of(
            "/api/auth/register", "/api/auth/login", "/api/auth/refresh", "/api/auth/logout",
            "/api/auth/forgot-password", "/api/auth/reset-password", "/api/auth/verify-email");

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, JsonAuthErrorHandlers authErrors,
                                            JwtAuthenticationConverter jwtAuthenticationConverter) throws Exception {
        http
            .csrf(AbstractHttpConfigurer::disable)
            .cors(Customizer.withDefaults())
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            // Allow H2 console in dev
            .headers(h -> h.frameOptions(f -> f.sameOrigin()))
            .authorizeHttpRequests(auth -> auth
                // Public endpoints: health, docs, swagger, h2 console
                .requestMatchers("/actuator/health", "/actuator/info").permitAll()
                .requestMatchers("/v3/api-docs/**", "/swagger-ui.html", "/swagger-ui/**").permitAll()
                .requestMatchers("/h2-console/**").permitAll()
                .requestMatchers(HttpMethod.OPTIONS, "/api/**").permitAll()
                // Public auth and menu reading
                .requestMatchers(HttpMethod.POST, TOKENLESS_AUTH_PATHS.toArray(String[]::new)).permitAll()
                .requestMatchers(HttpMethod.GET, "/api/menu", "/api/menu/**", "/api/categories", "/api/categories/**").permitAll()
                // Razorpay server-to-server webhook (signature verified inside controller)
                .requestMatchers(HttpMethod.POST, "/api/payments/razorpay/webhook").permitAll()
                // Kitchen display system (Kitchen staff and Admin)
                .requestMatchers("/api/kitchen/**").hasAnyRole("KITCHEN", "ADMIN")
                // Admin only
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                // Logged-in users (both admin and customer)
                .requestMatchers("/api/auth/me", "/api/auth/resend-verification", "/api/profile/password").authenticated()
                // Customer-only features (cart, orders, checkout, addresses)
                .requestMatchers("/api/cart", "/api/cart/**", "/api/orders", "/api/orders/**",
                        "/api/addresses", "/api/addresses/**", "/api/profile", "/api/profile/**",
                        "/api/payments/**").hasRole("CUSTOMER")
                .anyRequest().authenticated())
            .oauth2ResourceServer(oauth -> oauth
                .bearerTokenResolver(bearerTokenResolver())
                .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter))
                .authenticationEntryPoint(authErrors)
                .accessDeniedHandler(authErrors))
            .exceptionHandling(e -> e
                .authenticationEntryPoint(authErrors)
                .accessDeniedHandler(authErrors))
            .httpBasic(AbstractHttpConfigurer::disable)
            .formLogin(AbstractHttpConfigurer::disable);
        return http.build();
    }

    // Extracts bearer token, ignoring stale tokens on public login/refresh endpoints
    private static BearerTokenResolver bearerTokenResolver() {
        DefaultBearerTokenResolver delegate = new DefaultBearerTokenResolver();
        return request -> TOKENLESS_AUTH_PATHS.contains(request.getRequestURI()) ? null : delegate.resolve(request);
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource(CorsProperties properties) {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(properties.allowedOrigins());
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type", "Accept"));
        config.setExposedHeaders(List.of("Location"));
        // Tokens travel in the Authorization header, not cookies.
        config.setAllowCredentials(false);
        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", config);
        return source;
    }
}
