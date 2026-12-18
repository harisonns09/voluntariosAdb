package org.igreja.escala.dto;

import java.util.List;

public record SugestaoEscalaResponse(
    Long eventoId,
    String eventoTitulo,
    int totalAlocacoesCriadas,
    List<EscalaResponse> alocacoes
) {
}
