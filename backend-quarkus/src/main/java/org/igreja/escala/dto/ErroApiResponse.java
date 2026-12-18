package org.igreja.escala.dto;

import java.time.LocalDateTime;

public record ErroApiResponse(
    int status,
    String erro,
    String mensagem,
    LocalDateTime timestamp
) {
}
