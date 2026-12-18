package org.igreja.escala.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.util.Objects;

@Entity
@Table(name = "areas")
public class Area {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 120)
    private String nome;

    @Column(length = 500)
    private String descricao;

    @Column(name = "vagas_padrao_por_evento", nullable = false)
    private int vagasPadraoPorEvento = 1;

    @Column(nullable = false)
    private boolean ativo = true;

    public Area() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getNome() {
        return nome;
    }

    public void setNome(String nome) {
        this.nome = nome;
    }

    public String getDescricao() {
        return descricao;
    }

    public void setDescricao(String descricao) {
        this.descricao = descricao;
    }

    public int getVagasPadraoPorEvento() {
        return vagasPadraoPorEvento;
    }

    public void setVagasPadraoPorEvento(int vagasPadraoPorEvento) {
        this.vagasPadraoPorEvento = vagasPadraoPorEvento;
    }

    public boolean isAtivo() {
        return ativo;
    }

    public void setAtivo(boolean ativo) {
        this.ativo = ativo;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Area area)) return false;
        return id != null && Objects.equals(id, area.id);
    }

    @Override
    public int hashCode() {
        return getClass().hashCode();
    }
}
