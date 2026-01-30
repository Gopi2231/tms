package com.example.tms.security;

import com.auth0.jwt.JWT;
import com.auth0.jwt.interfaces.DecodedJWT;
import com.example.tms.entity.User;
import com.example.tms.exception.CustomException;
import com.example.tms.util.Constants;
import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import io.jsonwebtoken.security.MacAlgorithm;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.UUID;
import java.util.function.Function;

@Slf4j
@Service
public class JwtService {

    private static final MacAlgorithm ALG = Jwts.SIG.HS256;

    @Value("${jwt.secret}")
    private String secret;

    @Value("${jwt.expiration}")
    private Long expiration;

    private SecretKey getSigningKey() {
        return Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    public String generateToken(User user) {
        String sessionId = UUID.randomUUID().toString();

        return Jwts.builder()
                .subject(user.getId())
                .issuedAt(new Date())
                .claim(Constants.SESSION, sessionId)
                .claim(Constants.ROLES, user.getRole().name())
                .claim(Constants.USER, user.getEmail())
                .claim(Constants.USER_ID, user.getId())
                .expiration(new Date(System.currentTimeMillis() + expiration))
                .signWith(getSigningKey(), ALG)
                .compact();
    }

    public String decodeToken(String token) {
        DecodedJWT jwt = JWT.decode(token);
        return jwt.getPayload();
    }

    public Claims validateToken(String token) throws CustomException {
        try {
            return Jwts.parser()
                    .verifyWith(getSigningKey())
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
        } catch (ExpiredJwtException e) {
            log.error("JWT token expired: {}", e.getMessage());
            throw new CustomException("Token expired", HttpStatus.UNAUTHORIZED);
        } catch (JwtException e) {
            log.error("Invalid JWT token: {}", e.getMessage());
            throw new CustomException("Invalid token", HttpStatus.UNAUTHORIZED);
        }
    }

    public String extractUserName(String token) {
        return extractClaim(token, Claims::getSubject);
    }

    public String extractUserId(String token) {
        Claims claims = extractAllClaims(token);
        return claims.get(Constants.USER_ID, String.class);
    }

    public String extractEmail(String token) {
        Claims claims = extractAllClaims(token);
        return claims.get(Constants.USER, String.class);
    }

    public String extractRole(String token) {
        Claims claims = extractAllClaims(token);
        return claims.get(Constants.ROLES, String.class);
    }

    private <T> T extractClaim(String token, Function<Claims, T> claimResolver) {
        final Claims claims = extractAllClaims(token);
        return claimResolver.apply(claims);
    }

    private Claims extractAllClaims(String token) {
        return Jwts.parser()
                .verifyWith(getSigningKey())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public boolean validateToken(String token, UserDetails userDetails) {
        final String userName = extractUserName(token);
        return (userName.equals(userDetails.getUsername()) && !isTokenExpired(token));
    }

    private boolean isTokenExpired(String token) {
        return extractExpiration(token).before(new Date());
    }

    private Date extractExpiration(String token) {
        return extractClaim(token, Claims::getExpiration);
    }

    public long getExpiration() {
        return expiration;
    }
}
