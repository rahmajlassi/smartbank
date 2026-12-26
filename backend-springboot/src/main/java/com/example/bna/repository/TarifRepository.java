package com.example.bna.repository;

import com.example.bna.model.Tarif;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TarifRepository extends MongoRepository<Tarif, String> {

    // Filtre par statut (String)
    List<Tarif> findByStatut(String statut);

    // Filtre par catégorie
    List<Tarif> findByCategorie(String categorie);

    // Recherche par natureOperation (contient le mot, insensible à la casse)
    @Query("{ 'natureOperation': { $regex: ?0, $options: 'i' } }")
    List<Tarif> searchByNatureOperation(String keyword);

    // Autres méthodes utiles
    List<Tarif> findByActif(boolean actif);
    List<Tarif> findByStatutAndCategorie(String statut, String categorie);
    List<Tarif> findByModifiePar(String modifiePar);
}