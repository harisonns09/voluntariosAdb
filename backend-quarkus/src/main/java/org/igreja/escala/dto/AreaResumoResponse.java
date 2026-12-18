package org.igreja.escala.dto;

import org.igreja.escala.entity.Area;

public record AreaResumoResponse(
    Long id,
    String nome
) {
    public static AreaResumoResponse fromEntity(Area area) {
        return new AreaResumoResponse(area.getId(), area.getNome());
    }
}
