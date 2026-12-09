package es.iesjuanbosco.incidenciascentro.dto;

import jakarta.validation.constraints.NotBlank;

public record RoleUpdateRequest(
        @NotBlank String roles
) {

}
