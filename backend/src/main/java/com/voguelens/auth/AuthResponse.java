package com.voguelens.auth;

public record AuthResponse(String token, Long userId, String email, String displayName) {}
